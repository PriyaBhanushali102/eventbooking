import mongoose from 'mongoose';

/**
 * Connect to MongoDB using the provided connection URI.
 * @param {string} uri - MongoDB connection string.
 */
export async function connectDB(uri) {
  if (!uri) {
    throw new Error('MONGO_URI is required to connect to MongoDB');
  }
  await mongoose.connect(uri);
  return mongoose.connection;
}
