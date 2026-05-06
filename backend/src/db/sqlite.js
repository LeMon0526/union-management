import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

function ensureParentDirectory(dbPath) {
  if (dbPath === ':memory:') {
    return;
  }

  const parentDir = path.dirname(dbPath);
  fs.mkdirSync(parentDir, { recursive: true });
}

export function createDatabase({ dbPath }) {
  ensureParentDirectory(dbPath);

  const db = new Database(dbPath);
  db.pragma('foreign_keys = ON');

  return db;
}

export function pingDatabase(db) {
  return db.prepare('SELECT 1 AS ok').get();
}

export function closeDatabase(db) {
  if (!db || !db.open) {
    return;
  }

  db.close();
}
