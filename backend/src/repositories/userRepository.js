import User from '../models/User.js';

/**
 * Data access operations for User documents.
 */
const userRepository = {
  create(userData) {
    return User.create(userData);
  },

  findByEmail(email) {
    return User.findOne({ email: email.toLowerCase() }).select('+password');
  },

  findById(id) {
    return User.findById(id);
  },

  addBookingRef(userId, bookingId) {
    return User.findByIdAndUpdate(
      userId,
      { $addToSet: { bookings: bookingId } },
      { new: true }
    );
  },
};

export default userRepository;
