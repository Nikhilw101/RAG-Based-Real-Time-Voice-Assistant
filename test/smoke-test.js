/**
 * Smoke test: verifies the backend modules load and the HTTP app is created
 * without connecting to MongoDB or calling any external API.
 *
 * Run with: npm test
 */

// Dummy credentials so service constructors do not throw during the import.
process.env.COHERE_API_KEY = process.env.COHERE_API_KEY || 'test-key';
process.env.GROQ_API_KEY = process.env.GROQ_API_KEY || 'test-key';
process.env.ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY || 'test-key';
process.env.ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
process.env.ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'test-password';
process.env.ADMIN_TOKEN_SECRET = process.env.ADMIN_TOKEN_SECRET || 'test-secret';

const assert = require('node:assert');

const { app, server, io, initializeServices } = require('../server.js');

assert.ok(app, 'Express app should be exported');
assert.ok(server, 'HTTP server should be exported');
assert.ok(io, 'Socket.IO server should be exported');
assert.strictEqual(typeof initializeServices, 'function', 'initializeServices should be exported');

console.log('✅ Smoke test passed: backend modules load and exports are present.');
