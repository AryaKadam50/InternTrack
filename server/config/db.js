import mongoose from 'mongoose';
import env from './env.js';

export const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI?.trim() || env.mongodbUri;

    if (!mongoUri) {
      throw new Error('MONGODB_URI is not defined in environment variables');
    }

    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    process.exit(1);
  }
};