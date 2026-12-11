import Booking from '../models/Booking.js';
import { BOOKING_STATUS } from '../constants/roles.js';

/**
 * Data access operations for Booking documents.
 */
const bookingRepository = {
  create(bookingData) {
    return Booking.create(bookingData);
  },

  findById(id) {
    return Booking.findById(id).populate('event');
  },

  findByUser(userId) {
    return Booking.find({ user: userId })
      .populate('event')
      .sort({ bookedAt: -1 });
  },

  findByEventIds(eventIds) {
    return Booking.find({ event: { $in: eventIds } })
      .populate('user', 'userId name email')
      .populate('event', 'eventId eventCode name artist venue dateTime ticketPrice')
      .sort({ bookedAt: -1 });
  },

  cancelConfirmedAtomically(bookingId, userId) {
    return Booking.findOneAndUpdate(
      {
        _id: bookingId,
        user: userId,
        status: BOOKING_STATUS.CONFIRMED,
      },
      { $set: { status: BOOKING_STATUS.CANCELLED } },
      { new: true }
    ).populate('event');
  },
};

export default bookingRepository;
