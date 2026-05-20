import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// Resolve database storage locations cleanly
const dbPath = process.env.DB_PATH || './data/whiteboard.db';
const dbDirectory = path.dirname(dbPath);

if (!fs.existsSync(dbDirectory)) {
	fs.mkdirSync(dbDirectory, { recursive: true });
}

// Open the persistent SQLite link
export const db = new Database(dbPath);

// Execute raw SQL definitions immediately
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS whiteboards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE,
    state TEXT NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );
`);

console.log("Database initialized successfully!");
