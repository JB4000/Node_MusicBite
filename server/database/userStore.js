import db from './connection.js';

export function findUserByEmail(email) {
    return db.prepare(`
        SELECT id, email, password_hash AS passwordHash,
            created_at AS createdAt
        FROM users
        WHERE email = ?
    `).get(email);
}

export function findUserById(id) {
    return db.prepare(`
        SELECT id, email, created_at AS createdAt
        FROM users
        WHERE id = ?
    `).get(id);
}

export function createUser(user) {
    const result = db.prepare(`
        INSERT INTO users (email, password_hash)
        VALUES (?, ?)
        ON CONFLICT(email) DO NOTHING
    `).run(
        user.email,
        user.passwordHash
    );

    if (result.changes === 0) {
        return undefined;
    }

    return findUserById(result.lastInsertRowid);
}
