const mongoose = require('mongoose');
const { mongoUri } = require('./env');

async function connectDB() {
  if (!mongoUri) {
    console.error(' MONGODB_URI is not defined in backend/.env');
    console.error('   Please add your MongoDB connection string in backend/.env:');
    console.error('   MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.example.mongodb.net/learnova?retryWrites=true&w=majority\n');
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 8000,
    });
    console.log(' MongoDB connected successfully');
  } catch (err) {
    console.error('MongoDB connection error:', err.message || err);
    console.error('Troubleshooting:');
    console.error('1. Verify your database username and password in backend/.env');
    console.error('2. In MongoDB Atlas, ensure Network Access allows your current IP (or 0.0.0.0/0 for development)');
    console.error('3. Verify network/firewall permits outbound connections to port 27017\n');
    process.exit(1);
  }
}

module.exports = connectDB;
