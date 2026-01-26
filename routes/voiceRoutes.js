/**
 * Voice Routes
 * Defines API endpoints for voice pipeline
 */

const express = require('express');
const multer = require('multer');
const voiceController = require('../controllers/voiceController');

const router = express.Router();

// Configure multer for audio file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept audio files
    const allowedMimes = [
      'audio/wav',
      'audio/mpeg',
      'audio/mp3',
      'audio/webm',
      'audio/ogg',
      'audio/m4a',
      'audio/x-m4a'
    ];

    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid audio file type. Supported: wav, mp3, webm, ogg, m4a'));
    }
  }
});

// POST /api/voice/process - Process audio through complete pipeline
router.post('/process', upload.single('audio'), voiceController.processVoice.bind(voiceController));

// POST /api/voice/text - Process text through pipeline (skip Whisper)
router.post('/text', voiceController.processText.bind(voiceController));

// GET /api/voice/health - Health check
router.get('/health', voiceController.health.bind(voiceController));

module.exports = router;

