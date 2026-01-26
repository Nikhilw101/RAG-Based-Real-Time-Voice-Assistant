const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../data/vitPuneData.json');
let content = fs.readFileSync(filePath, 'utf8');

// Remove block comments
content = content.replace(/\/\*[\s\S]*?\*\//g, '');

fs.writeFileSync(filePath, content);
console.log('Removed comments from JSON file.');
