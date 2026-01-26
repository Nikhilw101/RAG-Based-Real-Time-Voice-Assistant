/**
 * Quick Database Check
 * Verify what data is actually in MongoDB
 */

require('dotenv').config();

// Group by category
const categories = {};
documents.forEach(doc => {
    if (!categories[doc.category]) {
        categories[doc.category] = [];
    }
    categories[doc.category].push(doc.title);
});

console.log('📊 Documents by Category:\n');
Object.keys(categories).sort().forEach(cat => {
    console.log(`  ${cat} (${categories[cat].length} docs):`);
    categories[cat].slice(0, 3).forEach(title => {
        console.log(`    - ${title}`);
    });
    if (categories[cat].length > 3) {
        console.log(`    ... and ${categories[cat].length - 3} more`);
    }
    console.log('');
});

// Sample a few documents
checkDatabase();
