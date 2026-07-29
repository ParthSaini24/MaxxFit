const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '../../.env') });

const connectDB = require('../config/db');
const User = require('../models/User');

const fixSeasonYear = async () => {
  try {
    await connectDB();
    console.log('Connected to MongoDB...');

    const currentYear = new Date().getFullYear();
    const result = await User.updateMany(
      { seasonYear: { $gt: currentYear } },
      {
        $set: {
          seasonYear: currentYear,
          seasonStartedAt: new Date(currentYear, 0, 1),
          seasonEndsAt: new Date(currentYear, 11, 31, 23, 59, 59)
        }
      }
    );

    console.log(`Successfully repaired ${result.modifiedCount} user(s) to seasonYear: ${currentYear}.`);
    process.exit(0);
  } catch (err) {
    console.error('Error fixing season year:', err);
    process.exit(1);
  }
};

fixSeasonYear();
