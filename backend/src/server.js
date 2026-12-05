
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const env = require('./config/env');
const { connectDatabase } = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const ApiError = require('./utils/ApiError');

const authRoutes = require('./routes/auth.routes');
const walletRoutes = require('./routes/wallet.routes');
const transactionRoutes = require('./routes/transaction.routes');
const notificationRoutes = require('./routes/notification.routes');
const adminRoutes = require('./routes/admin.routes');
const groupRoutes = require('./routes/group.routes');
const requestRoutes = require('./routes/request.routes');

const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);

app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);

app.use(express.json({ limit: '10kb' }));
app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));

// Health check: does not require a database connection.
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    service: 'SecurePay API',
    status: 'ok',
  });
});

// Connect to MongoDB before handling API requests.
app.use('/api', async (req, res, next) => {
  try {
    await connectDatabase();
    next();
  } catch (err) {
    next(err);
  }
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/requests', requestRoutes);

// 404 handler
app.use((req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.originalUrl}`));
});

// Global error handler
app.use(errorHandler);

// Local development server.
// Vercel imports the app without starting this listener.
if (require.main === module) {
  async function start() {
    await connectDatabase();

    app.listen(env.port, '0.0.0.0', () => {
      console.log(`SecurePay API listening on port ${env.port}`);
    });
  }

  start().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

// Export Express application for Vercel.
module.exports = app;
