/**
 * Regression tests for the text-to-speech sanitizer.
 *
 * The assistant answers are Markdown, but the voice must not read symbols
 * aloud. These tests pin the behaviour that caused the "reading asterisks and
 * tables" bug.
 *
 * Run with: npm test
 */

const assert = require('node:assert');
const { sanitizeForSpeech } = require('../utils/speechText');

const cases = [];

function test(name, fn) {
  cases.push({ name, fn });
}

test('strips bold, headings, and bullet markers', () => {
  const out = sanitizeForSpeech('### Placement\n- **Training and Placement Cell** helps.');
  assert.ok(!out.includes('#'), 'heading marker should be removed');
  assert.ok(!out.includes('*'), 'bold marker should be removed');
  assert.ok(!out.includes('- '), 'bullet marker should be removed');
  assert.ok(out.includes('Placement'));
  assert.ok(out.includes('Training and Placement Cell helps.'));
});

test('turns table rows into readable lines', () => {
  const out = sanitizeForSpeech('| Step | Action |\n|---|---|\n| Resume | One page |');
  assert.ok(!out.includes('|'), 'pipes should be removed');
  assert.ok(!out.includes('---'), 'separator row should be removed');
  assert.ok(out.includes('Step, Action'));
  assert.ok(out.includes('Resume, One page'));
});

test('removes emojis and horizontal rules', () => {
  const out = sanitizeForSpeech('Great news 🎉\n\n---\n\nMore details');
  assert.ok(!/[\u{1F300}-\u{1FAFF}]/u.test(out), 'emoji should be removed');
  assert.ok(!out.includes('---'), 'horizontal rule should be removed');
});

test('expands acronyms for clear pronunciation', () => {
  const out = sanitizeForSpeech('VIT Pune uses the TPC and reports CGPA and LPA.');
  assert.ok(out.includes('V I T Pune'), 'VIT should be spelled out');
  assert.ok(out.includes('T P C'), 'TPC should be spelled out');
  assert.ok(out.includes('C G P A'), 'CGPA should be spelled out');
  assert.ok(out.includes('lakhs per annum'), 'LPA should be expanded');
});

test('reads currency and percentages as words', () => {
  const out = sanitizeForSpeech('Average package is ₹7.6 LPA, with 85% placement.');
  assert.ok(out.includes('rupees 7.6'), 'rupee symbol should be expanded');
  assert.ok(out.includes('85 percent'), 'percent sign should be expanded');
});

test('reads email addresses without symbols', () => {
  const out = sanitizeForSpeech('Contact placement@vitpune.edu.in for help.');
  assert.ok(!out.includes('@'), 'at sign should be removed');
  assert.ok(out.includes('placement at vitpune dot edu dot in'));
});

test('leaves plain sentences intact', () => {
  const text = 'The hostel has Wi-Fi and a mess.';
  assert.strictEqual(sanitizeForSpeech(text), text);
});

let failed = 0;
for (const { name, fn } of cases) {
  try {
    fn();
    console.log(`✅ ${name}`);
  } catch (error) {
    failed += 1;
    console.error(`❌ ${name}`);
    console.error(`   ${error.message}`);
  }
}

if (failed > 0) {
  console.error(`\n${failed} of ${cases.length} speech tests failed.`);
  process.exit(1);
}

console.log(`\n✅ All ${cases.length} speech tests passed.`);
