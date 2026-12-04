/**
 * Regression tests for TTS failure handling.
 *
 * A failed ElevenLabs call must not destroy the answer. The pipeline should
 * still return the text and surface a readable reason. This is what caused the
 * "ElevenLabs TTS failed: Request failed with status code 401" error page.
 *
 * Run with: npm test
 */

// Dummy credentials so service constructors do not throw during the import.
process.env.COHERE_API_KEY = process.env.COHERE_API_KEY || 'test-key';
process.env.GROQ_API_KEY = process.env.GROQ_API_KEY || 'test-key';
process.env.ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY || 'test-key';

const assert = require('node:assert');
const elevenlabsService = require('../services/elevenlabsService');
const voicePipelineService = require('../services/voicePipelineService');

const cases = [];

function test(name, fn) {
  cases.push({ name, fn });
}

async function run() {
  const original = elevenlabsService.textToSpeech;
  const originalWarn = console.warn;
  const originalLoggerWarn = require('../utils/logger').warn;

  // Keep the test output clean; the pipeline logs a warning by design.
  console.warn = () => {};
  require('../utils/logger').warn = () => {};

  try {
    test('returns the answer when TTS throws', async () => {
      elevenlabsService.textToSpeech = async () => {
        throw new Error('ElevenLabs rejected the API key (401)');
      };

      const speech = await voicePipelineService._synthesize('The answer text.', 'en');

      assert.strictEqual(speech.audio, null, 'audio should be null');
      assert.strictEqual(speech.audioFormat, null, 'audioFormat should be null');
      assert.match(speech.ttsError, /401/, 'ttsError should explain the failure');
    });

    test('returns audio when TTS succeeds', async () => {
      const buffer = Buffer.from('fake-mp3');
      elevenlabsService.textToSpeech = async () => buffer;

      const speech = await voicePipelineService._synthesize('The answer text.', 'en');

      assert.strictEqual(speech.audio, buffer, 'audio buffer should pass through');
      assert.strictEqual(speech.audioFormat, 'audio/mpeg');
      assert.strictEqual(speech.ttsError, null);
    });

    for (const { name, fn } of cases) {
      await fn();
      console.log(`✅ ${name}`);
    }
    console.log(`\n✅ All ${cases.length} TTS fallback tests passed.`);
  } finally {
    elevenlabsService.textToSpeech = original;
    console.warn = originalWarn;
    require('../utils/logger').warn = originalLoggerWarn;
  }
}

run().catch((error) => {
  console.error(`❌ TTS fallback test failed: ${error.message}`);
  process.exitCode = 1;
});
