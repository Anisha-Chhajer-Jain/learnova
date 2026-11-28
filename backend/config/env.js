// backend/config/env.js
const path = require('path');
const dotenv = require('dotenv');

// Load environment variables from backend/.env if present
dotenv.config({
  path: path.resolve(__dirname, '..', '.env'),
});

const DEFAULT_MONGO_URI =
  'mongodb+srv://learnova:learnova@cluster0.slwensz.mongodb.net/learnova?retryWrites=true&w=majority';
const DEFAULT_JWT_SECRET =
  'f29ae53384c7be706a33093f4aaa9945a6d6235697d1cd7a49ebabfd5d4b6460ffe2f17ae86ec854a1c9e6d4bfea8b77fa950fd39cda977823c8b7622e2388c4';

const port = process.env.PORT || 5000;
const mongoUri = process.env.MONGODB_URI || DEFAULT_MONGO_URI;
const jwtSecret = process.env.JWT_SECRET || DEFAULT_JWT_SECRET;

module.exports = {
  port,
  mongoUri,
  jwtSecret,
};
