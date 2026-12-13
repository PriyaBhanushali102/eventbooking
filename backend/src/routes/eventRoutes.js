import express from "express";

import {
  createEvent,
  getEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
} from "../controllers/eventController.js";

import { bookEvent, addSeats } from "../controllers/bookingController.js";

import { protect } from "../middleware/authMiddleware.js";
import { adminOnly } from "../middleware/adminMiddleware.js";

const router = express.Router();

// Public routes
router.get("/", getEvents);
router.get("/search", searchEvents);

// Protected booking routes
router.post("/:id/book", protect, bookEvent);

// Admin-only routes
router.post("/:id/add-seats", protect, adminOnly, addSeats);
router.post("/", protect, adminOnly, createEvent);
router.put("/:id", protect, adminOnly, updateEvent);
router.delete("/:id", protect, adminOnly, deleteEvent);

export default router;
