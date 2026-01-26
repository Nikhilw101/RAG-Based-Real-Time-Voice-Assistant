/**
 * Embedding Service
 * Generates embeddings using Cohere API (via HTTP)
 */

const axios = require('axios');
const logger = require('../utils/logger');

class EmbeddingService {
    constructor() {
        this.apiKey = process.env.COHERE_API_KEY;
        if (!this.apiKey) {
            throw new Error('COHERE_API_KEY is not set in environment variables');
        }

        this.model = process.env.EMBEDDING_MODEL || 'embed-english-v3.0';
        this.dimension = parseInt(process.env.EMBEDDING_DIMENSION) || 1024;
        this.baseURL = 'https://api.cohere.ai/v1';

        this.axiosInstance = axios.create({
            baseURL: this.baseURL,
            timeout: 30000,
            headers: {
                'Authorization': `Bearer ${this.apiKey}`,
                'Content-Type': 'application/json'
            }
        });
    }

    /**
     * Generate embedding for a single text
     * @param {string} text - Text to embed
     * @param {string} inputType - 'search_document' or 'search_query'
     * @returns {Promise<Array<number>>} - Embedding vector
     */
    async generateEmbedding(text, inputType = 'search_document') {
        try {
            if (!text || text.trim().length === 0) {
                throw new Error('Text cannot be empty');
            }

            logger.info(`Generating embedding for text (${text.length} chars)...`);

            const response = await this.axiosInstance.post('/embed', {
                texts: [text],
                model: this.model,
                input_type: inputType,
                truncate: 'END'
            });

            if (!response.data || !response.data.embeddings || response.data.embeddings.length === 0) {
                throw new Error('No embeddings returned from Cohere API');
            }

            const embedding = response.data.embeddings[0];

            logger.info(`✅ Embedding generated (dimension: ${embedding.length})`);

            return embedding;
        } catch (error) {
            logger.error(`Embedding generation error: ${error.message}`);
            if (error.response) {
                logger.error(`API response: ${JSON.stringify(error.response.data)}`);
            }
            throw new Error(`Failed to generate embedding: ${error.message}`);
        }
    }

    /**
     * Generate embeddings for multiple texts (batch)
     * @param {Array<string>} texts - Array of texts to embed
     * @param {string} inputType - 'search_document' or 'search_query'
     * @returns {Promise<Array<Array<number>>>} - Array of embedding vectors
     */
    async generateEmbeddings(texts, inputType = 'search_document') {
        try {
            if (!texts || texts.length === 0) {
                throw new Error('Texts array cannot be empty');
            }

            // Filter out empty texts
            const validTexts = texts.filter(t => t && t.trim().length > 0);

            if (validTexts.length === 0) {
                throw new Error('No valid texts to embed');
            }

            logger.info(`Generating embeddings for ${validTexts.length} texts...`);

            // Cohere free tier allows up to 96 texts per request
            const batchSize = 96;
            const allEmbeddings = [];

            for (let i = 0; i < validTexts.length; i += batchSize) {
                const batch = validTexts.slice(i, i + batchSize);
                const batchNum = Math.floor(i / batchSize) + 1;
                const totalBatches = Math.ceil(validTexts.length / batchSize);

                logger.info(`Processing batch ${batchNum}/${totalBatches}`);

                let retries = 3;
                let success = false;

                while (retries > 0 && !success) {
                    try {
                        const response = await this.axiosInstance.post('/embed', {
                            texts: batch,
                            model: this.model,
                            input_type: inputType,
                            truncate: 'END'
                        });

                        if (!response.data || !response.data.embeddings || response.data.embeddings.length === 0) {
                            throw new Error('No embeddings returned from Cohere API');
                        }

                        allEmbeddings.push(...response.data.embeddings);
                        success = true;

                        // Small delay to avoid rate limiting
                        if (i + batchSize < validTexts.length) {
                            await new Promise(resolve => setTimeout(resolve, 200)); // Increased delay
                        }

                    } catch (error) {
                        retries--;
                        logger.warn(`⚠️ Batch ${batchNum} failed. Retries left: ${retries}. Error: ${error.message}`);

                        if (retries === 0) {
                            logger.error(`❌ Batch ${batchNum} failed permanently.`);
                            throw error;
                        }

                        // Exponential backoff
                        const delay = (4 - retries) * 2000;
                        logger.info(`⏳ Waiting ${delay}ms before retry...`);
                        await new Promise(resolve => setTimeout(resolve, delay));
                    }
                }
            }

            logger.info(`✅ Generated ${allEmbeddings.length} embeddings`);

            return allEmbeddings;
        } catch (error) {
            logger.error(`Batch embedding generation error: ${error.message}`);
            if (error.response) {
                logger.error(`API response: ${JSON.stringify(error.response.data)}`);
            }
            throw new Error(`Failed to generate embeddings: ${error.message}`);
        }
    }

    /**
     * Generate query embedding (optimized for search)
     * @param {string} query - Search query
     * @returns {Promise<Array<number>>} - Embedding vector
     */
    async generateQueryEmbedding(query) {
        return this.generateEmbedding(query, 'search_query');
    }

    /**
     * Get embedding dimension
     * @returns {number}
     */
    getDimension() {
        return this.dimension;
    }

    /**
     * Get model name
     * @returns {string}
     */
    getModel() {
        return this.model;
    }
}

module.exports = new EmbeddingService();
