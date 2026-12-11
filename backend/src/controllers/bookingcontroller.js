import mongoose from "mongoose";

import Event from "../models/Event.js";
import Booking from "../models/Booking.js";
import asyncHandler from "../utils/asyncHandler.js";
import AppError from "../utils/AppError.js";

// POST /api/events/:id/book
export const bookEvent = asyncHandler(async (req, res) => {
  const { tickets } = req.body;

  if (!Number.isInteger(tickets) || tickets <= 0) {
    throw new AppError("Tickets must be a positive integer", 400);
  }

  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new AppError("Invalid event ID", 400);
  }

  const event = await Event.findById(req.params.id);

  if (!event) {
    throw new AppError("Event not found", 404);
  }

  if (event.dateTime <= new Date()) {
    throw new AppError("Cannot book a past event", 400);
  }

  // Atomically reserve available seats to prevent overselling.
  const updatedEvent = await Event.findOneAndUpdate(
    {
      _id: event._id,
      seatsAvailable: { $gte: tickets },
    },
    {
      $inc: { seatsAvailable: -tickets },
    },
    { new: true },
  );

  if (!updatedEvent) {
    throw new AppError("Not enough seats available", 400);
  }

  try {
    const booking = await Booking.create({
      user: req.user._id,
      event: updatedEvent._id,
      tickets,
      totalPrice: updatedEvent.ticketPrice * tickets,
      status: "confirmed",
    });

    return res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: booking,
    });
  } catch (error) {
    // Restore seats if booking creation fails.
    await Event.updateOne(
      { _id: updatedEvent._id },
      { $inc: { seatsAvailable: tickets } },
    );

    throw error;
  }
});

// POST /api/events/:id/add-seats
export const addSeats = asyncHandler(async (req, res) => {
  const { seats } = req.body;

  if (!Number.isInteger(seats) || seats <= 0) {
    throw new AppError("Seats must be a positive integer", 400);
  }

  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new AppError("Invalid event ID", 400);
  }

  const event = await Event.findByIdAndUpdate(
    req.params.id,
    {
      $inc: {
        totalSeats: seats,
        seatsAvailable: seats,
      },
    },
    { new: true, runValidators: true },
  );

  if (!event) {
    throw new AppError("Event not found", 404);
  }

  return res.status(200).json({
    success: true,
    message: "Seats added successfully",
    data: event,
  });
});
