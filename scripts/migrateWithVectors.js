/**
 * Complete Data Migration with Vector Embeddings
 * Migrates data from JSON → MongoDB → Embeddings → Vector Store
 */

require('dotenv').config();

const fs = require('fs').promises;
const { MongoClient } = require('mongodb');
const axios = require('axios');
const path = require('path');

// Configuration
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/';
const DB_NAME = process.env.MONGODB_DB_NAME || 'edi_voice_rag';
const JSON_PATH = process.env.DATASET_PATH || './data/vitPuneData.json';
const COHERE_API_KEY = process.env.COHERE_API_KEY;
const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || 'embed-english-v3.0';
const FAISS_INDEX_PATH = process.env.FAISS_INDEX_PATH || './data/rag.index';

// Simple tokenizer (approximate)
function chunkText(text, maxChars = 1000) {
    const chunks = [];
    const sentences = text.split(/[.!?]+/);
    let currentChunk = '';

    for (const sentence of sentences) {
        if ((currentChunk + sentence).length > maxChars) {
            if (currentChunk) chunks.push(currentChunk.trim());
            currentChunk = sentence;
        } else {
            currentChunk += '. ' + sentence;
        }
    }
    if (currentChunk) chunks.push(currentChunk.trim());
    return chunks.filter(c => c.length > 10);
}

/**
 * Generate embeddings using Cohere API
 */
async function generateEmbeddings(texts) {
    const batchSize = 96;
    const allEmbeddings = [];

    for (let i = 0; i < texts.length; i += batchSize) {
        const batch = texts.slice(i, i + batchSize);
        console.log(`  Generating embeddings for batch ${Math.floor(i / batchSize) + 1}...`);

        try {
            const response = await axios.post(
                'https://api.cohere.ai/v1/embed',
                {
                    texts: batch,
                    model: EMBEDDING_MODEL,
                    input_type: 'search_document',
                    truncate: 'END'
                },
                {
                    headers: {
                        'Authorization': `Bearer ${COHERE_API_KEY}`,
                        'Content-Type': 'application/json'
                    },
                    timeout: 30000
                }
            );
            allEmbeddings.push(...response.data.embeddings);

            // Rate limit protection
            await new Promise(r => setTimeout(r, 200));
        } catch (error) {
            console.error('Embedding error:', error.message);
            throw error;
        }
    }
    return allEmbeddings;
}

async function migrate() {
    const client = new MongoClient(MONGODB_URI);

    try {
        console.log('🚀 Starting Vector Migration...');

        // 1. Connect DB
        await client.connect();
        const db = client.db(DB_NAME);
        console.log('✅ Connected to MongoDB');

        // 2. Read JSON
        const jsonData = await fs.readFile(JSON_PATH, 'utf-8');
        const data = JSON.parse(jsonData);

        // 3. Parse and Chunk
        const chunks = [];

        // Helper to add chunks
        const addChunks = (text, meta) => {
            const textChunks = chunkText(text);
            textChunks.forEach((chunk, i) => {
                chunks.push({
                    chunk,
                    ...meta,
                    chunkIndex: i
                });
            });
        };

        // Process College Info
        if (data.college) {
            addChunks(
                `${data.college.name}. ${data.college.overview}. Location: ${data.college.location}`,
                { category: 'college_info', title: 'College Overview' }
            );
        }

        // Process Branches
        if (data.branches) {
            data.branches.forEach(b => {
                addChunks(
                    `${b.name} (${b.code}). ${b.description}. Intake: ${b.intake}. Subjects: ${b.subjects.join(', ')}`,
                    { category: 'branches', title: b.name }
                );
            });
        }

        // Process Admissions
        if (data.admissions) {
            addChunks(
                `Admission Process: ${data.admissions.admissionProcess}. Eligibility: ${data.admissions.eligibility}`,
                { category: 'admissions', title: 'Admissions' }
            );
        }

        // Process Placements
        if (data.placement) {
            addChunks(
                `Placements: Average Package ${data.placement.averagePackage}. Top Recruiters: ${data.placement.topRecruiters.join(', ')}`,
                { category: 'placement', title: 'Placements' }
            );
        }

        console.log(`✅ Generated ${chunks.length} chunks`);

        // 4. Generate Embeddings
        console.log('🧠 Generating embeddings...');
        const embeddings = await generateEmbeddings(chunks.map(c => c.chunk));
        console.log(`✅ Generated ${embeddings.length} embeddings`);

        // 5. Store in MongoDB
        console.log('💾 Storing in MongoDB...');
        await db.collection('embeddings').deleteMany({});

        const docsToInsert = chunks.map((chunk, i) => ({
            ...chunk,
            embedding: embeddings[i],
            createdAt: new Date()
        }));

        const result = await db.collection('embeddings').insertMany(docsToInsert);
        const ids = Object.values(result.insertedIds).map(id => id.toString());
        console.log('✅ Stored embeddings in MongoDB');

        // 6. Save Vector Index
        console.log('💾 Saving Vector Index...');
        const indexData = {
            dimension: 1024,
            vectors: embeddings,
            ids: ids
        };

        await fs.writeFile(FAISS_INDEX_PATH, JSON.stringify(indexData));
        console.log(`✅ Saved index to ${FAISS_INDEX_PATH}`);

        console.log('✨ Migration Complete!');
        process.exit(0);

    } catch (error) {
        console.error('❌ Migration failed:', error);
        process.exit(1);
    } finally {
        await client.close();
    }
}

migrate();
