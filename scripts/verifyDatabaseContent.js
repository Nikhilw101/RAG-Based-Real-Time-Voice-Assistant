require('dotenv').config();
const mongodbService = require('../services/mongodbService');
const faissService = require('../services/faissService');
const ragService = require('../services/ragService');

async function verifyContent() {
    try {
        console.log('🕵️ Verifying Database Content...');

        // 1. Check MongoDB
        await mongodbService.connect();
        const stats = await mongodbService.getEmbeddingStats();
        console.log(`\n📊 MongoDB Stats:`);
        console.log(`   - Total Chunks: ${stats.total}`);
        console.log(`   - By Language: ${JSON.stringify(stats.byLanguage)}`);

        // 2. Check FAISS
        await faissService.initialize();
        const vectorCount = faissService.count();
        console.log(`\n🧠 FAISS Index Stats:`);
        console.log(`   - Total Vectors: ${vectorCount}`);
        console.log(`   - Dimension: ${faissService.dimension}`);

        process.exit(0);
    } catch (error) {
        console.error('❌ Verification failed:', error);
        process.exit(1);
    }
}

verifyContent();
