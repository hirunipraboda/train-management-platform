import User, { hashPassword } from '../models/User.js';
import { ROLES } from '../utils/constants.js';

/**
 * Securely provisions the initial administrator account if no matching admin exists.
 * - Reads initial credentials from backend environment variables.
 * - Never overwrites an existing administrator's password on subsequent startups.
 */
export const ensureInitialAdmin = async () => {
  const username = String(process.env.ADMIN_INITIAL_USERNAME || 'admintrain')
    .trim()
    .toLowerCase();
  const initialPassword = process.env.ADMIN_INITIAL_PASSWORD;
  const email = String(process.env.ADMIN_INITIAL_EMAIL || `${username}@traintrack.lk`)
    .trim()
    .toLowerCase();
  const fullName = String(process.env.ADMIN_INITIAL_NAME || 'TrainTrack Administrator').trim();

  if (!initialPassword) {
    return { created: false, reason: 'ADMIN_INITIAL_PASSWORD not configured' };
  }

  const existing = await User.findOne({
    $or: [{ username }, { email }],
  });

  if (existing) {
    // Never overwrite an existing administrator's password.
    // If this initial admin has never changed their default password yet, ensure the mandatory change flag is set.
    if (!existing.passwordChangedAt && existing.mustChangePassword !== true) {
      existing.mustChangePassword = true;
      await existing.save();
    }
    return { created: false, reason: 'Administrator account already exists', adminId: existing._id };
  }

  const admin = await User.create({
    fullName,
    username,
    email,
    passwordHash: hashPassword(initialPassword),
    role: ROLES.ADMIN,
    status: 'ACTIVE',
    mustChangePassword: true,
  });

  console.log(`🛡️ [Admin] Provisioned initial administrator account '${admin.username}'`);
  return { created: true, adminId: admin._id };
};
