import jwt from 'jsonwebtoken';
import env from '../config/env.js';

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET?.trim() || env.jwtSecret;
  if (!secret) {
    throw new Error('JWT_SECRET is not defined in environment variables');
  }
  return secret;
};

/**
 * Generates a signed JWT for an authenticated user.
 */
export const signToken = (userId) => {
  return jwt.sign({ id: userId }, getJwtSecret(), {
    expiresIn: env.jwtExpiresIn,
  });
};

/**
 * Verifies a JWT string and returns its decoded payload.
 */
export const verifyToken = (token) => {
  return jwt.verify(token, getJwtSecret());
};
