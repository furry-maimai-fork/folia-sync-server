/**
 * 修一个「能读、但坏了 + 歌名倒排索引不全」的 folia-sync 库。
 *
 * 三步，每步都可单独失败而不毁掉手里的文件：
 *  1. 按主表全量重建 `ai_cache_title_token`（搜索不出来的直接原因）；
 *  2. 清掉命中流水里过期的那批（命中流水只留七天，本来就是可丢的数据）；
 *  3. VACUUM 重写整个文件 —— freelist / 重复页这类损坏只能靠重建修；
 *     读坏了就退一步：命中流水整表清掉再 VACUUM，仍然不行就保留原样并如实报告。
 *
 * 用法：npx tsx scripts/repair-db.mts "<db 文件>"
 */
import fs from 'node:fs';
import Database from 'better-sqlite3';
import { songTitleTokens } from '../src/songTitleMatch.js';

const dbPath = process.argv[2];
if (!dbPath || !fs.existsSync(dbPath)) {
    console.error('用法: tsx scripts/repair-db.mts <db 文件>');
    process.exit(1);
}

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('synchronous = NORMAL');

const check = (label: string) => {
    try {
        const rows = db.prepare('PRAGMA quick_check').all() as { quick_check: string }[];
        const bad = rows.filter(row => row.quick_check !== 'ok');
        console.log(`[${label}] ${bad.length === 0 ? 'ok' : bad.map(row => row.quick_check).join(' | ').slice(0, 400)}`);
        return bad.length === 0;
    } catch (error) {
        console.log(`[${label}] failed: ${(error as Error).message}`);
        return false;
    }
};

const count = (table: string): number => {
    try {
        return (db.prepare(`SELECT COUNT(*) AS n FROM "${table}"`).get() as { n: number }).n;
    } catch {
        return -1;
    }
};

console.log('[before] ai_cache=', count('ai_cache'), 'title_token=', count('ai_cache_title_token'), 'hits=', count('ai_cache_hits'));
check('quick_check before');

/* ── 1. 倒排索引全量重建 ────────────────────────────────────────────── */
const insert = db.prepare(
    'INSERT OR REPLACE INTO ai_cache_title_token (kind, token, cache_key, song_title, updated_at) VALUES (?, ?, ?, ?, ?)',
);
const startedAt = Date.now();
const rows = db
    .prepare("SELECT kind, cache_key, song_title, updated_at FROM ai_cache WHERE song_title IS NOT NULL AND song_title <> ''")
    .all() as { kind: string; cache_key: string; song_title: string; updated_at: string }[];
let tokenRows = 0;
let emptyTitles = 0;
db.transaction(() => {
    db.prepare('DELETE FROM ai_cache_title_token').run();
    for (const row of rows) {
        const tokens = songTitleTokens(row.song_title);
        if (tokens.length === 0) {
            emptyTitles += 1;
            continue;
        }
        for (const token of tokens) insert.run(row.kind, token, row.cache_key, row.song_title, row.updated_at);
    }
})();
tokenRows = count('ai_cache_title_token');
console.log(`[tokens] 主表 ${rows.length} 行 → ${tokenRows} 行 token（${emptyTitles} 行歌名没有可用 token），用时 ${((Date.now() - startedAt) / 1000).toFixed(1)}s`);

/* ── 2. 命中流水按七天保留期清一批 ──────────────────────────────────── */
try {
    const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const removed = db.prepare('DELETE FROM ai_cache_hits WHERE at < ?').run(cutoff);
    console.log('[hits] 清掉七天前的流水', removed.changes, '行，剩', count('ai_cache_hits'));
} catch (error) {
    console.log('[hits] 清理失败（可能是损坏页）：', (error as Error).message);
}

/* ── 3. VACUUM 重建文件 ────────────────────────────────────────────── */
const vacuum = (label: string): boolean => {
    try {
        const at = Date.now();
        db.exec('VACUUM');
        console.log(`[vacuum ${label}] 完成，用时 ${((Date.now() - at) / 1000).toFixed(1)}s`);
        return true;
    } catch (error) {
        console.log(`[vacuum ${label}] 失败：${(error as Error).message}`);
        return false;
    }
};

let clean = check('quick_check after tokens');
if (!clean) {
    if (!vacuum('1')) {
        /* 读坏在命中流水里：那张表只留七天，整表清掉最省事。 */
        try {
            db.exec('DELETE FROM ai_cache_hits');
            console.log('[hits] 整表清空，剩', count('ai_cache_hits'));
        } catch (error) {
            console.log('[hits] 整表清空失败：', (error as Error).message);
        }
        vacuum('2');
    }
    clean = check('quick_check after vacuum');
}

try {
    db.pragma('wal_checkpoint(TRUNCATE)');
} catch (error) {
    console.log('[checkpoint] 失败：', (error as Error).message);
}
db.close();

console.log(`[done] ${clean ? '库已修好' : '仍有损坏（可能只在可丢的表上），文件：' + dbPath}`);
console.log('[size]', (fs.statSync(dbPath).size / 1024 / 1024).toFixed(1), 'MB');
