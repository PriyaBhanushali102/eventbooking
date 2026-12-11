import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { EVENT_CATEGORIES } from '../constants/roles.js';

const eventSchema = new mongoose.Schema(
  {
    eventId: {
      type: String,
      required: true,
      unique: true,
      default: () => crypto.randomUUID(),
    },
    eventCode: {
      type: String,
      required: [true, 'Event code is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: [true, 'Event name is required'],
      trim: true,
    },
    artist: {
      type: String,
      required: [true, 'Performing artist is required'],
      trim: true,
    },
    venue: {
      type: String,
      required: [true, 'Venue is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: EVENT_CATEGORIES,
      lowercase: true,
      trim: true,
    },
    dateTime: {
      type: Date,
      required: [true, 'Event date and time are required'],
    },
    ticketPrice: {
      type: Number,
      required: [true, 'Ticket price is required'],
      min: [0, 'Ticket price cannot be negative'],
    },
    totalSeats: {
      type: Number,
      required: [true, 'Total seats is required'],
      min: [1, 'Total seats must be at least 1'],
      validate: {
        validator: Number.isInteger,
        message: 'totalSeats must be a whole number',
      },
    },
    seatsAvailable: {
      type: Number,
      required: true,
      min: [0, 'Seats available cannot be negative'],
      default: function defaultSeatsAvailable() {
        return this.totalSeats;
      },
      validate: [
        {
          validator: Number.isInteger,
          message: 'seatsAvailable must be a whole number',
        },
        {
          validator: function seatsWithinTotal(value) {
            if (this.totalSeats == null) return true;
            return value <= this.totalSeats;
          },
          message: 'seatsAvailable cannot exceed totalSeats',
        },
      ],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

export default mongoose.model('Event', eventSchema);
