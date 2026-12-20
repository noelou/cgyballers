// Runs one SQL file against the database: node scripts/run-migration.mjs db/migrations/001-seasons.sql
import { readFile } from 'node:fs/promises';
import { pool } from './db.mjs';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node scripts/run-migration.mjs <file.sql>');
  process.exit(1);
}

await pool.query(await readFile(file, 'utf-8'));
console.log(`Applied ${file}.`);
await pool.end();
