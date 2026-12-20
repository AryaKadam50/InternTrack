import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../server.js';
import env from '../config/env.js';
import User from '../models/user.model.js';
import { connectTestDB, clearTestDB, disconnectTestDB } from './setup.js';

describe('Authentication API (/api/auth)', () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user successfully and returns a JWT without password', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Arya Kadam',
        email: 'Arya@Example.COM',
        password: 'password123',
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(typeof res.body.token).toBe('string');
      expect(res.body.user).toMatchObject({
        name: 'Arya Kadam',
        email: 'arya@example.com',
      });
      expect(res.body.user.id).toBeDefined();
      expect(res.body.user.password).toBeUndefined();
    });

    it('rejects duplicate email registration (case-insensitive) with 409', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'First User',
        email: 'duplicate@example.com',
        password: 'password123',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Second User',
        email: 'DUPLICATE@example.com',
        password: 'password456',
      });

      expect(res.status).toBe(409);
      expect(res.body).toEqual({
        success: false,
        message: 'An account with this email already exists.',
      });
    });

    it('rejects registration with missing required fields', async () => {
      const missingName = await request(app).post('/api/auth/register').send({
        email: 'user@example.com',
        password: 'password123',
      });
      expect(missingName.status).toBe(400);
      expect(missingName.body.success).toBe(false);

      const missingEmail = await request(app).post('/api/auth/register').send({
        name: 'User',
        password: 'password123',
      });
      expect(missingEmail.status).toBe(400);
      expect(missingEmail.body.success).toBe(false);

      const missingPassword = await request(app).post('/api/auth/register').send({
        name: 'User',
        email: 'user@example.com',
      });
      expect(missingPassword.status).toBe(400);
      expect(missingPassword.body.success).toBe(false);
    });

    it('rejects invalid email formats and weak passwords', async () => {
      const badEmail = await request(app).post('/api/auth/register').send({
        name: 'User',
        email: 'not-an-email',
        password: 'password123',
      });
      expect(badEmail.status).toBe(400);
      expect(badEmail.body.success).toBe(false);

      const weakPassword = await request(app).post('/api/auth/register').send({
        name: 'User',
        email: 'user@example.com',
        password: '123',
      });
      expect(weakPassword.status).toBe(400);
      expect(weakPassword.body).toEqual({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Login User',
        email: 'login@example.com',
        password: 'secretPassword1',
      });
    });

    it('logs in a registered user with valid credentials and returns JWT', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'LOGIN@example.com',
        password: 'secretPassword1',
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(typeof res.body.token).toBe('string');
      expect(res.body.user.email).toBe('login@example.com');
      expect(res.body.user.password).toBeUndefined();
    });

    it('rejects login with incorrect password with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'login@example.com',
        password: 'wrongPassword',
      });

      expect(res.status).toBe(401);
      expect(res.body).toEqual({
        success: false,
        message: 'Invalid email or password.',
      });
    });

    it('rejects login with an unregistered email with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'secretPassword1',
      });

      expect(res.status).toBe(401);
      expect(res.body).toEqual({
        success: false,
        message: 'Invalid email or password.',
      });
    });

    it('rejects login with missing fields with 400', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'login@example.com',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('JWT Middleware Protection', () => {
    it('denies access to protected routes without a token', async () => {
      const res = await request(app).get('/api/applications');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('denies access with a malformed or invalid token', async () => {
      const res = await request(app)
        .get('/api/applications')
        .set('Authorization', 'Bearer invalid.token.value');

      expect(res.status).toBe(401);
      expect(res.body).toEqual({
        success: false,
        message: 'Invalid or expired token.',
      });
    });

    it('denies access with an expired token', async () => {
      const user = await User.create({
        name: 'Expired User',
        email: 'expired@example.com',
        password: 'password123',
      });

      const expiredToken = jwt.sign({ id: user._id }, env.jwtSecret, {
        expiresIn: '-1s',
      });

      const res = await request(app)
        .get('/api/applications')
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(res.status).toBe(401);
      expect(res.body).toEqual({
        success: false,
        message: 'Invalid or expired token.',
      });
    });

    it('denies access when Authorization header is non-Bearer or missing token value', async () => {
      const nonBearer = await request(app)
        .get('/api/applications')
        .set('Authorization', 'Basic abc123');
      expect(nonBearer.status).toBe(401);

      const emptyBearer = await request(app)
        .get('/api/applications')
        .set('Authorization', 'Bearer   ');
      expect(emptyBearer.status).toBe(401);
    });

    it('denies access when token references a deleted user or non-ObjectId id', async () => {
      const user = await User.create({
        name: 'Temp User',
        email: 'temp@example.com',
        password: 'password123',
      });
      const deletedUserToken = jwt.sign({ id: user._id }, env.jwtSecret, { expiresIn: '1h' });
      await user.deleteOne();

      const deletedRes = await request(app)
        .get('/api/applications')
        .set('Authorization', `Bearer ${deletedUserToken}`);
      expect(deletedRes.status).toBe(401);

      const badPayloadToken = jwt.sign({ id: 'not-an-objectid' }, env.jwtSecret, { expiresIn: '1h' });
      const badPayloadRes = await request(app)
        .get('/api/applications')
        .set('Authorization', `Bearer ${badPayloadToken}`);
      expect(badPayloadRes.status).toBe(401);
    });
  });
});
