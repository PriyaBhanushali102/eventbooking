import jwt from 'jsonwebtoken';
import { ROLES } from '../constants/roles.js';
import { AppError } from '../errors/AppError.js';
import userRepository from '../repositories/userRepository.js';

function createAuthResponse(user) {
  const token = jwt.sign(
    { id: user._id, userId: user.userId, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );

  return {
    success: true,
    token,
    data: user.toJSON(),
  };
}

const authService = {
  async register({ name, email, password, role }) {
    if (!name || !email || !password) {
      throw new AppError('Name, email, and password are required', 400);
    }
    if (role && !Object.values(ROLES).includes(role)) {
      throw new AppError('Invalid user role', 400);
    }

    const existing = await userRepository.findByEmail(email);
    if (existing) {
      throw new AppError('Email is already registered', 409);
    }

    const user = await userRepository.create({
      name,
      email,
      password,
      role: role || ROLES.USER,
    });

    return createAuthResponse(user);
  },

  async login({ email, password }) {
    if (!email || !password) {
      throw new AppError('Email and password are required', 400);
    }

    const user = await userRepository.findByEmail(email);
    if (!user || !(await user.comparePassword(password))) {
      throw new AppError('Invalid email or password', 401);
    }

    return createAuthResponse(user);
  },
};

export default authService;
