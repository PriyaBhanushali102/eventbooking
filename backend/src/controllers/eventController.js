import mongoose from "mongoose";
import Event from "../models/Event.js";
import asyncHandler from "../utils/asyncHandler.js";
import AppError from "../utils/AppError.js";

const allowedFields = [
  "eventCode",
  "name",
  "artist",
  "venue",
  "category",
  "dateTime",
  "ticketPrice",
  "totalSeats",
];

const getAllowedFields = (body) =>
  Object.fromEntries(
    Object.entries(body).filter(([key]) => allowedFields.includes(key)),
  );

const validateFutureDate = (dateTime) => {
  const date = new Date(dateTime);

  if (Number.isNaN(date.getTime()) || date <= new Date()) {
    throw new AppError("Event date must be in the future", 400);
  }

  return date;
};

const normalizeWriteError = (error) => {
  if (error.name === "ValidationError") {
    return new AppError(error.message, 400);
  }

  if (error.code === 11000) {
    return new AppError("Event code already exists", 409);
  }

  return error;
};

// Create Event
export const createEvent = asyncHandler(async (req, res) => {
  const eventData = getAllowedFields(req.body);

  if (eventData.dateTime !== undefined) {
    eventData.dateTime = validateFutureDate(eventData.dateTime);
  }

  let event;

  try {
    event = await Event.create({
      ...eventData,
      createdBy: req.user._id,
    });
  } catch (error) {
    throw normalizeWriteError(error);
  }

  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: event,
  });
});

// Get Upcoming Events
export const getEvents = asyncHandler(async (req, res) => {
  const events = await Event.find({
    dateTime: { $gte: new Date() },
  }).sort({ dateTime: 1 });

  res.status(200).json({
    success: true,
    data: events,
  });
});

// Search Events
export const searchEvents = asyncHandler(async (req, res) => {
  const { name, venue, category, startDate, endDate, minPrice, maxPrice } =
    req.query;

  const query = {
    dateTime: { $gte: new Date() },
  };

  if (name) {
    query.name = { $regex: name, $options: "i" };
  }

  if (venue) {
    query.venue = { $regex: venue, $options: "i" };
  }

  if (category) {
    query.category = category.toLowerCase();
  }

  if (startDate) {
    const start = new Date(startDate);

    if (Number.isNaN(start.getTime())) {
      throw new AppError("Invalid start date", 400);
    }

    query.dateTime.$gte = start;
  }

  if (endDate) {
    const end = new Date(endDate);

    if (Number.isNaN(end.getTime())) {
      throw new AppError("Invalid end date", 400);
    }

    query.dateTime.$lte = end;
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    query.ticketPrice = {};

    if (minPrice !== undefined) {
      query.ticketPrice.$gte = Number(minPrice);
    }

    if (maxPrice !== undefined) {
      query.ticketPrice.$lte = Number(maxPrice);
    }
  }

  const events = await Event.find(query).sort({ dateTime: 1 });

  res.status(200).json({
    success: true,
    data: events,
  });
});

// Update Event
export const updateEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Invalid event ID", 400);
  }

  const updateData = getAllowedFields(req.body);

  if (updateData.dateTime !== undefined) {
    updateData.dateTime = validateFutureDate(updateData.dateTime);
  }

  const event = await Event.findById(id);

  if (!event) {
    throw new AppError("Event not found", 404);
  }

  Object.assign(event, updateData);

  try {
    await event.save();
  } catch (error) {
    throw normalizeWriteError(error);
  }

  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: event,
  });
});

// Delete Event
export const deleteEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Invalid event ID", 400);
  }

  const event = await Event.findById(id);

  if (!event) {
    throw new AppError("Event not found", 404);
  }

  await event.deleteOne();

  res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: event,
  });
});
