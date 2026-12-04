/**
 * Remove the original sample/demo RAG data that shipped with the project.
 *
 * The early seed contained placeholder faculty names, hostel blocks and fees
 * that do not match VIT Pune's real data. Keeping them in the vector index made
 * answers contradict the source-backed knowledge base, so this script deletes
 * those categories from the `embeddings` collection and rebuilds the index.
 *
 * It does NOT touch the source collections in MongoDB (departments, faculty,
 * etc.); it only removes their vectors from the RAG index.
 *
 * Run with: node scripts/purgeStaleRAGData.js
 */

require('dotenv').config();
const mongodbConnection = require('../utils/mongodbConnection');
const mongodbService = require('../services/mongodbService');
const faissService = require('../services/faissService');

const STALE_CATEGORIES = [
  'department',
  'faculty',
  'course',
  'hostel',
  'notice',
  'faq',
];

async function purge() {
  await mongodbConnection.connect();
  await mongodbService.connect();
  await faissService.initialize();

  const db = mongodbConnection.getDb();
  const result = await db
    .collection('embeddings')
    .deleteMany({ category: { $in: STALE_CATEGORIES } });

  console.log(
    `🧹 Removed ${result.deletedCount} stale embeddings (${STALE_CATEGORIES.join(', ')})`
  );

  // Rebuild the in-memory vector index from what remains in MongoDB.
  const allEmbeddings = await mongodbService.getAllEmbeddingVectors();
  faissService.vectors = [];
  faissService.ids = [];
  for (const row of allEmbeddings) {
    if (!Array.isArray(row.embedding) || row.embedding.length !== faissService.dimension) {
      continue;
    }
    faissService.vectors.push(new Float32Array(row.embedding));
    faissService.ids.push(row._id.toString());
  }
  faissService.isInitialized = true;
  await faissService.saveIndex();

  console.log(`📈 Remaining vectors: ${faissService.vectors.length}`);
  process.exit(0);
}

purge().catch((error) => {
  console.error(`❌ Purge failed: ${error.message}`);
  console.error(error.stack);
  process.exit(1);
});
