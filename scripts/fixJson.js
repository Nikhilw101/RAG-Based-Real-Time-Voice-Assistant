const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../data/vitPuneData.json');
let content = fs.readFileSync(filePath, 'utf8').trim();

// Remove trailing comma if present
if (content.endsWith(',')) {
    content = content.slice(0, -1);
}

// Wrap in braces
const newContent = `{\n${content}\n}`;

fs.writeFileSync(filePath, newContent);
console.log('Fixed JSON file.');
