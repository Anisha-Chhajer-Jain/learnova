// // backend/server.js
// const express = require('express');
// const path = require('path');
// const cors = require('cors');
// const mongoose = require('mongoose');
// const { port } = require('./config/env');
// const connectDB = require('./config/db');

// const app = express();

// // Standard middleware
// app.use(cors());
// app.use(express.json());

// // Browser favicon handler (prevents 404 console warnings)
// app.get('/favicon.ico', (req, res) => res.status(204).end());

// // Root home route
// app.get('/', (req, res) => {
//   res.json({
//     success: true,
//     message: 'Learnova API is running successfully!',
//   });
// });

// // Health check endpoint with database connection status
// app.get('/api/health', (req, res) => {
//   const isConnected = mongoose.connection.readyState === 1;
//   res.status(isConnected ? 200 : 503).json({
//     success: isConnected,
//     message: isConnected ? 'Learnova API is healthy' : 'Database connection not ready',
//     database: isConnected ? 'connected' : 'disconnected',
//     timestamp: Date.now(),
//   });
// });

// // Mount application API routes
// const authRoutes = require('./routes/auth');
// const studySessionRoutes = require('./routes/studySessions');
// const taskRoutes = require('./routes/tasks');
// const noteRoutes = require('./routes/notes');
// const uploadRoutes = require('./routes/upload');
// const focusSessionRoutes = require('./routes/focusSessions');
// const notificationRoutes = require('./routes/notifications');
// const subjectRoutes = require('./routes/subjects');
// const bookmarkRoutes = require('./routes/bookmarks');
// const aiRoutes = require('./routes/ai');
// const documentRoutes = require('./routes/documents');
// const quizRoutes = require('./routes/quizzes');
// const flashcardRoutes = require('./routes/flashcards');
// const revisionRoutes = require('./routes/revision');
// const analyticsRoutes = require('./routes/analytics');

// app.use('/api/auth', authRoutes);
// app.use('/api/study-sessions', studySessionRoutes);
// app.use('/api/tasks', taskRoutes);
// app.use('/api/notes', noteRoutes);
// app.use('/api/uploads', uploadRoutes);
// app.use('/api/focus-sessions', focusSessionRoutes);
// app.use('/api/notifications', notificationRoutes);
// app.use('/api/subjects', subjectRoutes);
// app.use('/api/bookmarks', bookmarkRoutes);
// app.use('/api/ai', aiRoutes);
// app.use('/api/documents', documentRoutes);
// app.use('/api/quizzes', quizRoutes);
// app.use('/api/flashcards', flashcardRoutes);
// app.use('/api/revision', revisionRoutes);
// app.use('/api/analytics', analyticsRoutes);

// // Serve uploaded files statically
// app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// // 404 handler for unknown routes
// app.use((req, res) => {
//   res.status(404).json({
//     success: false,
//     error: 'Route not found',
//     path: req.originalUrl,
//   });
// });

// // Global error handler
// app.use((err, req, res, next) => {
//   console.error('Unhandled server error:', err);
//   res.status(err.status || 500).json({
//     success: false,
//     error: err.message || 'Internal Server Error',
//   });
// });

// // Start server strictly after database connection
// connectDB().then(() => {
//   const server = app.listen(port, '0.0.0.0', () => {
//     console.log(`🚀 Learnova Server listening on ${port}`);
//   });

//   server.on('error', (err) => {
//     if (err.code === 'EADDRINUSE') {
//       const fallbackPort = Number(port) + 1;
//       console.warn(`  Port ${port} is in use, attempting fallback to http://localhost:${fallbackPort}`);
//       app.listen(fallbackPort, '0.0.0.0', () => {
//         console.log(`Learnova Server listening on http://0.0.0.0:${fallbackPort}`);
//       });
//     } else {
//       console.error(' Server startup error:', err);
//     }
//   });
// });

// backend/server.js

const express = require('express');
const path = require('path');
const cors = require('cors');
const mongoose = require('mongoose');

const { port } = require('./config/env');
const connectDB = require('./config/db');

const app = express();

// ==========================================
// 1. MIDDLEWARE
// ==========================================

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ==========================================
// 2. ROOT ROUTE
// ==========================================

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Learnova API is running successfully!',
    version: '1.0.0',
  });
});

// ==========================================
// 3. HEALTH CHECK
// ==========================================

app.get('/api/health', (req, res) => {
  const isConnected = mongoose.connection.readyState === 1;

  res.status(isConnected ? 200 : 503).json({
    success: isConnected,
    message: isConnected
      ? 'Learnova API is healthy'
      : 'Database connection not ready',
    database: isConnected ? 'connected' : 'disconnected',
    timestamp: Date.now(),
  });
});

// ==========================================
// 4. IMPORT API ROUTES
// ==========================================

const authRoutes = require('./routes/auth');
const studySessionRoutes = require('./routes/studySessions');
const taskRoutes = require('./routes/tasks');
const noteRoutes = require('./routes/notes');
const uploadRoutes = require('./routes/upload');
const focusSessionRoutes = require('./routes/focusSessions');
const notificationRoutes = require('./routes/notifications');
const subjectRoutes = require('./routes/subjects');
const bookmarkRoutes = require('./routes/bookmarks');
const aiRoutes = require('./routes/ai');
const documentRoutes = require('./routes/documents');
const quizRoutes = require('./routes/quizzes');
const flashcardRoutes = require('./routes/flashcards');
const revisionRoutes = require('./routes/revision');
const analyticsRoutes = require('./routes/analytics');

// ==========================================
// 5. REGISTER API ROUTES
// ==========================================

app.use('/api/auth', authRoutes);

app.use('/api/study-sessions', studySessionRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/focus-sessions', focusSessionRoutes);
app.use('/api/notifications', notificationRoutes);

app.use('/api/subjects', subjectRoutes);
app.use('/api/bookmarks', bookmarkRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/flashcards', flashcardRoutes);
app.use('/api/revision', revisionRoutes);
app.use('/api/analytics', analyticsRoutes);

// ==========================================
// 6. SERVE UPLOADED FILES
// ==========================================

app.use(
  '/uploads',
  express.static(path.join(__dirname, 'uploads'))
);

// ==========================================
// 7. FAVICON HANDLER
// ==========================================

app.get('/favicon.ico', (req, res) => {
  res.status(204).end();
});

// ==========================================
// 8. 404 HANDLER
// ==========================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found',
    path: req.originalUrl,
  });
});

// ==========================================
// 9. GLOBAL ERROR HANDLER
// ==========================================

app.use((err, req, res, next) => {
  console.error('Learnova Server Error:', err);

  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal Server Error',
  });
});

// ==========================================
// 10. START SERVER AFTER DATABASE CONNECTION
// ==========================================

const PORT = process.env.PORT || port || 5000;

async function startServer() {
  try {
    await connectDB();

    app.listen(PORT, '0.0.0.0', () => {
      console.log(
        `Learnova Server running on port ${PORT}`
      );
      console.log('Database connected successfully');
    });

  } catch (error) {
    console.error('Failed to start Learnova Server:', error);
    process.exit(1);
  }
}

startServer();

module.exports = app;
