import request from "supertest";
import mongoose from "mongoose";
import app from "../src/app.js";
import User from "../src/models/User.js";
import Event from "../src/models/Event.js";
import { generateToken } from "../src/utils/jwt.js";
import { ROLES } from "../src/constants/roles.js";

describe("Events API", () => {
  let adminToken;
  let userToken;

  beforeEach(async () => {
    await User.deleteMany({});
    await Event.deleteMany({});

    const admin = await User.create({
      name: "Admin",
      email: "admin@test.com",
      password: "password123",
      role: ROLES.ADMIN,
    });

    const user = await User.create({
      name: "User",
      email: "user@test.com",
      password: "password123",
      role: ROLES.USER,
    });

    adminToken = generateToken({ id: admin._id });
    userToken = generateToken({ id: user._id });
  });

  describe("POST /api/events", () => {
    const validEvent = {
      eventCode: "EVT001",
      name: "Music Festival",
      artist: "Artist Name",
      venue: "Ahmedabad",
      category: "Music",
      dateTime: "2027-01-15T18:00:00.000Z",
      ticketPrice: 500,
      totalSeats: 100,
    };

    it("should create an event when requested by an admin", async () => {
      const response = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(validEvent);

      expect(response.status).toBe(201);
      expect(response.body.data.eventCode).toBe("EVT001");
    });

    it("should reject requests from unauthenticated users", async () => {
      const response = await request(app).post("/api/events").send(validEvent);

      expect(response.status).toBe(401);
    });

    it("should reject requests from normal users", async () => {
      const response = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${userToken}`)
        .send(validEvent);

      expect(response.status).toBe(403);
    });

    it("should reject duplicate event codes", async () => {
      await Event.create({
        ...validEvent,
        createdBy: new mongoose.Types.ObjectId(),
      });

      const response = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(validEvent);

      expect(response.status).toBe(409);
      expect(response.body.message).toMatch(/event code already exists/i);
    });
  });

  describe("GET /api/events", () => {
    it("should return only upcoming events", async () => {
      const now = new Date();

      await Event.create([
        {
          eventCode: "PAST001",
          name: "Past Event",
          artist: "Artist",
          venue: "Ahmedabad",
          category: "Music",
          dateTime: new Date(now.getTime() - 86400000),
          ticketPrice: 500,
          totalSeats: 100,
          createdBy: new mongoose.Types.ObjectId(),
        },
        {
          eventCode: "UPCOMING001",
          name: "Upcoming Event",
          artist: "Artist",
          venue: "Ahmedabad",
          category: "Music",
          dateTime: new Date(now.getTime() + 86400000),
          ticketPrice: 500,
          totalSeats: 100,
          createdBy: new mongoose.Types.ObjectId(),
        },
      ]);

      const response = await request(app)
        .get("/api/events")
        .set("Authorization", `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].eventCode).toBe("UPCOMING001");
    });

    it("should reject unauthenticated requests", async () => {
      const response = await request(app).get("/api/events");

      expect(response.status).toBe(401);
    });
  });
});
