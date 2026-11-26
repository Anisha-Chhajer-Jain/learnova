// backend/config/env.js
const path = require('path');
const dotenv = require('dotenv');

// Load environment variables from backend/.env
dotenv.config({
  path: path.resolve(__dirname, '..', '.env'),
});

const port = process.env.PORT || 5000;
const mongoUri = process.env.MONGODB_URI;
const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret || jwtSecret === 'changeme') {
  console.warn(' WARNING: JWT_SECRET is not securely set in backend/.env.');
}

module.exports = {
  port,
  mongoUri,
  jwtSecret: jwtSecret || 'learnova_secure_jwt_secret',
};
