/**
 * 把云缓存里的歌名倒排索引（`ai_cache_title_token`）按主表 `ai_cache` 全量重建一遍。
 *
 * 用在「库里的索引跟主表对不上」的时候：`POST /api/ai-cache/resolve` 按 token 精确命中，
 * 索引一空就一条候选都搜不出来（但 `/songs` 走的是 `song_title` 列，看起来还是好的）。
 * 索引本身是可再生的派生数据，所以整表清掉重灌最省事，也不需要改服务端。
 *
 * 用法：
 *   cd sync-server
 *   npx tsx scripts/rebuild-title-index.mts "C:\path\to\folia-sync.db"
 *
 * 只读检查（不写库）：加 `--dry-run`。
 */
import fs from 'node:fs';
import Database from 'better-sqlite3';
import { songTitleTokens } from '../src/songTitleMatch.js';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const dbPath = args.find(arg => !arg.startsWith('--'));
if (!dbPath) {
    console.error('用法: tsx scripts/rebuild-title-index.mts <db 文件> [--dry-run]');
    process.exit(1);
}
if (!fs.existsSync(dbPath)) {
    console.error(`找不到数据库文件：${dbPath}`);
    process.exit(1);
}

const db = new Database(dbPath);

const integrity = db.prepare('PRAGMA quick_check').all() as { quick_check: string }[];
console.log('[integrity]', integrity.map(row => row.quick_check).join('; '));

const tables = (db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all() as { name: string }[])
    .map(row => row.name);
console.log('[tables]', tables.join(', '));

const columns = (db.prepare('PRAGMA table_info(ai_cache)').all() as { name: string }[]).map(row => row.name);
console.log('[ai_cache columns]', columns.join(', '));

const main = db.prepare('SELECT COUNT(*) AS n FROM ai_cache').get() as { n: number };
console.log('[ai_cache rows]', main.n);

const hasTokens = tables.includes('ai_cache_title_token');
const before = hasTokens
    ? (db.prepare('SELECT COUNT(*) AS n FROM ai_cache_title_token').get() as { n: number }).n
    : -1;
console.log('[title_token rows]', hasTokens ? before : '表不存在');

if (dryRun) {
    db.close();
    process.exit(0);
}

if (!hasTokens) {
    console.error('[!] 缺少 ai_cache_title_token 表：先让服务端跑一次（它会建表），再来重建索引。');
    db.close();
    process.exit(1);
}

/*
 * 整表重灌。
 *
 * 一条 INSERT 一次事务的话 4w 条要跑很久，所以整批放在一个事务里，用一条预编译语句
 * 逐行写；`INSERT OR REPLACE` 容忍同一个 (kind, token, key) 撞车。
 */
const insert = db.prepare(
    'INSERT OR REPLACE INTO ai_cache_title_token (kind, token, cache_key, song_title, updated_at) VALUES (?, ?, ?, ?, ?)',
);

const startedAt = Date.now();
let written = 0;
let skipped = 0;

const rebuild = db.transaction(() => {
    db.prepare('DELETE FROM ai_cache_title_token').run();
    const rows = db
        .prepare("SELECT kind, cache_key, song_title, updated_at FROM ai_cache WHERE song_title IS NOT NULL AND song_title <> ''")
        .all() as { kind: string; cache_key: string; song_title: string; updated_at: string }[];
    for (const row of rows) {
        const tokens = songTitleTokens(row.song_title);
        if (tokens.length === 0) {
            skipped += 1;
            continue;
        }
        for (const token of tokens) {
            insert.run(row.kind, token, row.cache_key, row.song_title, row.updated_at);
            written += 1;
        }
    }
    return rows.length;
});

const sourceRows = rebuild();
const after = (db.prepare('SELECT COUNT(*) AS n FROM ai_cache_title_token').get() as { n: number }).n;
console.log(`[rebuilt] 主表 ${sourceRows} 行 → token 行 ${after}（写入 ${written}，${skipped} 行没有可用 token），用时 ${((Date.now() - startedAt) / 1000).toFixed(1)}s`);

/* 抽一条最常见的歌名验一下：按 token 能不能命中主表那条。 */
const sample = db
    .prepare("SELECT song_title, kind, cache_key FROM ai_cache WHERE song_title <> '' ORDER BY hits DESC LIMIT 1")
    .get() as { song_title: string; kind: string; cache_key: string } | undefined;
if (sample) {
    const tokens = songTitleTokens(sample.song_title);
    const placeholders = tokens.map(() => '?').join(', ');
    const hit = db
        .prepare(`SELECT cache_key FROM ai_cache_title_token WHERE kind = ? AND token IN (${placeholders}) LIMIT 1`)
        .get(sample.kind, ...tokens) as { cache_key: string } | undefined;
    console.log(`[verify] 「${sample.song_title}」tokens=${tokens.join(',')} → ${hit ? `命中 ${hit.cache_key}` : '没命中'}`);
}

db.pragma('wal_checkpoint(TRUNCATE)');
db.close();
console.log('[done]');
