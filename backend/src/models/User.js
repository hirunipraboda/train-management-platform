import crypto from 'crypto';
import mongoose from 'mongoose';

const SCRYPT_KEY_LENGTH = 64;

export const hashPassword = (plainPassword) => {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto
    .scryptSync(plainPassword, salt, SCRYPT_KEY_LENGTH)
    .toString('hex');
  return `${salt}:${derivedKey}`;
};

export const verifyPasswordHash = (plainPassword, storedHash) => {
  if (!plainPassword || !storedHash || !storedHash.includes(':')) {
    return false;
  }
  const [salt, keyHex] = storedHash.split(':');
  const expectedKey = Buffer.from(keyHex, 'hex');
  const actualKey = crypto.scryptSync(plainPassword, salt, SCRYPT_KEY_LENGTH);
  if (expectedKey.length !== actualKey.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedKey, actualKey);
};

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [80, 'Full name must not exceed 80 characters'],
    },
    username: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      sparse: true,
      index: true,
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
      index: true,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [25, 'Phone number is too long'],
      default: '',
    },
    avatarUrl: {
      type: String,
      trim: true,
      default: '',
    },
    role: {
      type: String,
      enum: ['PASSENGER', 'OPERATOR', 'ADMIN'],
      default: 'PASSENGER',
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'SUSPENDED'],
      default: 'ACTIVE',
      index: true,
    },
    tokenVersion: {
      type: Number,
      default: 0,
      min: 0,
    },
    passwordChangedAt: {
      type: Date,
      default: null,
    },
    mustChangePassword: {
      type: Boolean,
      default: false,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.methods.verifyPassword = function verifyPassword(plainPassword) {
  return verifyPasswordHash(plainPassword, this.passwordHash);
};

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    fullName: this.fullName,
    username: this.username || '',
    email: this.email,
    phone: this.phone || '',
    avatarUrl: this.avatarUrl || '',
    role: this.role || 'PASSENGER',
    status: this.status || 'ACTIVE',
    mustChangePassword: Boolean(this.mustChangePassword),
    lastLoginAt: this.lastLoginAt || null,
    createdAt: this.createdAt,
  };
};

const User = mongoose.model('User', userSchema);

export default User;
