import dotenv from "dotenv";
import { randomBytes } from "node:crypto";
import mongoose from "mongoose";

import User from "../models/User.js";

dotenv.config();

const seedUsers = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log(`Connected to MongoDB database: ${mongoose.connection.name}`);
    const admin2Password = randomBytes(24).toString("hex");
    const users = [
      {
        name: "Admin User",
        email: "admin@test.com",
        password: "admin1234",
        role: "admin",
      },
      {
        name: "Admin User 2",
        email: "admin2@test.com",
        password: admin2Password,
        role: "admin",
      },
      {
        name: "John Doe",
        email: "john@test.com",
        password: "john1234",
        role: "user",
      },
      {
        name: "Alice Smith",
        email: "alice@test.com",
        password: "alice1234",
        role: "user",
      },
    ];

    for (const userData of users) {
      const existingUser = await User.findOne({
        email: userData.email,
      });

      if (existingUser) {
        if (userData.email === "admin@test.com") {
          existingUser.name = userData.name;
          existingUser.password = userData.password;
          existingUser.markModified("password");
          existingUser.role = userData.role;

          await existingUser.save();

          console.log(`Updated Admin: ${userData.email}`);
        } else if (userData.email === "admin2@test.com") {
          existingUser.name = userData.name;
          existingUser.role = userData.role;
          await existingUser.save();
          console.log(`Admin already exists; password retained: ${userData.email}`);
        } else {
          console.log(`Already Exists: ${userData.email}`);
        }
      } else {
        await User.create(userData);
        console.log(`Created: ${userData.email}`);
        if (userData.email === "admin2@test.com") {
          console.log(`One-time password: ${userData.password}`);
        }
      }
    }

    console.log("Seeding Completed");
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

seedUsers();
