import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../server.js';
import User from '../models/user.model.js';
import Application from '../models/application.model.js';
import { connectTestDB, clearTestDB, disconnectTestDB } from './setup.js';

describe('Security & Data Integrity', () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  it('stores bcrypt-hashed passwords in MongoDB and never returns hashes in API responses', async () => {
    const plainPassword = 'SuperSecretPassword99';

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Security Tester',
      email: 'sec@example.com',
      password: plainPassword,
    });

    expect(regRes.status).toBe(201);
    expect(JSON.stringify(regRes.body)).not.toContain(plainPassword);
    expect(regRes.body.user.password).toBeUndefined();

    const storedUser = await User.findById(regRes.body.user.id).select('+password');
    expect(storedUser.password).toBeDefined();
    expect(storedUser.password).not.toBe(plainPassword);
    expect(storedUser.password.startsWith('$2')).toBe(true);
    expect(await storedUser.comparePassword(plainPassword)).toBe(true);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'sec@example.com',
      password: plainPassword,
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.password).toBeUndefined();
    expect(JSON.stringify(loginRes.body)).not.toContain(storedUser.password);
    expect(storedUser.toJSON().password).toBeUndefined();

    storedUser.name = 'Updated Name';
    await storedUser.save();
    expect(await storedUser.comparePassword(plainPassword)).toBe(true);
  });

  it('enforces JWT authentication across every application endpoint', async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();

    const endpoints = [
      request(app).post('/api/applications').send({ company: 'Acme', role: 'Intern' }),
      request(app).get('/api/applications'),
      request(app).get(`/api/applications/${fakeId}`),
      request(app).put(`/api/applications/${fakeId}`).send({ status: 'Interview' }),
      request(app).delete(`/api/applications/${fakeId}`),
    ];

    const responses = await Promise.all(endpoints);
    for (const res of responses) {
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    }
  });

  it('preserves user ownership on create and update even if body attempts to override user', async () => {
    const userARes = await request(app).post('/api/auth/register').send({
      name: 'Owner',
      email: 'owner@example.com',
      password: 'password123',
    });
    const userBRes = await request(app).post('/api/auth/register').send({
      name: 'Attacker',
      email: 'attacker@example.com',
      password: 'password123',
    });

    const ownerToken = userARes.body.token;
    const ownerId = userARes.body.user.id;
    const attackerId = userBRes.body.user.id;

    const createRes = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        company: 'Cloudflare',
        role: 'Systems Intern',
        user: attackerId,
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.application.user).toBe(ownerId);

    const updateRes = await request(app)
      .put(`/api/applications/${createRes.body.application._id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        status: 'Assessment',
        user: attackerId,
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.application.user).toBe(ownerId);

    const storedApp = await Application.findById(createRes.body.application._id);
    expect(storedApp.user.toString()).toBe(ownerId);
  });

  it('does not corrupt existing application records when update input is invalid', async () => {
    const userRes = await request(app).post('/api/auth/register').send({
      name: 'Integrity User',
      email: 'integrity@example.com',
      password: 'password123',
    });
    const token = userRes.body.token;

    const createRes = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        company: 'Datadog',
        role: 'SRE Intern',
        status: 'Applied',
        notes: 'Original note',
      });
    const appId = createRes.body.application._id;

    const badStatus = await request(app)
      .put(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ company: 'NewName', status: 'NotAStatus' });
    expect(badStatus.status).toBe(400);

    const badDate = await request(app)
      .put(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ company: 'NewName', interviewDate: 'not-a-valid-date' });
    expect(badDate.status).toBe(400);

    const blankCompany = await request(app)
      .put(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ company: '   ' });
    expect(blankCompany.status).toBe(400);

    const intact = await Application.findById(appId);
    expect(intact.company).toBe('Datadog');
    expect(intact.status).toBe('Applied');
    expect(intact.notes).toBe('Original note');
  });
});
