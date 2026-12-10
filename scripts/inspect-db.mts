/**
 * 体检一个可能损坏的 folia-sync 数据库：先看文件头与页信息，再逐表试着读。
 *
 * 用法：npx tsx scripts/inspect-db.mts "<db 文件>"
 */
import fs from 'node:fs';
import Database from 'better-sqlite3';

const dbPath = process.argv[2];
if (!dbPath || !fs.existsSync(dbPath)) {
    console.error('用法: tsx scripts/inspect-db.mts <db 文件>');
    process.exit(1);
}

const stat = fs.statSync(dbPath);
const header = Buffer.alloc(100);
const fd = fs.openSync(dbPath, 'r');
fs.readSync(fd, header, 0, 100, 0);
fs.closeSync(fd);

const magic = header.subarray(0, 16).toString('latin1').replace(/\0+$/, '');
const pageSize = header.readUInt16BE(16) || 65536;
/* 文件头里的页数，只在「传统」页数记录里可靠；WAL 库可能对不上。 */
const headerPages = header.readUInt32BE(28);
console.log('[file]', dbPath);
console.log('[size]', stat.size, 'bytes ≈', (stat.size / 1024 / 1024).toFixed(1), 'MB');
console.log('[magic]', JSON.stringify(magic));
console.log('[page]', `size=${pageSize} headerPages=${headerPages} impliedPages=${Math.floor(stat.size / pageSize)}`);

let db: Database.Database | null = null;
try {
    db = new Database(dbPath, { readonly: true });
    console.log('[open] ok');
} catch (error) {
    console.log('[open] failed:', (error as Error).message);
    process.exit(1);
}

const tryQuery = (label: string, sql: string, params: unknown[] = []) => {
    try {
        const rows = db!.prepare(sql).all(...params);
        console.log(`[ok] ${label}:`, rows.length, rows.length > 0 ? JSON.stringify(rows[0]).slice(0, 200) : '');
        return rows;
    } catch (error) {
        console.log(`[fail] ${label}: ${(error as Error).message}`);
        return [];
    }
};

const tables = tryQuery('sqlite_master', "SELECT name, type FROM sqlite_master WHERE type IN ('table','index') ORDER BY type, name");
for (const table of tables as { name: string; type: string }[]) {
    if (table.type !== 'table' || table.name.startsWith('sqlite_')) continue;
    tryQuery(`count(${table.name})`, `SELECT COUNT(*) AS n FROM "${table.name}"`);
}

for (const pragma of ['quick_check', 'integrity_check', 'journal_mode']) {
    try {
        const rows = db.prepare(`PRAGMA ${pragma}`).all();
        console.log(`[pragma ${pragma}]`, JSON.stringify(rows).slice(0, 300));
    } catch (error) {
        console.log(`[pragma ${pragma}] failed: ${(error as Error).message}`);
    }
}

db.close();
