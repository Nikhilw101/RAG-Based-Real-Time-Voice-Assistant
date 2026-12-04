/**
 * Index the curated, source-backed VIT Pune knowledge set into MongoDB.
 *
 * The assistant's RAG index is built from the `embeddings` collection, so each
 * entry in data/vitPuneKnowledge.json becomes one embedded chunk with category
 * "web_knowledge". The vector index is then rebuilt from MongoDB so the new
 * chunks are immediately searchable.
 *
 * Run with: node scripts/indexVITKnowledge.js
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongodbConnection = require('../utils/mongodbConnection');
const mongodbService = require('../services/mongodbService');
const embeddingService = require('../services/embeddingService');
const faissService = require('../services/faissService');

const CATEGORY = 'web_knowledge';
const KNOWLEDGE_FILE = path.join(__dirname, '..', 'data', 'vitPuneKnowledge.json');

async function indexKnowledge() {
  const entries = JSON.parse(fs.readFileSync(KNOWLEDGE_FILE, 'utf8'));
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new Error('Knowledge file is empty or not an array');
  }

  console.log(`📚 Loaded ${entries.length} knowledge entries\n`);

  await mongodbConnection.connect();
  await mongodbService.connect();
  await faissService.initialize();

  // Rebuild from scratch below; discard vectors loaded at startup.
  faissService.vectors = [];
  faissService.ids = [];

  const db = mongodbConnection.getDb();
  const cleared = await db.collection('embeddings').deleteMany({ category: CATEGORY });
  console.log(`🧹 Cleared ${cleared.deletedCount} old "${CATEGORY}" embeddings\n`);

  let indexed = 0;
  for (const entry of entries) {
    if (!entry.title || !entry.content) {
      console.warn(`⚠️ Skipping malformed entry: ${entry.id || '(no id)'}`);
      continue;
    }

    // Title + content gives the retriever a strong signal for both the topic
    // name and the details.
    const text = `${entry.title}. ${entry.content}`;
    const embedding = await embeddingService.generateEmbedding(text, 'search_document');

    await mongodbService.createEmbedding({
      doc_id: entry.id || entry.title,
      chunk_index: 0,
      chunk: text,
      embedding,
      category: CATEGORY,
      title: entry.title,
      lang: 'en',
      source: entry.source || null,
      topic: entry.category || null,
    });

    indexed++;
    console.log(`✅ ${indexed}/${entries.length}  ${entry.title}`);
  }

  // Rebuild the whole index from MongoDB so uploaded documents and admin data
  // remain searchable alongside the new knowledge.
  console.log('\n💾 Rebuilding vector index from MongoDB...');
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

  console.log(`\n✅ Indexed ${indexed} VIT knowledge entries`);
  console.log(`📈 Total vectors in index: ${faissService.vectors.length}`);
  process.exit(0);
}

indexKnowledge().catch((error) => {
  console.error(`❌ Indexing failed: ${error.message}`);
  console.error(error.stack);
  process.exit(1);
});
