/**
 * server.js
 *
 * Purpose: Entry point of backend for voice assistant pipeline
 *
 * Flow:
 * 1. User Voice Input → Groq Whisper (Speech-to-Text)
 * 2. Processed Text → Vector RAG (Search dataset & Generate response)
 * 3. Response → ElevenLabs (Text-to-Speech)
 *
 * Real-time via WebSocket support.
 *
 * This module exports the Express app and the HTTP server so the same code
 * can run locally (`node server.js`) and inside a long-lived Netlify Server
 * (`netlify/server/index.mjs`).
 */

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const voiceRoutes = require('./routes/voiceRoutes');
const { setupVoiceSocket } = require('./sockets/voiceSocket');
const logger = require('./utils/logger');
const errorHandler = require('./utils/errorHandler');
const ragService = require('./services/ragService');

const app = express();
const server = http.createServer(app);

// ---------------------------------------------------------------------------
// CORS
// ---------------------------------------------------------------------------
const corsOrigins = (process.env.CORS_ORIGIN || '*')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowAllOrigins = corsOrigins.includes('*');

const io = new Server(server, {
  cors: {
    // `true` reflects the request origin, which is safer than "*" when
    // credentials are enabled. Same-origin Netlify traffic does not need CORS.
    origin: allowAllOrigins ? true : corsOrigins,
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Middleware for parsing JSON and URL-encoded data
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// CORS middleware
app.use((req, res, next) => {
  const requestOrigin = req.headers.origin;
  let allowedOrigin;

  if (allowAllOrigins) {
    allowedOrigin = requestOrigin || '*';
  } else {
    allowedOrigin = corsOrigins.includes(requestOrigin)
      ? requestOrigin
      : corsOrigins[0];
  }

  res.header('Access-Control-Allow-Origin', allowedOrigin);
  res.header('Vary', 'Origin');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header(
    'Access-Control-Allow-Headers',
    'Origin, X-Requested-Origin, Content-Type, Accept, Authorization'
  );

  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }

  next();
});

// Routes
app.use('/api/voice', voiceRoutes);
app.use('/api/admin', require('./routes/admin')); // Admin panel routes

// WebSocket setup. Netlify Server forwards upgrade requests to this server.
setupVoiceSocket(io);

// Error handling middleware
app.use(errorHandler);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'EDI Voice Model API',
    version: '6.0.0',
    endpoints: {
      voice: {
        process: 'POST /api/voice/process',
        text: 'POST /api/voice/text',
        health: 'GET /api/voice/health'
      },
      admin: {
        login: 'POST /api/admin/auth/login',
        departments: 'GET/POST/PUT/DELETE /api/admin/departments',
        faculty: 'GET/POST/PUT/DELETE /api/admin/faculty',
        courses: 'GET/POST/PUT/DELETE /api/admin/courses',
        hostels: 'GET/POST/PUT/DELETE /api/admin/hostels',
        notices: 'GET/POST/PUT/DELETE /api/admin/notices',
        faqs: 'GET/POST/PUT/DELETE /api/admin/faqs',
        system: 'GET /api/admin/system/stats, POST /api/admin/system/reindex'
      },
      websocket: {
        audio: 'voice:audio',
        text: 'voice:text',
        stream: 'voice:stream:*'
      }
    }
  });
});

const PORT = process.env.PORT || 3000;

let initializationPromise = null;

/**
 * Initialize MongoDB, the vector store, and the RAG services.
 * The promise is cached so Netlify Server instances initialize only once.
 */
async function initializeServices() {
  if (!initializationPromise) {
    initializationPromise = (async () => {
      await ragService.initialize();
      logger.info('✅ All services initialized successfully');
    })().catch((error) => {
      // Allow a later request/instance to retry after a transient failure.
      initializationPromise = null;
      logger.error(`Failed to initialize services: ${error.message}`);
      throw error;
    });
  }

  return initializationPromise;
}

/**
 * Start the local HTTP server. Netlify imports this module and exports
 * `server` instead, so this function must not run in that environment.
 */
function startLocalServer() {
  initializeServices()
    .then(() => {
      // Handle port errors gracefully
      server.on('error', (error) => {
        if (error.code === 'EADDRINUSE') {
          logger.error(`❌ Port ${PORT} is already in use. Please:`);
          logger.error('   1. Kill the process using the port:');
          logger.error(`      Windows: netstat -ano | findstr :${PORT}`);
          logger.error('      Then: taskkill /PID <PID> /F');
          logger.error('   2. Or change PORT in .env file');
          process.exit(1);
        } else {
          logger.error(`Server error: ${error.message}`);
          process.exit(1);
        }
      });

      server.listen(PORT, () => {
        logger.info(`🚀 Server running on port ${PORT}`);
        logger.info('✅ Voice assistant pipeline ready!');
        logger.info('   📍 Endpoints:');
        logger.info('      - POST /api/voice/process (Voice → Text → Vector RAG → Voice)');
        logger.info('      - POST /api/voice/text (Text → Vector RAG → Voice)');
        logger.info('      - GET  /api/voice/health (Health check)');
        logger.info('   🔌 WebSocket Events:');
        logger.info('      - voice:audio (Send audio for processing)');
        logger.info('      - voice:text (Send text for processing)');
        logger.info('      - voice:stream:* (Real-time streaming)');
        logger.info('   🔧 Services:');
        logger.info('      - 🚀 Groq Whisper API (Fast STT)');
        logger.info('      - 🧠 Vector RAG (MongoDB + in-memory vectors + Groq LLM)');
        logger.info('      - 🔊 ElevenLabs (Emotional Indian Voices)');
      });
    })
    .catch((error) => {
      logger.error(`Failed to start server: ${error.message}`);
      process.exit(1);
    });
}

if (require.main === module) {
  startLocalServer();
}

module.exports = { app, server, io, initializeServices };
