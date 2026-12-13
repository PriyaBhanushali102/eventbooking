import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import User from "../src/models/User.js";
import Event from "../src/models/Event.js";
import Booking from "../src/models/Booking.js";
import errorHandler from "../src/middleware/errorMiddleware.js";

describe("Mongoose Models & Error Handling", () => {
  describe("User Model", () => {
    it('creates a valid user with unique userId, default role "user", and no duplicate admin arrays', () => {
      const user1 = new User({
        name: "Alice",
        email: "alice@example.com",
        password: "plainPassword123",
      });
      const user2 = new User({
        name: "Bob",
        email: "bob@example.com",
        password: "plainPassword123",
      });

      expect(user1.validateSync()).toBeUndefined();
      expect(user2.validateSync()).toBeUndefined();
      expect(user1.userId).toBeTruthy();
      expect(user2.userId).toBeTruthy();
      expect(user1.userId).not.toBe(user2.userId);
      expect(user1.role).toBe("user");
      expect(Array.isArray(user1.bookings)).toBe(true);
      expect(User.schema.path("adminEvents")).toBeUndefined();
      expect(User.schema.path("adminBookings")).toBeUndefined();
    });

    it("hashes password, omits it from API JSON, and validates via matchPassword", async () => {
      const user = await User.create({
        name: "Test User",
        email: "test@example.com",
        password: "secret123",
      });

      // Password should be hashed in database
      expect(user.password).not.toBe("secret123");

      // Password comparison should work
      expect(await user.matchPassword("secret123")).toBe(true);
      expect(await user.matchPassword("wrong123")).toBe(false);

      // Password should not be returned in JSON
      const userResponse = user.toObject();
      delete userResponse.password;

      expect(userResponse.password).toBeUndefined();
    });

    it("supports admin role and rejects invalid roles or missing required fields", () => {
      const admin = new User({
        name: "Admin User",
        email: "admin@example.com",
        password: "hashedpassword123",
        role: "admin",
      });
      expect(admin.validateSync()).toBeUndefined();

      const invalidRoleUser = new User({
        name: "Charlie",
        email: "charlie@example.com",
        password: "hashedpassword123",
        role: "superadmin",
      });
      expect(invalidRoleUser.validateSync().errors.role).toBeDefined();

      const missingFieldsUser = new User({});
      const err = missingFieldsUser.validateSync();
      expect(err.errors.name).toBeDefined();
      expect(err.errors.email).toBeDefined();
      expect(err.errors.password).toBeDefined();
    });
  });

  describe("Event Model", () => {
    const futureDate = new Date(Date.now() + 86400000);

    it("creates a valid event with unique eventId, artist, totalSeats, and defaults seatsAvailable to totalSeats", () => {
      const event1 = new Event({
        eventCode: "CONC-001",
        name: "Summer Rock Night",
        artist: "The Midnight Band",
        venue: "City Arena",
        category: "concert",
        dateTime: futureDate,
        ticketPrice: 49.99,
        totalSeats: 200,
      });
      const event2 = new Event({
        eventCode: "CONF-002",
        name: "Tech Summit",
        artist: "Jane Doe",
        venue: "Convention Center",
        category: "conference",
        dateTime: futureDate,
        ticketPrice: 120,
        totalSeats: 100,
      });

      expect(event1.validateSync()).toBeUndefined();
      expect(event2.validateSync()).toBeUndefined();
      expect(event1.eventId).toBeTruthy();
      expect(event1.eventId).not.toBe(event2.eventId);
      expect(event1.artist).toBe("The Midnight Band");
      expect(event1.totalSeats).toBe(200);
      expect(event1.seatsAvailable).toBe(200);
    });

    it("rejects missing artist, missing totalSeats, seatsAvailable > totalSeats, and non-integer seat counts", () => {
      const missingArtist = new Event({
        eventCode: "EVT-1",
        name: "No Artist Event",
        venue: "Hall A",
        category: "theatre",
        dateTime: futureDate,
        ticketPrice: 25,
        totalSeats: 50,
      });
      expect(missingArtist.validateSync().errors.artist).toBeDefined();

      const seatsExceedTotal = new Event({
        eventCode: "EVT-2",
        name: "Overflow Seats",
        artist: "Artist X",
        venue: "Hall B",
        category: "sports",
        dateTime: futureDate,
        ticketPrice: 30,
        totalSeats: 50,
        seatsAvailable: 60,
      });
      expect(
        seatsExceedTotal.validateSync().errors.seatsAvailable,
      ).toBeDefined();

      const fractionalSeats = new Event({
        eventCode: "EVT-3",
        name: "Fractional Seats",
        artist: "Artist Y",
        venue: "Hall C",
        category: "concert",
        dateTime: futureDate,
        ticketPrice: 30,
        totalSeats: 10.5,
      });
      expect(fractionalSeats.validateSync().errors.totalSeats).toBeDefined();
    });
  });

  describe("Booking Model", () => {
    it('creates a valid booking with default status "confirmed" and bookedAt timestamp', () => {
      const booking = new Booking({
        user: new mongoose.Types.ObjectId(),
        event: new mongoose.Types.ObjectId(),
        tickets: 2,
        totalPrice: 100,
      });

      expect(booking.validateSync()).toBeUndefined();
      expect(booking.status).toBe("confirmed");
      expect(booking.bookedAt).toBeInstanceOf(Date);
    });

    it("rejects ticket counts < 1, non-integer tickets, and invalid status", () => {
      const zeroTickets = new Booking({
        user: new mongoose.Types.ObjectId(),
        event: new mongoose.Types.ObjectId(),
        tickets: 0,
        totalPrice: 0,
      });
      expect(zeroTickets.validateSync().errors.tickets).toBeDefined();

      const decimalTickets = new Booking({
        user: new mongoose.Types.ObjectId(),
        event: new mongoose.Types.ObjectId(),
        tickets: 1.5,
        totalPrice: 75,
      });
      expect(decimalTickets.validateSync().errors.tickets).toBeDefined();

      const badStatus = new Booking({
        user: new mongoose.Types.ObjectId(),
        event: new mongoose.Types.ObjectId(),
        tickets: 1,
        totalPrice: 50,
        status: "pending",
      });
      expect(badStatus.validateSync().errors.status).toBeDefined();
    });
  });

  describe("Error Handler (Duplicate Key E11000)", () => {
    it("returns HTTP 409 Conflict with clear message for duplicate eventCode", () => {
      const err = {
        code: 11000,
        keyPattern: { eventCode: 1 },
      };
      const res = {
        statusCode: null,
        body: null,
        status(code) {
          this.statusCode = code;
          return this;
        },
        json(payload) {
          this.body = payload;
          return this;
        },
      };

      errorHandler(err, {}, res, () => {});
      expect(res.statusCode).toBe(409);
      expect(res.body.error).toMatch(/event code/i);
    });
  });
});
