import Event from '../models/Event.js';

/**
 * Data access operations for Event documents.
 */
const eventRepository = {
  create(eventData) {
    return Event.create(eventData);
  },

  findById(id) {
    return Event.findById(id);
  },

  findByEventCode(eventCode) {
    return Event.findOne({ eventCode: eventCode.toUpperCase() });
  },

  findUpcoming(now = new Date()) {
    return Event.find({ dateTime: { $gt: now } }).sort({ dateTime: 1 });
  },

  search(filter) {
    return Event.find(filter).sort({ dateTime: 1 });
  },

  findByCreator(adminId) {
    return Event.find({ createdBy: adminId }).sort({ dateTime: 1 });
  },

  updateById(id, updates) {
    return Event.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });
  },

  deleteById(id) {
    return Event.findByIdAndDelete(id);
  },

  reserveSeatsAtomically(eventId, tickets, now = new Date()) {
    return Event.findOneAndUpdate(
      {
        _id: eventId,
        dateTime: { $gt: now },
        seatsAvailable: { $gte: tickets },
      },
      { $inc: { seatsAvailable: -tickets } },
      { new: true }
    );
  },

  releaseSeats(eventId, tickets) {
    return Event.findByIdAndUpdate(
      eventId,
      { $inc: { seatsAvailable: tickets } },
      { new: true }
    );
  },

  addSeats(eventId, seats) {
    return Event.findByIdAndUpdate(
      eventId,
      { $inc: { totalSeats: seats, seatsAvailable: seats } },
      { new: true, runValidators: true }
    );
  },
};

export default eventRepository;
