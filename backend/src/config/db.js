const mongoose = require('mongoose');
const dns = require('dns');

// Ensure reliable DNS SRV resolution for MongoDB Atlas on Windows environments
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (dnsErr) {
  console.warn('[Warning] Unable to override DNS servers:', dnsErr.message);
}

const connectDB = async () => {
  const remoteUri = process.env.MONGO_URI;
  const localUri = 'mongodb://127.0.0.1:27017/maxxfit';

  // Helper function to seed data
  const runSeeders = async () => {
    try {
      const seedFoods = require('./seedFoods');
      await seedFoods();
      const seedExercises = require('./seedExercises');
      await seedExercises();
      // One-time migration: grandfather existing users as email-verified
      const User = require('../models/User');
      const result = await User.updateMany(
        { isEmailVerified: { $exists: false } },
        { $set: { isEmailVerified: true } }
      );
      if (result.modifiedCount > 0) {
        console.log(`[Migration] Grandfathered ${result.modifiedCount} existing user(s) as email-verified.`);
      }
    } catch (seedError) {
      console.warn(`[Warning] Database seeding encountered an error: ${seedError.message}`);
    }
  };

  // 1. Attempt connection using remote MongoDB URI (if configured)
  if (remoteUri) {
    try {
      console.log('Connecting to remote MongoDB database...');
      const conn = await mongoose.connect(remoteUri, {
        serverSelectionTimeoutMS: 5000, // Timeout after 5 seconds instead of 30
      });
      console.log(`MongoDB Connected (Remote Atlas): ${conn.connection.host}`);
      await runSeeders();
      return;
    } catch (error) {
      console.error(`\n[Database Error] Failed to connect to Remote MongoDB: ${error.message}`);
      console.log('Troubleshooting remote connection:');
      console.log('1. Ensure your IP address is whitelisted in MongoDB Atlas Network Access rules.');
      console.log('2. Verify your internet connection is active and not blocking port 27017.');
      console.log('3. Double check the MONGO_URI credentials in backend/.env.');
      console.log('\nAttempting fallback to local MongoDB database...\n');
    }
  }

  // 2. Fallback to local MongoDB
  try {
    const conn = await mongoose.connect(localUri, {
      serverSelectionTimeoutMS: 3000, // Timeout after 3 seconds for local DB
    });
    console.log(`MongoDB Connected (Local): ${conn.connection.host}`);
    await runSeeders();
  } catch (error) {
    console.error(`\n[Database Error] Local MongoDB Connection Failed: ${error.message}`);
    console.error('===============================================================');
    console.error('CRITICAL: Could not connect to either remote or local MongoDB.');
    console.error('To run MaxxFit successfully, please do one of the following:');
    console.error('  A) Start your local MongoDB server (typically: mongod)');
    console.error('  B) Fix your internet/Atlas IP whitelist config in backend/.env');
    console.error('===============================================================\n');
    process.exit(1);
  }
};

module.exports = connectDB;
