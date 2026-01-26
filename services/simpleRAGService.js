/**
 * Simple RAG Service (MongoDB Text Search + Groq LLM)
 * Uses MongoDB's built-in text search instead of vector embeddings
 * Faster implementation without Cohere dependency
 */

const { MongoClient } = require('mongodb');
const groqLLMService = require('./groqLLMService');
const logger = require('../utils/logger');

class SimpleRAGService {
    constructor() {
        this.mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/';
        this.dbName = process.env.MONGODB_DB_NAME || 'edi_voice_rag';
        this.client = null;
        this.db = null;
        this.topK = 3;
    }

    /**
     * Initialize MongoDB connection
     */
    async initialize() {
        try {
            if (this.client) {
                logger.info('RAG service already initialized');
                return;
            }

            logger.info('Initializing Simple RAG service...');

            this.client = new MongoClient(this.mongoUri);
            await this.client.connect();
            this.db = this.client.db(this.dbName);

            logger.info('✅ Simple RAG service initialized');
        } catch (error) {
            logger.error(`RAG initialization error: ${error.message}`);
            throw error;
        }
    }

    /**
     * Search documents using MongoDB text search
     * @param {string} query - Search query
     * @param {number} limit - Number of results
     * @returns {Promise<Array>} - Search results
     */
    async searchDocuments(query, limit = 3) {
        try {
            if (!this.db) {
                await this.initialize();
            }

            const collection = this.db.collection('documents');

            // Use MongoDB text search
            const results = await collection
                .find(
                    { $text: { $search: query } },
                    { score: { $meta: 'textScore' } }
                )
                .sort({ score: { $meta: 'textScore' } })
                .limit(limit)
                .toArray();

            logger.info(`Found ${results.length} documents for query: "${query.substring(0, 50)}..."`);

            return results.map(doc => ({
                title: doc.title,
                content: doc.content,
                category: doc.category,
                score: doc.score
            }));
        } catch (error) {
            logger.error(`Search error: ${error.message}`);
            return [];
        }
    }

    /**
     * Query RAG system
     * @param {string} query - User query
     * @param {string} language - Optional language (will be detected)
     * @returns {Promise<Object>} - {answer, sources, language}
     */
    async query(query, language = null) {
        try {
            if (!this.db) {
                await this.initialize();
            }

            logger.info(`🔍 RAG Query: "${query.substring(0, 100)}..."`);

            // Step 1: Detect language
            let detectedLang = language;
            if (!detectedLang) {
                detectedLang = await groqLLMService.detectLanguage(query);
            }
            logger.info(`Language: ${detectedLang}`);

            // Step 2: Search MongoDB
            const searchResults = await this.searchDocuments(query, this.topK);

            if (searchResults.length === 0) {
                logger.warn('No documents found');
                return {
                    answer: "I don't have that information in my knowledge base.",
                    sources: [],
                    language: detectedLang
                };
            }

            // Step 3: Extract content for context
            const chunks = searchResults.map(r => r.content);
            const sources = searchResults.map(r => ({
                title: r.title,
                category: r.category,
                score: r.score
            }));

            logger.info(`Retrieved ${chunks.length} documents`);

            // Step 4: Generate response with Groq LLM
            logger.info('Generating RAG response...');
            const answer = await groqLLMService.generateRAGResponse(
                query,
                chunks,
                detectedLang
            );

            logger.info('✅ RAG query completed');

            return {
                answer,
                sources,
                language: detectedLang
            };
        } catch (error) {
            logger.error(`RAG query error: ${error.message}`);
            throw error;
        }
    }

    /**
     * Get statistics
     */
    async getStats() {
        try {
            if (!this.db) {
                await this.initialize();
            }

            const collection = this.db.collection('documents');
            const total = await collection.countDocuments();
            const categories = await collection.distinct('category');

            return {
                totalDocuments: total,
                categories: categories,
                searchMethod: 'MongoDB Text Search'
            };
        } catch (error) {
            logger.error(`Error getting stats: ${error.message}`);
            return null;
        }
    }

    /**
     * Close connection
     */
    async close() {
        if (this.client) {
            await this.client.close();
            this.client = null;
            this.db = null;
        }
    }
}

module.exports = new SimpleRAGService();
