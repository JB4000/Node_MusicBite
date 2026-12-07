import dotenv from 'dotenv';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';

const serverDirectory = path.resolve(import.meta.dirname, '..');

dotenv.config({
    path: path.join(serverDirectory, '.env')
});

const databasePath = process.env.DATABASE_PATH;

if (!databasePath || !databasePath.trim()) {
    throw new Error('DATABASE_PATH must be configured');
}

const resolvedDatabasePath = path.resolve(serverDirectory, databasePath);

const db = new DatabaseSync(resolvedDatabasePath);

db.exec('PRAGMA foreign_keys = ON');

export default db;
