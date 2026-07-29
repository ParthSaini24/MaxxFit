const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '../../.env') });

const connectDB = require('../config/db');
const LeagueHistory = require('../models/LeagueHistory');

const cleanLeagueHistory = async () => {
  try {
    await connectDB();
    console.log('Connected to MongoDB...');

    const currentYear = new Date().getFullYear();
    const result = await LeagueHistory.deleteMany({ year: { $gte: currentYear } });

    console.log(`Successfully removed ${result.deletedCount} test-created LeagueHistory document(s) for active/future year >= ${currentYear}.`);
    process.exit(0);
  } catch (err) {
    console.error('Error cleaning LeagueHistory:', err);
    process.exit(1);
  }
};

cleanLeagueHistory();
