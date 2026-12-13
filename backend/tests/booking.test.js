import mongoose from "mongoose";
import request from "supertest";
import jwt from "jsonwebtoken";

import app from "../src/app.js";
import User from "../src/models/User.js";
import Event from "../src/models/Event.js";
import Booking from "../src/models/Booking.js";
import { JWT_SECRET } from "../src/config/env.config.js";
import { ROLES } from "../src/constants/roles.js";

let admin;
let user;
let otherUser;
let adminToken;
let userToken;
let otherUserToken;
let event;
let booking;
let otherUsersBooking;
let cancelledBooking;

const generateToken = (account) =>
  jwt.sign({ userId: account._id }, JWT_SECRET, {
    expiresIn: "1d",
  });

const validEvent = () => ({
  eventCode: "EVT101",
  name: "Coldplay Concert",
  artist: "Coldplay",
  venue: "Narendra Modi Stadium",
  category: "concert",
  dateTime: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
  ticketPrice: 1500,
  totalSeats: 100,
});

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI);
});

beforeEach(async () => {
  await User.deleteMany({});
  await Event.deleteMany({});
  await Booking.deleteMany({});

  admin = await User.create({
    name: "Admin",
    email: "admin@test.com",
    password: "admin123",
    role: ROLES.ADMIN,
  });

  user = await User.create({
    name: "John",
    email: "john@test.com",
    password: "user123",
    role: ROLES.USER,
  });

  otherUser = await User.create({
    name: "Alice",
    email: "alice@test.com",
    password: "alice123",
    role: ROLES.USER,
  });

  adminToken = generateToken(admin);
  userToken = generateToken(user);
  otherUserToken = generateToken(otherUser);

  event = await Event.create({
    ...validEvent(),
    createdBy: admin._id,
  });

  booking = await Booking.create({
    user: user._id,
    event: event._id,
    tickets: 2,
    totalPrice: event.ticketPrice * 2,
    status: "confirmed",
  });

  otherUsersBooking = await Booking.create({
    user: otherUser._id,
    event: event._id,
    tickets: 1,
    totalPrice: event.ticketPrice,
    status: "confirmed",
  });

  cancelledBooking = await Booking.create({
    user: user._id,
    event: event._id,
    tickets: 1,
    totalPrice: event.ticketPrice,
    status: "cancelled",
  });
});

afterAll(async () => {
  await mongoose.connection.close();
});

describe("POST /api/events/:id/book", () => {
  it("should book tickets successfully", async () => {
    const res = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(res.statusCode).toBe(201);
    expect(event.seatsAvailable).toBe(100);

    const updatedEvent = await Event.findById(event._id);
    expect(updatedEvent.seatsAvailable).toBe(98);
  });

  it("should return 401 without authentication", async () => {
    const res = await request(app)
      .post(`/api/events/${event._id}/book`)
      .send({ tickets: 2 });

    expect(res.statusCode).toBe(401);
  });

  it("should reject zero or negative tickets", async () => {
    const res = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 0 });

    expect(res.statusCode).toBe(400);
  });

  it("should reject non-integer tickets", async () => {
    const res = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 1.5 });

    expect(res.statusCode).toBe(400);
  });

  it("should reject booking when seats are insufficient", async () => {
    const res = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 101 });

    expect(res.statusCode).toBe(400);
  });

  it("should prevent concurrent bookings from overselling the last seat", async () => {
    await Event.updateOne({ _id: event._id }, { $set: { seatsAvailable: 1 } });

    const responses = await Promise.all([
      request(app)
        .post(`/api/events/${event._id}/book`)
        .set("Authorization", `Bearer ${userToken}`)
        .send({ tickets: 1 }),
      request(app)
        .post(`/api/events/${event._id}/book`)
        .set("Authorization", `Bearer ${otherUserToken}`)
        .send({ tickets: 1 }),
    ]);

    expect(responses.map((response) => response.statusCode).sort()).toEqual([
      201, 400,
    ]);

    const updatedEvent = await Event.findById(event._id);
    expect(updatedEvent.seatsAvailable).toBe(0);
    expect(await Booking.countDocuments({ event: event._id })).toBe(4);
  });

  it("should reject booking when the event has already started", async () => {
    await Event.updateOne(
      { _id: event._id },
      { $set: { dateTime: new Date(Date.now() - 60 * 1000) } },
    );

    const res = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("Cannot book a past event");
  });

  it("should return 404 for an unavailable event", async () => {
    const invalidId = new mongoose.Types.ObjectId();

    const res = await request(app)
      .post(`/api/events/${invalidId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(res.statusCode).toBe(404);
  });
});

describe("POST /api/events/:id/add-seats", () => {
  it("should allow admin to add seats", async () => {
    const res = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(res.statusCode).toBe(200);

    const updatedEvent = await Event.findById(event._id);
    expect(updatedEvent.totalSeats).toBe(150);
    expect(updatedEvent.seatsAvailable).toBe(150);
  });

  it("should reject unauthenticated requests", async () => {
    const res = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .send({ seats: 50 });

    expect(res.statusCode).toBe(401);
  });

  it("should reject normal users", async () => {
    const res = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ seats: 50 });

    expect(res.statusCode).toBe(403);
  });

  it("should reject zero or negative seats", async () => {
    const res = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 0 });

    expect(res.statusCode).toBe(400);
  });

  it("should reject non-integer seats", async () => {
    const res = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 1.5 });

    expect(res.statusCode).toBe(400);
  });

  it("should return 404 for an unavailable event", async () => {
    const invalidId = new mongoose.Types.ObjectId();

    const res = await request(app)
      .post(`/api/events/${invalidId}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(res.statusCode).toBe(404);
  });
});

describe("GET /api/bookings/me", () => {
  test("should return logged-in user's bookings", async () => {
    const response = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.data)).toBe(true);
  });

  test("should return empty array when user has no bookings", async () => {
    await Booking.deleteMany({ user: user._id });

    const response = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
  });

  test("should return 401 when token is missing", async () => {
    const response = await request(app).get("/api/bookings/me");

    expect(response.status).toBe(401);
  });

  test("should return 401 when token is invalid", async () => {
    const response = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
  });
});

describe("POST /api/bookings/:id/cancel", () => {
  test("should cancel user's booking successfully", async () => {
    // Create a booking belonging to user
    // Then send POST /api/bookings/:id/cancel

    const response = await request(app)
      .post(`/api/bookings/${booking._id}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe("cancelled");
  });

  test("should return 401 when token is missing", async () => {
    const response = await request(app).post(
      `/api/bookings/${booking._id}/cancel`,
    );

    expect(response.status).toBe(401);
  });

  test("should return 404 when booking does not exist", async () => {
    const response = await request(app)
      .post("/api/bookings/507f1f77bcf86cd799439011/cancel")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(404);
  });

  test("should return 403 when another user tries to cancel booking", async () => {
    const response = await request(app)
      .post(`/api/bookings/${otherUsersBooking._id}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(403);
  });

  test("should return 400 when booking is already cancelled", async () => {
    // Create booking with status: "cancelled"

    const response = await request(app)
      .post(`/api/bookings/${cancelledBooking._id}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(400);
  });
});
