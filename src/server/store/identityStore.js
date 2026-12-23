import crypto from 'node:crypto';
import { db } from './authStore.js';

export async function registerPersonWithAccount(data) {
  await db.query(
    'CALL sp_register_person(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      data.userId,
      data.fullName,
      data.email,
      data.phone,
      data.passwordHash,
      data.role,
      data.createdAt,
      data.nationalId,
      data.firstName,
      data.secondName,
      data.thirdName,
      data.lastName,
      data.birthDate,
      data.gender,
      data.avatarUrl,
    ]
  );
}

export async function searchRegisteredPersons(query, excludeUserId) {
  const likeQuery = `%${query}%`;
  const [rows] = await db.query(
    `SELECT 
      p.national_id AS nationalId,
      p.first_name AS firstName,
      p.second_name AS secondName,
      p.third_name AS thirdName,
      p.last_name AS lastName,
      u.phone
    FROM login_counter_db.person_info p
    INNER JOIN login_counter_db.users u ON p.user_id = u.id
    WHERE u.id != ? AND (
      p.national_id LIKE ? OR
      CONCAT(p.first_name, ' ', p.second_name, ' ', p.third_name, ' ', p.last_name) LIKE ?
    )
    LIMIT 20`,
    [excludeUserId, likeQuery, likeQuery]
  );
  return rows;
}


export async function isNationalIdExists(nationalId) {
  const [rows] = await db.query(
    'SELECT national_id FROM login_counter_db.person_info WHERE national_id = ?',
    [nationalId]
  );
  return rows.length > 0;
}

export async function fetchIdentityCard(userId) {
  const [resultSets] = await db.query('CALL sp_get_identity_card(?)', [userId]);
  return resultSets[0]?.[0] ?? null;
}

export async function updateIdentityCard(userId, { firstName, secondName, thirdName, lastName, birthDate, gender, avatarUrl }) {
  await db.query(
    `UPDATE login_counter_db.person_info
     SET first_name = ?, second_name = ?, third_name = ?, last_name = ?,
         birth_date = ?, gender = ?, avatar_url = COALESCE(?, avatar_url)
     WHERE user_id = ?`,
    [firstName, secondName, thirdName, lastName, birthDate, gender, avatarUrl || null, userId]
  );
}

export async function fetchMedicalHistory(nationalId) {
  const [resultSets] = await db.query('CALL sp_get_medical_history(?)', [nationalId]);
  return resultSets[0] ?? [];
}

export async function insertMedicalRecord(nationalId, rec) {
  await db.query(
    'CALL sp_add_medical_record(?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      crypto.randomUUID(),
      nationalId,
      rec.bloodType || '',
      rec.injuryType || '',
      rec.burnDegree || '',
      rec.amputationDetails || '',
      rec.woundDetails || '',
      rec.injuryDate || '',
      new Date().toISOString(),
    ]
  );
}

export async function fetchUserRelatives(userId) {
  const [rows] = await db.query(
    `SELECT 
      r.id,
      r.relative_national_id AS relativeNationalId,
      r.custom_name AS customName,
      COALESCE(NULLIF(u.phone, ''), r.phone) AS phone,
      r.relation,
      u.email,
      u.country,
      u.latitude,
      u.longitude,
      p.first_name AS firstName,
      p.second_name AS secondName,
      p.third_name AS thirdName,
      p.last_name AS lastName,
      p.birth_date AS birthDate,
      p.gender,
      p.avatar_url AS avatarUrl
    FROM login_counter_db.user_relatives r
    LEFT JOIN login_counter_db.person_info p ON r.relative_national_id = p.national_id
    LEFT JOIN login_counter_db.users u ON p.user_id = u.id OR (r.relative_national_id IS NULL AND u.phone = r.phone)
    WHERE r.user_id = ?`,
    [userId]
  );

  return rows.map((row) => ({
    id: row.id,
    relation: row.relation,
    customName: row.customName,
    phone: row.phone,
    card: row.firstName
      ? {
          nationalId: row.relativeNationalId,
          firstName: row.firstName,
          secondName: row.secondName,
          thirdName: row.thirdName,
          lastName: row.lastName,
          birthDate: row.birthDate,
          gender: row.gender,
          email: row.email,
          country: row.country,
          latitude: row.latitude,
          longitude: row.longitude,
          avatarUrl: row.avatarUrl,
        }
      : null,
  }));
}

export async function insertRelative(userId, { relativeNationalId, customName, phone, relation }) {
  const id = crypto.randomUUID();
  await db.query(
    `INSERT INTO login_counter_db.user_relatives (id, user_id, relative_national_id, custom_name, phone, relation)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, userId, relativeNationalId || null, customName || null, phone || '', relation]
  );
  return id;
}

export async function removeRelative(id, userId) {
  await db.query('DELETE FROM login_counter_db.user_relatives WHERE id = ? AND user_id = ?', [id, userId]);
}
