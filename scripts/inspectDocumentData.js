/**
 * Inspect document data in MongoDB to verify RAG storage format
 */

require('dotenv').config();
const mongodbConnection = require('../utils/mongodbConnection');

async function inspectData() {
    try {
        await mongodbConnection.connect();
        const db = mongodbConnection.getDb();

        console.log('\n=== DOCUMENTS COLLECTION ===');
        const documents = await db.collection('documents').find({}).limit(3).toArray();
        console.log(`Found ${documents.length} documents\n`);

        documents.forEach((doc, i) => {
            console.log(`Document ${i + 1}:`);
            console.log(`  ID: ${doc._id}`);
            console.log(`  Filename: ${doc.filename}`);
            console.log(`  Size: ${doc.size} bytes`);
            console.log(`  Text Length: ${doc.textLength} characters`);
            console.log(`  Chunk Count: ${doc.chunkCount}`);
            console.log(`  Status: ${doc.status}`);
            console.log(`  Uploaded: ${doc.uploadedAt}`);
            console.log('');
        });

        console.log('\n=== EMBEDDINGS COLLECTION ===');
        const embeddings = await db.collection('embeddings').find({}).limit(3).toArray();
        console.log(`Found ${embeddings.length} embeddings\n`);

        embeddings.forEach((emb, i) => {
            console.log(`Embedding ${i + 1}:`);
            console.log(`  ID: ${emb._id}`);
            console.log(`  Doc ID: ${emb.doc_id}`);
            console.log(`  Category: ${emb.category}`);
            console.log(`  Title: ${emb.title}`);
            console.log(`  Chunk Index: ${emb.chunk_index}`);
            console.log(`  Language: ${emb.lang}`);
            console.log(`  Chunk Text (first 100 chars): ${emb.chunk?.substring(0, 100)}...`);
            console.log(`  Embedding Vector Length: ${emb.embedding?.length || 0}`);
            console.log(`  Embedding Sample (first 5 values): [${emb.embedding?.slice(0, 5).join(', ')}]`);
            console.log('');
        });

        // Check if embeddings are properly linked to documents
        if (documents.length > 0 && embeddings.length > 0) {
            const docId = documents[0]._id;
            const relatedEmbeddings = await db.collection('embeddings')
                .find({ doc_id: docId })
                .toArray();

            console.log(`\n=== VERIFICATION ===`);
            console.log(`Document "${documents[0].filename}" has ${relatedEmbeddings.length} embeddings`);
            console.log(`Expected: ${documents[0].chunkCount}`);
            console.log(`Match: ${relatedEmbeddings.length === documents[0].chunkCount ? '✅ YES' : '❌ NO'}`);
        }

        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

inspectData();
