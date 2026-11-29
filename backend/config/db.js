const mongoose = require('mongoose');
const { mongoUri } = require('./env');

async function connectDB() {
  if (!mongoUri) {
    console.error('❌ MONGODB_URI is not defined and no default is available.');
    console.error('   Set MONGODB_URI in Render Environment Variables.');
    // Do NOT exit — allow server to boot so health check can still respond
    return;
  }

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log('✅ MongoDB connected successfully');
  } catch (err) {
    console.error('❌ MongoDB connection error:', err.message || err);
    console.error('Troubleshooting:');
    console.error('1. Set MONGODB_URI in Render → Environment Variables');
    console.error('2. In MongoDB Atlas, add 0.0.0.0/0 to Network Access → IP Allowlist');
    console.error('3. Verify your Atlas username and password are correct');
    console.error('⚠️  Server will continue without DB — API calls needing DB will fail until reconnected\n');
    // Do NOT call process.exit(1) — Render will keep restarting which helps nothing
    // Instead schedule a reconnect attempt
    setTimeout(() => {
      console.log('🔄 Retrying MongoDB connection...');
      connectDB();
    }, 15000);
  }
}

module.exports = connectDB;
