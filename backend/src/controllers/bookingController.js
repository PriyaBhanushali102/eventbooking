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

  const now = new Date();
  const updatedEvent = await Event.findOneAndUpdate(
    {
      _id: req.params.id,
      dateTime: { $gt: now },
      seatsAvailable: { $gte: tickets },
    },
    {
      $inc: { seatsAvailable: -tickets },
    },
    { new: true },
  );

  if (!updatedEvent) {
    const event = await Event.findById(req.params.id).select(
      "dateTime seatsAvailable",
    );

    if (!event) {
      throw new AppError("Event not found", 404);
    }

    if (event.dateTime <= new Date()) {
      throw new AppError("Cannot book a past event", 400);
    }

    if (event.seatsAvailable < tickets) {
      throw new AppError("Not enough seats available", 400);
    }

    throw new AppError("Event availability changed. Please try again.", 409);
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

export const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({
    user: req.user._id,
  })
    .populate("event")
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: bookings.length,
    data: bookings,
  });
});

export const cancelBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Validate booking ID
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError("Invalid booking ID", 400);
  }

  // Find booking
  const booking = await Booking.findById(id);

  if (!booking) {
    throw new AppError("Booking not found", 404);
  }

  // Check booking ownership
  if (booking.user.toString() !== req.user._id.toString()) {
    throw new AppError("You are not authorized to cancel this booking", 403);
  }

  // Check whether booking is already cancelled
  if (booking.status === "cancelled") {
    throw new AppError("Booking is already cancelled", 400);
  }

  // Find associated event
  const event = await Event.findById(booking.event);

  if (!event) {
    throw new AppError("Event not found", 404);
  }

  // Prevent cancellation after event starts
  if (event.dateTime <= new Date()) {
    throw new AppError("Cannot cancel booking after event starts", 400);
  }

  // Update only if booking is still confirmed.
  // This prevents duplicate cancellation and seat restoration.
  const cancelledBooking = await Booking.findOneAndUpdate(
    {
      _id: id,
      user: req.user._id,
      status: "confirmed",
    },
    {
      $set: { status: "cancelled" },
    },
    {
      new: true,
    },
  );

  if (!cancelledBooking) {
    throw new AppError("Booking is already cancelled", 400);
  }

  // Restore available seats
  await Event.findByIdAndUpdate(event._id, {
    $inc: { seatsAvailable: booking.tickets },
  });

  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: cancelledBooking,
  });
});
