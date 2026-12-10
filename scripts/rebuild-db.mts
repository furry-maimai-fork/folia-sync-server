/**
 * 把一个「能读、但页结构坏了」的 folia-sync 库逻辑重建一份干净文件。
 *
 * VACUUM 修不了这种损坏（它自己也读不过去），所以只能按行搬：建一份同 schema 的新库，
 * 按 rowid 分块把能读的行搬过去，读坏的块自动降级成更小的块再试 —— 只有真正落在坏页上
 * 的那几行会丢，并且丢了多少会如实报出来。索引最后统一重建。
 *
 * 用法：npx tsx scripts/rebuild-db.mts "<源 db>" "<目标 db>"
 */
import fs from 'node:fs';
import Database from 'better-sqlite3';

const [sourcePath, targetPath] = process.argv.slice(2);
if (!sourcePath || !targetPath) {
    console.error('用法: tsx scripts/rebuild-db.mts <源 db> <目标 db>');
    process.exit(1);
}
if (!fs.existsSync(sourcePath)) {
    console.error('找不到源库：', sourcePath);
    process.exit(1);
}
if (fs.existsSync(targetPath)) fs.rmSync(targetPath);
for (const suffix of ['-wal', '-shm']) {
    const side = `${targetPath}${suffix}`;
    if (fs.existsSync(side)) fs.rmSync(side);
}

const source = new Database(sourcePath, { readonly: true });
const target = new Database(targetPath);
target.pragma('journal_mode = WAL');
target.pragma('synchronous = NORMAL');

const objects = source
    .prepare("SELECT type, name, tbl_name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%'")
    .all() as { type: string; name: string; tbl_name: string; sql: string }[];

/* 先建表，索引留到数据搬完再建 —— 边搬边维护索引会慢好几倍。 */
for (const object of objects.filter(entry => entry.type === 'table')) {
    target.exec(object.sql);
}

const tables = objects.filter(entry => entry.type === 'table').map(entry => entry.name);
const indexes = objects.filter(entry => entry.type === 'index');

const copyTable = (table: string): { copied: number; lost: number } => {
    const columns = (source.prepare(`PRAGMA table_info("${table}")`).all() as { name: string }[]).map(row => row.name);
    if (columns.length === 0) return { copied: 0, lost: 0 };
    const columnList = columns.map(name => `"${name}"`).join(', ');
    const placeholders = columns.map(() => '?').join(', ');
    const insert = target.prepare(`INSERT OR REPLACE INTO "${table}" (${columnList}) VALUES (${placeholders})`);

    const range = source.prepare(`SELECT MIN(rowid) AS low, MAX(rowid) AS high FROM "${table}"`).get() as
        { low: number | null; high: number | null };
    if (range.low === null) return { copied: 0, lost: 0 };

    let copied = 0;
    let lost = 0;
    const writeRows = (rows: Record<string, unknown>[]) => {
        target.transaction(() => {
            for (const row of rows) insert.run(...columns.map(name => row[name] as never));
        })();
        copied += rows.length;
    };
    const readRange = (table2: string, low: number, high: number): Record<string, unknown>[] =>
        source.prepare(`SELECT ${columnList} FROM "${table2}" WHERE rowid BETWEEN ? AND ?`).all(low, high) as Record<string, unknown>[];

    let chunk = 5_000;
    let cursor = Number(range.low);
    const high = Number(range.high);
    while (cursor <= high) {
        const end = Math.min(high, cursor + chunk - 1);
        try {
            writeRows(readRange(table, cursor, end));
        } catch {
            /* 这一块里有坏页：缩小到 200 行重试，实在不行就按行试，把坏的挑出来。 */
            let small = 200;
            let sub = cursor;
            while (sub <= end) {
                const subEnd = Math.min(end, sub + small - 1);
                try {
                    writeRows(readRange(table, sub, subEnd));
                } catch {
                    for (let single = sub; single <= subEnd; single += 1) {
                        try {
                            writeRows(readRange(table, single, single));
                        } catch {
                            lost += 1;
                        }
                    }
                }
                sub = subEnd + 1;
            }
        }
        cursor = end + 1;
        if (cursor % 100_000 < chunk) console.log(`[${table}] …${copied} 行`);
    }
    return { copied, lost };
};

for (const table of tables) {
    const startedAt = Date.now();
    const result = copyTable(table);
    console.log(`[${table}] 搬了 ${result.copied} 行${result.lost ? `，丢 ${result.lost} 行（坏页）` : ''}，${((Date.now() - startedAt) / 1000).toFixed(1)}s`);
}

for (const index of indexes) {
    const startedAt = Date.now();
    try {
        target.exec(index.sql);
        console.log(`[index] ${index.name} 建好，${((Date.now() - startedAt) / 1000).toFixed(1)}s`);
    } catch (error) {
        console.log(`[index] ${index.name} 失败：${(error as Error).message}`);
    }
}

const check = target.prepare('PRAGMA quick_check').all() as { quick_check: string }[];
const bad = check.filter(row => row.quick_check !== 'ok');
console.log('[quick_check]', bad.length === 0 ? 'ok' : bad.map(row => row.quick_check).join(' | ').slice(0, 300));

for (const table of ['ai_cache', 'ai_cache_title_token', 'ai_cache_backups', 'ai_cache_hits', 'font_market']) {
    const countOf = (handle: Database.Database) => {
        try {
            return (handle.prepare(`SELECT COUNT(*) AS n FROM "${table}"`).get() as { n: number }).n;
        } catch {
            return -1;
        }
    };
    console.log(`[${table}] 源 ${countOf(source)} → 新 ${countOf(target)}`);
}

target.pragma('wal_checkpoint(TRUNCATE)');
target.close();
source.close();
console.log('[size]', (fs.statSync(targetPath).size / 1024 / 1024).toFixed(1), 'MB →', targetPath);
