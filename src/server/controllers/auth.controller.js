import crypto from 'node:crypto';
import {
  createSession,
  db,
  deleteSession,
  findUserByEmail,
  toPublicUser,
} from '../store/authStore.js';
import {
  isNationalIdExists,
  registerPersonWithAccount,
} from '../store/identityStore.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

export async function register(req, res, next) {
  try {
    const {
      nationalId = '',
      firstName = '',
      secondName = '',
      thirdName = '',
      lastName = '',
      birthDate = '',
      gender = '',
      email = '',
      phone = '',
      password = '',
    } = req.body;

    const cleanEmail = email.trim().toLowerCase();
    const cleanNationalId = nationalId.trim();
    const cleanPhone = phone.trim();

    if (!cleanNationalId || !firstName.trim() || !secondName.trim() || !thirdName.trim() || !lastName.trim()) {
      return res.status(400).json({ message: 'يرجى إدخال رقم الهوية والاسم الرباعي كاملاً' });
    }
    if (!cleanPhone) {
      return res.status(400).json({ message: 'يرجى إدخال رقم الهاتف' });
    }
    if (await findUserByEmail(cleanEmail)) {
      return res.status(409).json({ message: 'هذا البريد الإلكتروني مسجل مسبقاً' });
    }
    if (await isNationalIdExists(cleanNationalId)) {
      return res.status(409).json({ message: 'رقم الهوية مسجل مسبقاً' });
    }

    const [existing] = await db.query('SELECT COUNT(*) AS total FROM login_counter_db.users');
    const role = existing[0].total === 0 ? 'admin' : 'user';
    const userId = crypto.randomUUID();
    const fullName = `${firstName.trim()} ${secondName.trim()} ${thirdName.trim()} ${lastName.trim()}`;
    const passwordHash = await hashPassword(password);
    const createdAt = new Date().toISOString();
    const avatarUrl = req.file ? `/uploads/${req.file.filename}` : null;

    await registerPersonWithAccount({
      userId,
      fullName,
      email: cleanEmail,
      phone: cleanPhone,
      passwordHash,
      role,
      createdAt,
      nationalId: cleanNationalId,
      firstName: firstName.trim(),
      secondName: secondName.trim(),
      thirdName: thirdName.trim(),
      lastName: lastName.trim(),
      birthDate,
      gender,
      avatarUrl,
    });

    const token = await createSession(userId);
    res.status(201).json({
      token,
      user: toPublicUser({ id: userId, name: fullName, email: cleanEmail, role, createdAt }),
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email = '', password = '' } = req.body ?? {};
    const user = await findUserByEmail(email.trim());
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return res.status(401).json({ message: 'بيانات الدخول غير صحيحة' });
    }
    const token = await createSession(user.id);
    res.status(200).json({ token, user: toPublicUser(user) });
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res, next) {
  try {
    await deleteSession(req.token);
    res.status(200).json({ ok: true });
  } catch (err) {
    next(err);
  }
}
