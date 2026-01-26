/**
 * FAISS Service (Vector Store)
 * Handles vector storage and similarity search
 * Uses pure JS implementation for robustness on Windows
 */

const fs = require('fs').promises;
const path = require('path');
const logger = require('../utils/logger');

class FaissService {
    constructor() {
        this.dimension = parseInt(process.env.EMBEDDING_DIMENSION) || 1024;
        this.indexPath = process.env.FAISS_INDEX_PATH || './data/rag.index';
        this.vectors = []; // Float32Array
        this.ids = []; // String IDs
        this.isInitialized = false;
    }

    /**
     * Initialize the vector store
     */
    async initialize() {
        if (this.isInitialized) return;

        try {
            logger.info('Initializing Vector Store...');

            // Try to load existing index
            try {
                await this.loadIndex();
                logger.info(`✅ Vector Store initialized with ${this.vectors.length} vectors`);
            } catch (error) {
                logger.warn('No existing index found, starting with empty store');
            }

            this.isInitialized = true;
        } catch (error) {
            logger.error(`Vector Store initialization failed: ${error.message}`);
            throw error;
        }
    }

    /**
     * Add vectors to the store
     * @param {Array<Array<number>>} embeddings - Array of embedding vectors
     * @param {Array<string>} ids - Array of corresponding IDs
     */
    async addVectors(embeddings, ids) {
        if (embeddings.length !== ids.length) {
            throw new Error('Embeddings and IDs arrays must have same length');
        }

        logger.info(`Adding ${embeddings.length} vectors to store...`);

        for (let i = 0; i < embeddings.length; i++) {
            const vector = new Float32Array(embeddings[i]);
            if (vector.length !== this.dimension) {
                throw new Error(`Vector dimension mismatch. Expected ${this.dimension}, got ${vector.length}`);
            }
            this.vectors.push(vector);
            this.ids.push(ids[i]);
        }

        logger.info(`✅ Added ${embeddings.length} vectors. Total: ${this.vectors.length}`);
    }

    /**
     * Calculate Cosine Similarity between two vectors
     */
    calculateSimilarity(vecA, vecB) {
        let dotProduct = 0.0;
        let normA = 0.0;
        let normB = 0.0;

        for (let i = 0; i < vecA.length; i++) {
            dotProduct += vecA[i] * vecB[i];
            normA += vecA[i] * vecA[i];
            normB += vecB[i] * vecB[i];
        }

        if (normA === 0 || normB === 0) return 0;
        return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
    }

    /**
     * Search for similar vectors
     * @param {Array<number>} queryVector - Query embedding
     * @param {number} k - Number of results to return
     * @returns {Promise<Array<{id: string, score: number}>>}
     */
    async search(queryVector, k = 3) {
        if (!this.isInitialized) await this.initialize();
        if (this.vectors.length === 0) return [];

        const query = new Float32Array(queryVector);
        const scores = [];

        // Calculate similarity for all vectors
        for (let i = 0; i < this.vectors.length; i++) {
            const score = this.calculateSimilarity(query, this.vectors[i]);
            scores.push({ id: this.ids[i], score });
        }

        // Sort by score (descending) and take top k
        return scores
            .sort((a, b) => b.score - a.score)
            .slice(0, k);
    }

    /**
     * Save index to disk
     */
    async saveIndex() {
        try {
            const data = {
                dimension: this.dimension,
                vectors: this.vectors.map(v => Array.from(v)), // Convert Float32Array to regular array
                ids: this.ids
            };

            await fs.writeFile(this.indexPath, JSON.stringify(data));
            logger.info(`✅ Vector index saved to ${this.indexPath}`);
        } catch (error) {
            logger.error(`Failed to save index: ${error.message}`);
            throw error;
        }
    }

    /**
     * Load index from disk
     */
    async loadIndex() {
        try {
            const data = await fs.readFile(this.indexPath, 'utf-8');
            const parsed = JSON.parse(data);

            if (parsed.dimension !== this.dimension) {
                throw new Error(`Index dimension mismatch. Expected ${this.dimension}, got ${parsed.dimension}`);
            }

            this.vectors = parsed.vectors.map(v => new Float32Array(v));
            this.ids = parsed.ids;
        } catch (error) {
            if (error.code !== 'ENOENT') {
                throw error;
            }
            throw new Error('Index file not found');
        }
    }

    /**
     * Get total number of vectors
     */
    count() {
        return this.vectors.length;
    }

    /**
     * Get statistics about the index
     */
    getStats() {
        return {
            totalVectors: this.vectors.length,
            dimension: this.dimension,
            isInitialized: this.isInitialized
        };
    }
}

module.exports = new FaissService();
