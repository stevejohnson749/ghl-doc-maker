/**
 * Express Application Configuration
 * Sets up middleware, routes, and error handling.
 */
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');

const routes = require('./routes');
const errorHandler = require('./middleware/error-handler');
const { FRONTEND_URL } = require('./config/env');

const app = express();

// ── Security ────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: function (origin, callback) {
    callback(null, true);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ── Rate Limiting ───────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: { error: 'Too many requests, please try again later.' },
});
app.use('/api/', limiter);

// ── Body Parsing ────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Logging ─────────────────────────────────────────
app.use(morgan('dev'));

// ── Ensure required directories exist ───────────────
const dirs = [
  path.join(__dirname, '../uploads'),
  path.join(__dirname, '../generated'),
  path.join(__dirname, '../knowledge-base'),
];
dirs.forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// ── Static files for generated documents ────────────
app.use('/generated', express.static(path.join(__dirname, '../generated')));

// ── API Routes ──────────────────────────────────────
app.use('/api', routes);

// ── Health Check ────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── Global Error Handler ────────────────────────────
app.use(errorHandler);

module.exports = app;
