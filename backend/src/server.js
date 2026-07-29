const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']); // Force reliable DNS resolvers to fix Atlas querySrv ECONNREFUSED on Windows
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Connect Database
connectDB();

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Define Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/profile', require('./routes/profileRoutes'));
app.use('/api/meal-plan', require('./routes/mealPlanRoutes'));
app.use('/api/workout-plan', require('./routes/workoutPlanRoutes'));
app.use('/api/progress', require('./routes/progressRoutes'));
app.use('/api/workout-log', require('./routes/workoutLogRoutes'));
app.use('/api/water', require('./routes/waterLogRoutes'));
app.use('/api/sleep', require('./routes/sleepLogRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/ai-coach', require('./routes/aiCoachRoutes'));
app.use('/api/conversations', require('./routes/conversationRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));
app.use('/api/challenges', require('./routes/challengeRoutes'));
app.use('/api/fitness-twin', require('./routes/fitnessTwinRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/league', require('./routes/leagueRoutes'));
app.use('/api', require('./routes/calorieRoutes'));

// Scheduler initialization
const { startScheduler } = require('./services/scheduler');
startScheduler().catch(err => console.error('[Scheduler Init Error]', err));

// Root Endpoint for verification
app.get('/api/health', (req, res) => {
  res.json({ status: 'up', message: 'MaxxFit API is healthy' });
});

// Centralized Error Handler Middleware
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => console.log(`Server started on port ${PORT}`));

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`\n[Server Error] Port ${PORT} is already in use!`);
    console.error('===============================================================');
    console.error(`Another process is already running on port ${PORT}.`);
    console.error(`To fix this:`);
    console.error(`  1. Terminate any other node/nodemon servers or programs using port ${PORT}.`);
    console.error(`  2. Or, change the PORT variable in backend/.env to another port (e.g. PORT=5001).`);
    console.error('===============================================================\n');
    process.exit(1);
  } else {
    console.error(`Server startup error: ${error.message}`);
    process.exit(1);
  }
});
// Water and AI Coach routes configured successfully
