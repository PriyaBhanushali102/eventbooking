import mongoose from "mongoose";
import request from "supertest";
import jwt from "jsonwebtoken";

import app from "../src/app.js";
import User from "../src/models/User.js";
import Event from "../src/models/Event.js";
import { ROLES } from "../src/constants/roles.js";
import { JWT_SECRET } from "../src/config/env.config.js";

let adminToken;
let userToken;
let admin;
let user;

const futureDate = (days = 10) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
};

const validEvent = () => ({
  eventCode: "EVT101",
  name: "Coldplay Concert",
  artist: "Coldplay",
  venue: "Narendra Modi Stadium",
  category: "concert",
  dateTime: futureDate(),
  ticketPrice: 1500,
  totalSeats: 100,
});

const generateToken = (account) => {
  return jwt.sign({ userId: account._id }, JWT_SECRET, { expiresIn: "1d" });
};

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI);
});

beforeEach(async () => {
  await Event.deleteMany({});
  await User.deleteMany({});

  admin = await User.create({
    name: "Admin User",
    email: "admin@test.com",
    password: "admin123",
    role: ROLES.ADMIN,
  });

  user = await User.create({
    name: "Normal User",
    email: "user@test.com",
    password: "user123",
    role: ROLES.USER,
  });

  adminToken = generateToken(admin);
  userToken = generateToken(user);
});

afterAll(async () => {
  await mongoose.connection.close();
});

// =====================================
// POST /api/events
// =====================================

