import crypto from 'node:crypto';
import mysql from 'mysql2/promise';

const SESSION_TTL_MS = 1000 * 60 * 60 * 24;

export const db = await mysql.createPool({
  host: '127.0.0.1',
  port: 3306,
  user: 'root',
  password: 'root',
  database: 'login_counter_db',
  allowPublicKeyRetrieval: true,
  multipleStatements: true,
});

await db.query(`
  CREATE DATABASE IF NOT EXISTS login_counter_db;
  USE login_counter_db;

  CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(30) NULL,
    password_hash TEXT NOT NULL,
    count_value INT NOT NULL DEFAULT 0,
    role VARCHAR(20) NOT NULL DEFAULT 'user',
    country VARCHAR(100) NULL,
    latitude DECIMAL(10, 8) NULL,
    longitude DECIMAL(11, 8) NULL,
    created_at VARCHAR(50) NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    expires_at BIGINT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS library_files (
    id VARCHAR(36) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    original_name VARCHAR(255) NOT NULL,
    stored_name VARCHAR(255) NOT NULL,
    file_size INT NOT NULL,
    uploaded_by VARCHAR(36) NOT NULL,
    created_at VARCHAR(50) NOT NULL
  );

  CREATE TABLE IF NOT EXISTS news_posts (
    id VARCHAR(36) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    author_id VARCHAR(36) NOT NULL,
    created_at VARCHAR(50) NOT NULL
  );

  CREATE TABLE IF NOT EXISTS app_settings (
    setting_key VARCHAR(50) PRIMARY KEY,
    setting_value VARCHAR(255) NOT NULL
  );

  INSERT IGNORE INTO app_settings (setting_key, setting_value) VALUES ('news_radius_km', '5');
`);

export function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone || null,
    role: user.role || 'user',
    country: user.country || null,
    latitude: user.latitude || null,
    longitude: user.longitude || null,
    createdAt: user.createdAt || user.created_at,
  };
}

export async function findUserByEmail(email) {
  const [rows] = await db.query(
    'SELECT id, name, email, phone, password_hash AS passwordHash, role, country, latitude, longitude, created_at AS createdAt FROM login_counter_db.users WHERE email = ?',
    [email.toLowerCase()]
  );
  return rows[0] ?? null;
}

export async function findUserById(id) {
  const [rows] = await db.query(
    'SELECT id, name, email, phone, password_hash AS passwordHash, role, country, latitude, longitude, created_at AS createdAt FROM login_counter_db.users WHERE id = ?',
    [id]
  );
  return rows[0] ?? null;
}
export async function createUser({ name, email, passwordHash }) {
  const normalizedEmail = email.toLowerCase();
  const [existing] = await db.query('SELECT COUNT(*) AS total FROM login_counter_db.users');
  const role = existing[0].total === 0 ? 'admin' : 'user';

  const user = {
    id: crypto.randomUUID(),
    name,
    email: normalizedEmail,
    passwordHash,
    role,
    createdAt: new Date().toISOString(),
  };

  await db.query(
    'INSERT INTO login_counter_db.users (id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [user.id, user.name, user.email, user.passwordHash, user.role, user.createdAt]
  );

  return user;
}

export async function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + SESSION_TTL_MS;
  await db.query(
    'INSERT INTO login_counter_db.sessions (token, user_id, expires_at) VALUES (?, ?, ?)',
    [token, userId, expiresAt]
  );
  return token;
}

export async function getSessionUser(token) {
  if (!token) return null;
  const [rows] = await db.query(
    'SELECT user_id, expires_at FROM login_counter_db.sessions WHERE token = ?',
    [token]
  );
  const session = rows[0];
  if (!session) return null;
  if (Date.now() > Number(session.expires_at)) {
    await deleteSession(token);
    return null;
  }
  const user = await findUserById(session.user_id);
  if (!user) {
    await deleteSession(token);
    return null;
  }
  return user;
}

export async function deleteSession(token) {
  if (token) {
    await db.query('DELETE FROM login_counter_db.sessions WHERE token = ?', [token]);
  }
}

