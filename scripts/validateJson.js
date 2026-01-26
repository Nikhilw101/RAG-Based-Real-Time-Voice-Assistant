const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../data/vitPuneData.json');
const content = fs.readFileSync(filePath, 'utf8');

try {
    JSON.parse(content);
    console.log('✅ JSON is valid.');
} catch (e) {
    console.error('❌ JSON Error:', e.message);
    // Try to find line number
    if (e.message.match(/position (\d+)/)) {
        const pos = parseInt(e.message.match(/position (\d+)/)[1]);
        const lines = content.substring(0, pos).split('\n');
        const lineNum = lines.length;
        const colNum = lines[lines.length - 1].length + 1;
        console.error(`Error at Line ${lineNum}, Column ${colNum}`);

        // Show context
        const allLines = content.split('\n');
        console.error('Context:');
        console.error(allLines[lineNum - 2]); // Prev line
        console.error(allLines[lineNum - 1]); // Error line
        console.error(allLines[lineNum]);     // Next line
    }
}
