const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cookieParser = require('cookie-parser');
require('dotenv').config();

const tenderRoutes = require('./routes/tenders');
const bidRoutes = require('./routes/bids');
const evaluationRoutes = require('./routes/evaluations');
const complaintRoutes = require('./routes/complaints');
const paymentRoutes = require('./routes/payments');
const mockTelebirrRoutes = require('./routes/mockTelebirr'); // Mock Telebirr
const userRoutes = require('./routes/users');
const notificationRoutes = require('./routes/notifications');
const documentRoutes = require('./routes/documentRoutes');
const testEmailRoutes = require('./routes/testEmail');

const { corsOriginValidator } = require('./config/cors');

const app = express();
app.use(cors({
  origin: corsOriginValidator,
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});
const path = require('path');

// Enforce HTTPS in production
if (process.env.NODE_ENV === 'production') {
  app.use((req, res, next) => {
    if (req.header('x-forwarded-proto') !== 'https') {
      res.redirect(`https://${req.header('host')}${req.url}`);
    } else {
      next();
    }
  });
}

// Connect to MongoDB - use wsutendering if no env var is set
const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/wsutendering';
mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(async () => {
    console.log('✅ MongoDB connected');

    // Check if database is empty and remind to seed
    const User = require('./models/User');
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log('📦 Database is empty. To populate with sample data, run: node seed-database.js');
    } else {
      console.log(`📊 Database has ${userCount} users.`);
    }
  })
  .then(() => {
    // Run initial check for expired tenders after DB is connected
    const { closeExpiredTenders } = require('./utils/tenderCron');
    closeExpiredTenders().catch(err => console.error('Error running initial tender close check:', err));
  })
  .catch(err => console.error('❌ MongoDB connection error:', err));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Backend is working!' });
});

// Tender endpoints
app.use('/api/tenders', tenderRoutes);
app.use('/api/bids', bidRoutes);
app.use('/api/evaluations', evaluationRoutes);
app.use('/api/feedback', require('./routes/feedback'));
// Alias to avoid path typos
app.use('/api/evaluation', evaluationRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/users', userRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/test/email', testEmailRoutes);
app.use('/api/mock-telebirr', mockTelebirrRoutes); // Register Mock Route
app.use('/api/audit-logs', require('./routes/auditLogs'));
app.use('/api/analytics', require('./routes/analytics'));

// Serve uploaded files from /uploads when local-disk fallback is used
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Generic error handler — return JSON for errors (helps surface Cloudinary errors clearly)
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err && err.stack ? err.stack : err);
  res.status(500).json({ success: false, message: err?.message || 'Internal Server Error' });
});

// Auto-close expired tenders (runs every minute for high precision)
const { closeExpiredTenders } = require('./utils/tenderCron');
setInterval(async () => {
  try {
    await closeExpiredTenders();
  } catch (error) {
    console.error('Error in tender cron job:', error);
  }
}, 60000); // Every minute (60000 ms)

// Also run on server start - MOVED TO INSIDE DB CONNECT
// closeExpiredTenders().catch(err => console.error('Error running initial tender close check:', err));

const PORT = process.env.PORT || 5000;

// Create HTTP server
const http = require('http');
const server = http.createServer(app);

// Initialize Socket.io
const socketUtil = require('./socket');
const io = socketUtil.init(server);

io.on('connection', (socket) => {
  console.log('🔌 New client connected:', socket.id);

  // Join user-specific room
  socket.on('join', (userId) => {
    if (userId) {
      socket.join(userId);
      console.log(`👤 User ${userId} joined room`);
    }
  });

  socket.on('disconnect', () => {
    console.log('❌ Client disconnected:', socket.id);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT} - accessible from network`);
  console.log('📅 Auto-close tender cron job is active (runs every minute)');
  console.log('⚡ Socket.io initialized');
});