export async function addLibraryFile({ title, description, originalName, storedName, fileSize, uploadedBy }) {
  const file = {
    id: crypto.randomUUID(),
    title,
    description: description || '',
    originalName,
    storedName,
    fileSize,
    uploadedBy,
    createdAt: new Date().toISOString(),
  };

  await db.query(
    'INSERT INTO login_counter_db.library_files (id, title, description, original_name, stored_name, file_size, uploaded_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [file.id, file.title, file.description, file.originalName, file.storedName, file.fileSize, file.uploadedBy, file.createdAt]
  );

  return file;
}

export async function getAllLibraryFiles() {
  const [rows] = await db.query(
    'SELECT id, title, description, original_name AS originalName, stored_name AS storedName, file_size AS fileSize, created_at AS createdAt FROM login_counter_db.library_files ORDER BY created_at DESC'
  );
  return rows;
}

export async function getLibraryFileById(id) {
  const [rows] = await db.query(
    'SELECT id, title, original_name AS originalName, stored_name AS storedName FROM login_counter_db.library_files WHERE id = ?',
    [id]
  );
  return rows[0] ?? null;
}

export async function deleteLibraryFile(id) {
  await db.query('DELETE FROM login_counter_db.library_files WHERE id = ?', [id]);
}
export async function updateUserLocation(userId, { country, latitude, longitude }) {
  await db.query(
    'UPDATE login_counter_db.users SET country = ?, latitude = ?, longitude = ? WHERE id = ?',
    [country || null, latitude, longitude, userId]
  );
}

export async function createNewsPost({ title, content, authorId }) {
  const [users] = await db.query(
    'SELECT latitude FROM login_counter_db.users WHERE id = ?',
    [authorId]
  );

  if (!users[0]?.latitude) {
    const err = new Error('يجب تحديد موقعك الجغرافي أولاً قبل النشر');
    err.status = 400;
    throw err;
  }

  const [result] = await db.query(
    'INSERT INTO login_counter_db.post_queue (title, content, author_id) VALUES (?, ?, ?)',
    [title, content, authorId]
  );

  return {
    queueId: result.insertId,
    title,
    content,
    authorId,
  };
}

export async function getNearbyNewsPosts(userLat, userLng, radiusKm = 5) {
  const [rows] = await db.query(
    `SELECT 
      p.id,
      p.title,
      p.content,
      p.author_id AS authorId,
      p.created_at AS createdAt,
      u.name AS authorName,
      u.country AS country,
      (
        6371 * ACOS(
          LEAST(1.0, COS(RADIANS(?)) * COS(RADIANS(u.latitude)) * COS(RADIANS(u.longitude) - RADIANS(?)) + SIN(RADIANS(?)) * SIN(RADIANS(u.latitude)))
        )
      ) AS distanceKm
    FROM login_counter_db.news_posts p
    INNER JOIN login_counter_db.users u ON p.author_id = u.id
    WHERE u.latitude IS NOT NULL AND u.longitude IS NOT NULL
    HAVING distanceKm <= ?
    ORDER BY distanceKm ASC, p.created_at DESC`,
    [userLat, userLng, userLat, radiusKm]
  );
  return rows;
}

export async function getNewsPostById(id) {
  const [rows] = await db.query(
    'SELECT id, author_id AS authorId FROM login_counter_db.news_posts WHERE id = ?',
    [id]
  );
  return rows[0] ?? null;
}

export async function deleteNewsPost(id) {
  await db.query('DELETE FROM login_counter_db.news_posts WHERE id = ?', [id]);
}

export async function getNewsRadius() {
  const [rows] = await db.query(
    "SELECT setting_value FROM login_counter_db.app_settings WHERE setting_key = 'news_radius_km'"
  );
  return Number(rows[0]?.setting_value) || 5;
}

export async function updateNewsRadius(radiusKm) {
  await db.query(
    "UPDATE login_counter_db.app_settings SET setting_value = ? WHERE setting_key = 'news_radius_km'",
    [String(radiusKm)]
  );
  return Number(radiusKm);
}
