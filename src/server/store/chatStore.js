import crypto from 'node:crypto';
import { db } from './authStore.js';

await db.query(`
  CREATE TABLE IF NOT EXISTS login_counter_db.chat_messages (
    id VARCHAR(36) PRIMARY KEY,
    sender_id VARCHAR(36) NOT NULL,
    receiver_id VARCHAR(36) NOT NULL,
    msg_type VARCHAR(20) NOT NULL DEFAULT 'text',
    content TEXT NULL,
    file_url TEXT NULL,
    file_name VARCHAR(255) NULL,
    latitude DECIMAL(10, 8) NULL,
    longitude DECIMAL(11, 8) NULL,
    created_at VARCHAR(50) NOT NULL
  );
`);

export async function getChatUsers(excludeUserId) {
  const [rows] = await db.query(
    `SELECT 
      u.id,
      u.email,
      u.phone,
      u.role,
      u.country,
      u.latitude,
      u.longitude,
      COALESCE(
        NULLIF(CONCAT_WS(' ', p.first_name, p.second_name, p.third_name, p.last_name), ''),
        u.name
      ) AS name,
      p.first_name AS firstName,
      p.second_name AS secondName,
      p.third_name AS thirdName,
      p.last_name AS lastName,
      p.national_id AS nationalId,
      p.birth_date AS birthDate,
      p.gender,
      p.avatar_url AS avatarUrl
    FROM login_counter_db.users u
    LEFT JOIN login_counter_db.person_info p ON u.id = p.user_id
    WHERE u.id != ?
    ORDER BY name ASC`,
    [excludeUserId]
  );
  return rows;
}

export async function getConversation(userA, userB) {
  const [rows] = await db.query(
    `SELECT id, sender_id AS senderId, receiver_id AS receiverId, msg_type AS msgType,
            content, file_url AS fileUrl, file_name AS fileName, latitude, longitude, created_at AS createdAt
     FROM login_counter_db.chat_messages
     WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
     ORDER BY created_at ASC`,
    [userA, userB, userB, userA]
  );
  return rows;
}

export async function saveChatMessage({
  senderId,
  receiverId,
  msgType = 'text',
  content = '',
  fileUrl = null,
  fileName = null,
  latitude = null,
  longitude = null,
}) {
  const message = {
    id: crypto.randomUUID(),
    senderId,
    receiverId,
    msgType,
    content,
    fileUrl,
    fileName,
    latitude: latitude !== null ? Number(latitude) : null,
    longitude: longitude !== null ? Number(longitude) : null,
    createdAt: new Date().toISOString(),
  };

  await db.query(
    `INSERT INTO login_counter_db.chat_messages
     (id, sender_id, receiver_id, msg_type, content, file_url, file_name, latitude, longitude, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      message.id,
      message.senderId,
      message.receiverId,
      message.msgType,
      message.content,
      message.fileUrl,
      message.fileName,
      message.latitude,
      message.longitude,
      message.createdAt,
    ]
  );

  return message;
}
