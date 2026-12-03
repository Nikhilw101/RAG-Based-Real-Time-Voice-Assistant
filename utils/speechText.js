/**
 * Convert a Markdown-ish assistant answer into clean text for text-to-speech.
 *
 * The LLM often returns bold markers, tables, emojis, and acronyms. Reading
 * those aloud sounds broken, so this strips formatting and expands the
 * acronyms used around the campus.
 */

const PRONUNCIATIONS = [
  [/\bVIT\b/gi, 'V I T'],
  [/\bAIDS\b/gi, 'A I D S'],
  [/\bENTC\b/gi, 'E N T C'],
  [/\bTPC\b/gi, 'T P C'],
  [/\bCGPA\b/gi, 'C G P A'],
  [/\bLPA\b/gi, 'lakhs per annum'],
  [/\bFAQs\b/gi, 'F A Qs'],
  [/\bFAQ\b/gi, 'F A Q'],
  [/\bPhD\b/gi, 'P H D'],
  [/\bB\.?Tech\b/gi, 'B Tech'],
  [/\bM\.?Tech\b/gi, 'M Tech'],
  [/\bAI\b/g, 'A I'],
  [/\bML\b/g, 'M L'],
  [/\bIT\b/g, 'I T'],
  [/\bCS\b/g, 'C S'],
  [/\bHR\b/g, 'H R']
];

function sanitizeForSpeech(input) {
  if (!input) return '';

  let text = String(input);

  // Code blocks and inline code
  text = text.replace(/```[\s\S]*?```/g, ' ');
  text = text.replace(/`([^`]+)`/g, '$1');

  // Images and links: keep the readable label
  text = text.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1');
  text = text.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');

  // Bare URLs
  text = text.replace(/https?:\/\/\S+/g, ' ');

  // Headings and blockquotes
  text = text.replace(/^\s{0,3}#{1,6}\s+/gm, '');
  text = text.replace(/^\s*>\s?/gm, '');

  // Bold, italics, strikethrough
  text = text.replace(/(\*\*|__)(.*?)\1/g, '$2');
  text = text.replace(/(\*|_)(.*?)\1/g, '$2');
  text = text.replace(/~~(.*?)~~/g, '$1');

  // Tables: drop separator rows, turn data rows into comma-separated text.
  // Work line by line so rows stay on separate lines.
  text = text
    .split('\n')
    .map((line) => {
      if (/^\s*\|?[\s:|-]+\|[\s:|-]*\|?\s*$/.test(line)) return '';
      const row = line.match(/^\s*\|(.+)\|\s*$/);
      if (!row) return line;
      return row[1]
        .split('|')
        .map((cell) => cell.trim())
        .filter(Boolean)
        .join(', ');
    })
    .join('\n');

  // Horizontal rules
  text = text.replace(/^\s*([-*_])\1{2,}\s*$/gm, '');

  // List markers
  text = text.replace(/^\s*[-*+]\s+/gm, '');
  text = text.replace(/^\s*\d+\.\s+/gm, '');

  // Emojis and pictographs
  text = text.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, ' ');

  // Symbols that are read awkwardly
  text = text.replace(/\s*&\s*/g, ' and ');
  text = text.replace(/\s*%\s*/g, ' percent ');
  text = text.replace(/\s*₹\s*/g, ' rupees ');
  text = text.replace(/\s*→\s*/g, ' to ');
  text = text.replace(/[•·]/g, ', ');

  // Email addresses
  text = text.replace(
    /([A-Za-z0-9._%+-]+)@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/g,
    (_match, user, domain) =>
      `${user.replace(/\./g, ' dot ')} at ${domain.replace(/\./g, ' dot ')}`
  );

  // Acronyms and degree names
  for (const [pattern, replacement] of PRONUNCIATIONS) {
    text = text.replace(pattern, replacement);
  }

  // Tidy whitespace but keep paragraph breaks
  text = text.replace(/[ \t]+/g, ' ');
  text = text.replace(/\s+([.,!?;:])/g, '$1');
  text = text.replace(/\s*\n\s*/g, '\n');
  text = text.replace(/\n{3,}/g, '\n\n');

  return text.trim();
}

module.exports = { sanitizeForSpeech };