describe("POST /api/events", () => {
  it("should create an event when admin is authenticated", async () => {
    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(validEvent());

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe("Coldplay Concert");
    expect(res.body.data.eventCode).toBe("EVT101");
  });

  it("should reject event creation without authentication", async () => {
    const res = await request(app).post("/api/events").send(validEvent());

    expect(res.statusCode).toBe(401);
  });

  it("should reject event creation by a normal user", async () => {
    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${userToken}`)
      .send(validEvent());

    expect(res.statusCode).toBe(403);
  });

  it("should reject missing required fields", async () => {
    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Incomplete Event" });

    expect(res.statusCode).toBe(400);
  });

  it("should reject invalid event category", async () => {
    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...validEvent(),
        category: "wedding",
      });

    expect(res.statusCode).toBe(400);
  });

  it("should reject negative ticket price", async () => {
    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...validEvent(),
        ticketPrice: -100,
      });

    expect(res.statusCode).toBe(400);
  });

  it("should reject non-integer total seats", async () => {
    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...validEvent(),
        totalSeats: 10.5,
      });

    expect(res.statusCode).toBe(400);
  });

  it("should reject zero total seats", async () => {
    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...validEvent(),
        totalSeats: 0,
      });

    expect(res.statusCode).toBe(400);
  });

  it("should reject past event date", async () => {
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 1);

    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...validEvent(),
        dateTime: pastDate,
      });

    expect(res.statusCode).toBe(400);
  });

  it("should reject duplicate event code", async () => {
    await Event.create({
      ...validEvent(),
      createdBy: admin._id,
    });

    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(validEvent());

    expect(res.statusCode).toBe(409);
  });
});

// =====================================
// GET /api/events
// =====================================

describe("GET /api/events", () => {
  it("should return all upcoming events", async () => {
    await Event.create({
      ...validEvent(),
      createdBy: admin._id,
    });

    const res = await request(app).get("/api/events");

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
  });

  it("should not return past events", async () => {
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 1);

    await Event.create({
      ...validEvent(),
      eventCode: "PAST101",
      dateTime: pastDate,
      createdBy: admin._id,
    });

    const res = await request(app).get("/api/events");

    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveLength(0);
  });

  it("should return an empty array when no upcoming events exist", async () => {
    const res = await request(app).get("/api/events");

    expect(res.statusCode).toBe(200);
    expect(res.body.data).toEqual([]);
  });
});

// =====================================
// GET /api/events/search
// =====================================

describe("GET /api/events/search", () => {
  beforeEach(async () => {
    await Event.create([
      {
        ...validEvent(),
        eventCode: "MUSIC101",
        name: "Coldplay Concert",
        venue: "Ahmedabad Stadium",
        category: "concert",
        ticketPrice: 1500,
        createdBy: admin._id,
      },
      {
        ...validEvent(),
        eventCode: "SPORT101",
        name: "Cricket Match",
        venue: "Rajkot Stadium",
        category: "sports",
        ticketPrice: 800,
        createdBy: admin._id,
      },
    ]);
  });

  it("should search events by name", async () => {
    const res = await request(app)
      .get("/api/events/search")
      .query({ name: "Coldplay" });

    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].name).toBe("Coldplay Concert");
  });

  it("should search events by venue", async () => {
    const res = await request(app)
      .get("/api/events/search")
      .query({ venue: "Rajkot" });

    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveLength(1);
  });

  it("should search events by category", async () => {
    const res = await request(app)
      .get("/api/events/search")
      .query({ category: "sports" });

    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveLength(1);
  });

  it("should filter events by date range", async () => {
    const res = await request(app)
      .get("/api/events/search")
      .query({
        startDate: new Date().toISOString(),
        endDate: futureDate(20).toISOString(),
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it("should filter events by price range", async () => {
    const res = await request(app).get("/api/events/search").query({
      minPrice: 500,
      maxPrice: 1000,
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].ticketPrice).toBe(800);
  });
});

// =====================================
// PUT /api/events/:id
// =====================================

describe("PUT /api/events/:id", () => {
  let event;

  beforeEach(async () => {
    event = await Event.create({
      ...validEvent(),
      createdBy: admin._id,
    });
  });

  it("should update event details when admin is authenticated", async () => {
    const res = await request(app)
      .put(`/api/events/${event._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Updated Concert" });

    expect(res.statusCode).toBe(200);
    expect(res.body.data.name).toBe("Updated Concert");
  });

  it("should reject update without authentication", async () => {
    const res = await request(app)
      .put(`/api/events/${event._id}`)
      .send({ name: "Updated Concert" });

    expect(res.statusCode).toBe(401);
  });

  it("should reject update by normal user", async () => {
    const res = await request(app)
      .put(`/api/events/${event._id}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ name: "Updated Concert" });

    expect(res.statusCode).toBe(403);
  });

  it("should return 404 if event does not exist", async () => {
    const fakeId = new mongoose.Types.ObjectId();

    const res = await request(app)
      .put(`/api/events/${fakeId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Updated Concert" });

    expect(res.statusCode).toBe(404);
  });

  it("should reject invalid event ID", async () => {
    const res = await request(app)
      .put("/api/events/invalid-id")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Updated Concert" });

    expect(res.statusCode).toBe(400);
  });
});

// =====================================
// DELETE /api/events/:id
// =====================================

describe("DELETE /api/events/:id", () => {
  let event;

  beforeEach(async () => {
    event = await Event.create({
      ...validEvent(),
      createdBy: admin._id,
    });
  });

  it("should delete event when admin is authenticated", async () => {
    const res = await request(app)
      .delete(`/api/events/${event._id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);

    const deletedEvent = await Event.findById(event._id);
    expect(deletedEvent).toBeNull();
  });

  it("should reject deletion without authentication", async () => {
    const res = await request(app).delete(`/api/events/${event._id}`);

    expect(res.statusCode).toBe(401);
  });

  it("should reject deletion by normal user", async () => {
    const res = await request(app)
      .delete(`/api/events/${event._id}`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(res.statusCode).toBe(403);
  });

  it("should return 404 if event does not exist", async () => {
    const fakeId = new mongoose.Types.ObjectId();

    const res = await request(app)
      .delete(`/api/events/${fakeId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(404);
  });

  it("should reject invalid event ID", async () => {
    const res = await request(app)
      .delete("/api/events/invalid-id")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(400);
  });
});
