/**
 * Clean up corrupted documents from MongoDB
 */

require('dotenv').config();
const mongodbConnection = require('../utils/mongodbConnection');

async function cleanDocuments() {
    try {
        await mongodbConnection.connect();
        const db = mongodbConnection.getDb();

        // Delete all documents and embeddings to start fresh
        const docsResult = await db.collection('documents').deleteMany({});
        const embsResult = await db.collection('embeddings').deleteMany({});

        console.log(`✅ Deleted ${docsResult.deletedCount} documents`);
        console.log(`✅ Deleted ${embsResult.deletedCount} embeddings`);

        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

cleanDocuments();
