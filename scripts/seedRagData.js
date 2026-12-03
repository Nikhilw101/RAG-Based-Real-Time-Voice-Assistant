/**
 * Seed MongoDB (local or Atlas) and build the RAG embeddings in one command.
 *
 * Usage:
 *   npm run seed
 *
 * Requires MONGODB_URI, COHERE_API_KEY, GROQ_API_KEY and ELEVENLABS_API_KEY
 * in the environment (or in `.env`). The script runs the existing seeding and
 * indexing scripts in order, each in its own process.
 */

require('dotenv').config();

const path = require('path');
const { spawnSync } = require('child_process');

const scripts = ['populateVITPuneData.js', 'indexAdminDataToRAG.js'];

if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is not set. Add it to .env or export it first.');
    process.exit(1);
}

for (const script of scripts) {
    const scriptPath = path.join(__dirname, script);
    console.log(`\n▶️  Running ${script}...`);

    const result = spawnSync(process.execPath, [scriptPath], {
        stdio: 'inherit',
        env: process.env
    });

    if (result.error) {
        console.error(`❌ Could not run ${script}: ${result.error.message}`);
        process.exit(1);
    }

    if (result.status !== 0) {
        console.error(`❌ ${script} failed with exit code ${result.status}`);
        process.exit(result.status || 1);
    }
}

console.log('\n✅ Database seeded and embeddings built successfully.');
console.log('   Deploy the site, or start it locally with `npm start`.');
