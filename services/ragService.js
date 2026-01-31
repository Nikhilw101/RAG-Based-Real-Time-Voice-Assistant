/**
 * RAG Service
 * Orchestrates the complete RAG pipeline:
 * 1. Generate query embedding (Cohere)
 * 2. Vector search (FAISS/VectorStore)
 * 3. Retrieve content (MongoDB)
 * 4. Generate response (Groq LLM)
 */

const embeddingService = require('./embeddingService');
const faissService = require('./faissService');
const mongodbService = require('./mongodbService');
const groqLLMService = require('./groqLLMService');
const logger = require('../utils/logger');

class RagService {
    constructor() {
        this.isInitialized = false;
    }

    /**
     * Initialize all RAG components
     */
    async initialize() {
        if (this.isInitialized) return;

        try {
            logger.info('Initializing RAG Service...');

            await mongodbService.connect();
            await faissService.initialize();

            this.isInitialized = true;
            logger.info('✅ RAG Service initialized');
        } catch (error) {
            logger.error(`RAG initialization failed: ${error.message}`);
            throw error;
        }
    }

    /**
     * Search for relevant documents
     * @param {string} query - User query
     * @param {number} limit - Number of results
     */
    async search(query, limit = 3) {
        try {
            if (!this.isInitialized) await this.initialize();

            // 1. Generate query embedding
            const queryEmbedding = await embeddingService.generateQueryEmbedding(query);

            // 2. Vector search
            const searchResults = await faissService.search(queryEmbedding, limit);

            if (searchResults.length === 0) return [];

            // 3. Retrieve full content from MongoDB
            const chunkIds = searchResults.map(r => r.id);
            const chunks = await mongodbService.getEmbeddingsByIds(chunkIds);

            // Merge scores with content
            return chunks.map(chunk => {
                const result = searchResults.find(r => r.id === chunk._id.toString());
                return {
                    ...chunk,
                    score: result ? result.score : 0
                };
            }).sort((a, b) => b.score - a.score);

        } catch (error) {
            logger.error(`RAG search error: ${error.message}`);
            throw error;
        }
    }

    /**
     * Generate RAG response with document prioritization
     * @param {string} query - User query
     * @param {string} language - Language code (en/hi/mr)
     */
    async generateResponse(query, language = 'en') {
        try {
            if (!this.isInitialized) await this.initialize();

            logger.info(`Processing RAG query: "${query}" (${language})`);

            // 0. Translate to English if needed (for better retrieval)
            let searchQuery = query;
            if (language !== 'en') {
                searchQuery = await groqLLMService.translateToEnglish(query, language);
                logger.info(`Using translated query for search: "${searchQuery}"`);
            }

            // 1. Search relevant chunks (increased limit to get more results)
            let allChunks = await this.search(searchQuery, 10);

            // 2. Prioritize uploaded documents
            const uploadedDocs = allChunks.filter(c => c.category === 'uploaded_document');
            const otherDocs = allChunks.filter(c => c.category !== 'uploaded_document');

            // Use uploaded documents first if available and have good scores
            let relevantChunks = [];
            let sources = [];
            let context = [];

            if (uploadedDocs.length > 0 && uploadedDocs[0].score >= 0.10) {
                // Prioritize uploaded documents
                relevantChunks = uploadedDocs.slice(0, 3);
                logger.info(`✅ Using ${relevantChunks.length} uploaded document chunks (scores: ${relevantChunks.map(c => c.score.toFixed(3)).join(', ')})`);
            } else if (otherDocs.length > 0) {
                // Fall back to other data
                relevantChunks = otherDocs.slice(0, 3);
                logger.info(`ℹ️ Using ${relevantChunks.length} existing data chunks (scores: ${relevantChunks.map(c => c.score.toFixed(3)).join(', ')})`);
            }

            // 3. Check if we need web search fallback
            const isLowConfidence = relevantChunks.length === 0 || relevantChunks[0].score < 0.10;

            if (isLowConfidence) {
                logger.info('⚠️ Low confidence in local data. Attempting Web Search fallback...');

                const webSearchService = require('./webSearchService');
                const webResults = await webSearchService.search(query);

                if (webResults.length > 0) {
                    logger.info(`✅ Found ${webResults.length} web results`);

                    // Add web results to context
                    webResults.forEach(r => {
                        context.push(`[WEB SOURCE: ${r.title}] ${r.content}`);
                        sources.push({
                            title: r.title,
                            category: 'web_search',
                            score: 1.0,
                            url: r.url
                        });
                    });
                }
            }

            // Add local chunks to context
            relevantChunks.forEach(c => {
                context.push(c.chunk);
                sources.push({
                    title: c.title,
                    category: c.category,
                    score: c.score
                });
            });

            if (context.length === 0) {
                return {
                    answer: "I couldn't find any relevant information in my knowledge base or on the web.",
                    sources: []
                };
            }

            // 4. Generate LLM response
            const answer = await groqLLMService.generateRAGResponse(query, context, language);

            return {
                answer,
                sources
            };

        } catch (error) {
            logger.error(`RAG response generation error: ${error.message}`);
            throw error;
        }
    }
}

module.exports = new RagService();
