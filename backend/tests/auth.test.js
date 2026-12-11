import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import User from '../src/models/User.js';
import { protect, requireAdmin } from '../src/middleware/authMiddleware.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

beforeAll(async () => {
  await mongoose.connect(
    process.env.MONGO_TEST_URI || 'mongodb://127.0.0.1:27017/event_booking_test'
  );
});

beforeEach(async () => {
  await User.deleteMany({});
});

afterAll(async () => {
  await User.deleteMany({});
  await mongoose.connection.close();
});

describe('Auth API', () => {
  it('should register a new user', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User',
        email: `test${Date.now()}@example.com`,
        password: 'test1234',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.data.role).toBe('user');
    expect(res.body.data.password).toBeUndefined();
  });

  it('should not allow duplicate email', async () => {
    const email = `duplicate${Date.now()}@example.com`;
    await request(app).post('/api/auth/register').send({
      name: 'User One',
      email,
      password: '123456',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'User Two',
      email,
      password: '123456',
    });

    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('should reject invalid registration data', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Short Pass',
      email: 'short@example.com',
      password: '123',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('should login an existing user', async () => {
    const user = {
      name: 'Login User',
      email: `login${Date.now()}@example.com`,
      password: '123456',
    };

    await request(app).post('/api/auth/register').send(user);

    const response = await request(app).post('/api/auth/login').send({
      email: user.email,
      password: user.password,
    });

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body).toHaveProperty('token');
    expect(response.body.data.email).toBe(user.email);
    expect(response.body.data.password).toBeUndefined();
  });

  it('should reject wrong password with 401', async () => {
    const email = `wrongpass${Date.now()}@example.com`;
    await request(app).post('/api/auth/register').send({
      name: 'Login User',
      email,
      password: 'correct123',
    });

    const res = await request(app).post('/api/auth/login').send({
      email,
      password: 'wrongPassword',
    });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  describe('Route Guards (protect & requireAdmin)', () => {
    function createGuardedApp() {
      const testApp = express();
      testApp.get('/protected', protect, (req, res) => {
        res.status(200).json({ success: true, data: req.user });
      });
      testApp.get('/admin-only', protect, requireAdmin, (_req, res) => {
        res.status(200).json({ success: true });
      });
      testApp.use(errorHandler);
      return testApp;
    }

    it('should return 401 when token is missing or invalid', async () => {
      const testApp = createGuardedApp();

      const missingRes = await request(testApp).get('/protected');
      expect(missingRes.statusCode).toBe(401);
      expect(missingRes.body.success).toBe(false);

      const invalidRes = await request(testApp)
        .get('/protected')
        .set('Authorization', 'Bearer invalid.token');
      expect(invalidRes.statusCode).toBe(401);
      expect(invalidRes.body.success).toBe(false);
    });

    it('should block regular users from admin routes (403) and allow admins (200)', async () => {
      const testApp = createGuardedApp();

      const userRes = await request(app).post('/api/auth/register').send({
        name: 'Normal User',
        email: `user${Date.now()}@example.com`,
        password: 'password123',
      });
      const userAdminCheck = await request(testApp)
        .get('/admin-only')
        .set('Authorization', `Bearer ${userRes.body.token}`);
      expect(userAdminCheck.statusCode).toBe(403);
      expect(userAdminCheck.body.success).toBe(false);

      const adminRes = await request(app).post('/api/auth/register').send({
        name: 'Admin User',
        email: `admin${Date.now()}@example.com`,
        password: 'password123',
        role: 'admin',
      });
      const adminCheck = await request(testApp)
        .get('/admin-only')
        .set('Authorization', `Bearer ${adminRes.body.token}`);
      expect(adminCheck.statusCode).toBe(200);
      expect(adminCheck.body.success).toBe(true);
    });
  });
});
