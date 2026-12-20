import mongoose from 'mongoose';
import env from '../config/env.js';

const DEFAULT_TEST_URI = 'mongodb://127.0.0.1:27017/interntrack_test';

export const connectTestDB = async () => {
  const testUri = process.env.MONGODB_TEST_URI?.trim() || env.mongodbTestUri || DEFAULT_TEST_URI;

  if (env.mongodbUri && testUri === env.mongodbUri) {
    throw new Error('Refusing to run tests against the development/production MONGODB_URI');
  }

  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(testUri, { serverSelectionTimeoutMS: 3000 });
  }

  if (!mongoose.connection.name.toLowerCase().includes('test')) {
    await mongoose.disconnect();
    throw new Error(`Refusing to mutate non-test database: ${mongoose.connection.name}`);
  }
};

export const clearTestDB = async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
};

export const disconnectTestDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    if (mongoose.connection.name.toLowerCase().includes('test')) {
      await mongoose.connection.dropDatabase();
    }
    await mongoose.disconnect();
  }
};
