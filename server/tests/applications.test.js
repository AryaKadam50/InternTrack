import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../server.js';
import Application from '../models/application.model.js';
import { connectTestDB, clearTestDB, disconnectTestDB } from './setup.js';

const registerAndGetAuth = async (name, email) => {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'password123',
  });
  return { token: res.body.token, user: res.body.user };
};

describe('Application Management API (/api/applications)', () => {
  let userA;
  let userB;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
    userA = await registerAndGetAuth('Alice', 'alice@example.com');
    userB = await registerAndGetAuth('Bob', 'bob@example.com');
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  describe('POST /api/applications', () => {
    it('creates an application with valid data and default status/date', async () => {
      const res = await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({
          company: 'Google',
          role: 'Software Engineer Intern',
          notes: 'Applied via careers portal',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.application).toMatchObject({
        company: 'Google',
        role: 'Software Engineer Intern',
        status: 'Applied',
        notes: 'Applied via careers portal',
        user: userA.user.id,
      });
      expect(res.body.application.applicationDate).toBeDefined();
    });

    it('creates an application with explicit status and interviewDate', async () => {
      const res = await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({
          company: 'Stripe',
          role: 'Backend Intern',
          status: 'Interview',
          interviewDate: '2027-01-15T10:00:00.000Z',
        });

      expect(res.status).toBe(201);
      expect(res.body.application.status).toBe('Interview');
      expect(res.body.application.interviewDate).toBe('2027-01-15T10:00:00.000Z');
    });

    it('rejects creation when required fields (company or role) are missing', async () => {
      const missingCompany = await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ role: 'Intern' });
      expect(missingCompany.status).toBe(400);
      expect(missingCompany.body.success).toBe(false);

      const missingRole = await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ company: 'Meta' });
      expect(missingRole.status).toBe(400);
      expect(missingRole.body.success).toBe(false);
    });

    it('rejects creation with an invalid status value', async () => {
      const res = await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({
          company: 'Netflix',
          role: 'Platform Intern',
          status: 'Offered',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/applications (list, filter, search)', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ company: 'Google', role: 'Backend Intern', status: 'Applied' });

      await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ company: 'Microsoft', role: 'Frontend Intern', status: 'Interview' });

      await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ company: 'C++ Systems', role: 'Systems Intern', status: 'Assessment' });

      await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${userB.token}`)
        .send({ company: 'Apple', role: 'iOS Intern', status: 'Interview' });
    });

    it('fetches only applications belonging to the authenticated user', async () => {
      const res = await request(app)
        .get('/api/applications')
        .set('Authorization', `Bearer ${userA.token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.count).toBe(3);
      expect(res.body.applications.every((item) => item.user === userA.user.id)).toBe(true);
    });

    it('filters applications by status', async () => {
      const res = await request(app)
        .get('/api/applications?status=Interview')
        .set('Authorization', `Bearer ${userA.token}`);

      expect(res.status).toBe(200);
      expect(res.body.count).toBe(1);
      expect(res.body.applications[0].company).toBe('Microsoft');
    });

    it('rejects invalid status filter with 400', async () => {
      const res = await request(app)
        .get('/api/applications?status=Unknown')
        .set('Authorization', `Bearer ${userA.token}`);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('searches applications by company and by role (case-insensitive & regex-safe)', async () => {
      const byCompany = await request(app)
        .get('/api/applications?search=google')
        .set('Authorization', `Bearer ${userA.token}`);
      expect(byCompany.status).toBe(200);
      expect(byCompany.body.count).toBe(1);
      expect(byCompany.body.applications[0].company).toBe('Google');

      const byRole = await request(app)
        .get('/api/applications?search=frontend')
        .set('Authorization', `Bearer ${userA.token}`);
      expect(byRole.status).toBe(200);
      expect(byRole.body.count).toBe(1);
      expect(byRole.body.applications[0].company).toBe('Microsoft');

      const specialChars = await request(app)
        .get('/api/applications?search=C%2B%2B')
        .set('Authorization', `Bearer ${userA.token}`);
      expect(specialChars.status).toBe(200);
      expect(specialChars.body.count).toBe(1);
      expect(specialChars.body.applications[0].company).toBe('C++ Systems');

      const combined = await request(app)
        .get('/api/applications?status=Interview&search=microsoft')
        .set('Authorization', `Bearer ${userA.token}`);
      expect(combined.status).toBe(200);
      expect(combined.body.count).toBe(1);
      expect(combined.body.applications[0].role).toBe('Frontend Intern');
    });
  });

  describe('GET / PUT / DELETE /api/applications/:id', () => {
    let userAApp;

    beforeEach(async () => {
      const created = await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({
          company: 'Vercel',
          role: 'DX Intern',
          status: 'Applied',
          notes: 'Initial note',
        });
      userAApp = created.body.application;
    });

    it('fetches an individual application owned by the user', async () => {
      const res = await request(app)
        .get(`/api/applications/${userAApp._id}`)
        .set('Authorization', `Bearer ${userA.token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.application._id).toBe(userAApp._id);
    });

    it('updates an application owned by the user', async () => {
      const res = await request(app)
        .put(`/api/applications/${userAApp._id}`)
        .set('Authorization', `Bearer ${userA.token}`)
        .send({
          status: 'Selected',
          notes: 'Offer received!',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.application.status).toBe('Selected');
      expect(res.body.application.notes).toBe('Offer received!');
    });

    it('deletes an application owned by the user', async () => {
      const res = await request(app)
        .delete(`/api/applications/${userAApp._id}`)
        .set('Authorization', `Bearer ${userA.token}`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        success: true,
        message: 'Application deleted successfully.',
      });

      const found = await Application.findById(userAApp._id);
      expect(found).toBeNull();
    });

    it('blocks another user from accessing, updating, or deleting the application (403)', async () => {
      const getRes = await request(app)
        .get(`/api/applications/${userAApp._id}`)
        .set('Authorization', `Bearer ${userB.token}`);
      expect(getRes.status).toBe(403);

      const putRes = await request(app)
        .put(`/api/applications/${userAApp._id}`)
        .set('Authorization', `Bearer ${userB.token}`)
        .send({ status: 'Rejected' });
      expect(putRes.status).toBe(403);

      const delRes = await request(app)
        .delete(`/api/applications/${userAApp._id}`)
        .set('Authorization', `Bearer ${userB.token}`);
      expect(delRes.status).toBe(403);

      const stillExists = await Application.findById(userAApp._id);
      expect(stillExists).not.toBeNull();
      expect(stillExists.status).toBe('Applied');
    });

    it('returns 400 for invalid MongoDB ObjectIds across GET, PUT, and DELETE', async () => {
      const getRes = await request(app)
        .get('/api/applications/invalid-id-123')
        .set('Authorization', `Bearer ${userA.token}`);
      expect(getRes.status).toBe(400);

      const putRes = await request(app)
        .put('/api/applications/invalid-id-123')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ status: 'Interview' });
      expect(putRes.status).toBe(400);

      const delRes = await request(app)
        .delete('/api/applications/invalid-id-123')
        .set('Authorization', `Bearer ${userA.token}`);
      expect(delRes.status).toBe(400);
    });

    it('returns 404 for non-existent valid ObjectIds across GET, PUT, and DELETE', async () => {
      const missingId = new mongoose.Types.ObjectId().toString();

      const getRes = await request(app)
        .get(`/api/applications/${missingId}`)
        .set('Authorization', `Bearer ${userA.token}`);
      expect(getRes.status).toBe(404);

      const putRes = await request(app)
        .put(`/api/applications/${missingId}`)
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ status: 'Interview' });
      expect(putRes.status).toBe(404);

      const delRes = await request(app)
        .delete(`/api/applications/${missingId}`)
        .set('Authorization', `Bearer ${userA.token}`);
      expect(delRes.status).toBe(404);
    });
  });
});
