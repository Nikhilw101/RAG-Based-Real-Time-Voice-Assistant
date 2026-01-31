/**
 * Hot Reload Service
 * Automatically reloads RAG data when admin makes changes
 */

const logger = require('../utils/logger');
const embeddingService = require('./embeddingService');
const faissService = require('./faissService');
const mongodbService = require('./mongodbService');
const chunkingUtility = require('../utils/chunkingUtility');

class HotReloadService {
    constructor() {
        this.isReloading = false;
        this.pendingUpdates = [];
    }

    /**
     * Trigger hot reload for a specific document
     * @param {Object} document - Updated document
     */
    async reloadDocument(document) {
        try {
            logger.info(`🔄 Hot reload triggered for: ${document.title}`);

            // Add to pending queue
            this.pendingUpdates.push(document);

            // Process if not already reloading
            if (!this.isReloading) {
                await this.processUpdates();
            }

            return { success: true };
        } catch (error) {
            logger.error(`Hot reload error: ${error.message}`);
            throw error;
        }
    }

    /**
     * Process pending updates
     */
    async processUpdates() {
        if (this.pendingUpdates.length === 0) return;

        this.isReloading = true;
        logger.info(`🔄 Processing ${this.pendingUpdates.length} hot reload updates...`);

        try {
            const documents = [...this.pendingUpdates];
            this.pendingUpdates = [];

            for (const doc of documents) {
                await this.reindexSingleDocument(doc);
            }

            logger.info('✅ Hot reload completed');
        } catch (error) {
            logger.error(`Hot reload processing error: ${error.message}`);
        } finally {
            this.isReloading = false;

            // Process any new updates that came in
            if (this.pendingUpdates.length > 0) {
                setTimeout(() => this.processUpdates(), 1000);
            }
        }
    }

    /**
     * Reindex a single document
     */
    async reindexSingleDocument(document) {
        try {
            // Validate document first
            if (!document || !document.title || !document.content) {
                logger.warn(`⚠️ Skipping malformed document (ID: ${document._id}) - Missing title or content`);
                return { skipped: true };
            }

            logger.info(`  Reindexing: ${document.title}`);

            // 1. Delete old embeddings for this document
            await mongodbService.deleteEmbeddingsByDocId(document._id.toString());

            // 2. Generate new chunks
            const chunks = chunkingUtility.chunkDocument(document);

            if (chunks.length === 0) {
                logger.warn(`⚠️ Skipping document ${document.title} - No chunks generated (empty content?)`);
                return { skipped: true };
            }

            // 3. Generate embeddings
            const chunkTexts = chunks.map(c => c.chunk);
            const embeddings = await embeddingService.generateEmbeddings(chunkTexts);

            // 4. Create embedding documents
            const embeddingDocs = chunks.map((chunk, index) => ({
                doc_id: document._id,
                ...chunk,
                embedding: embeddings[index],
                updatedAt: new Date() // Mark as fresh
            }));

            // 5. Insert new embeddings
            const inserted = await mongodbService.bulkCreateEmbeddings(embeddingDocs);

            // 6. Update FAISS index
            const embeddingIds = Object.values(inserted).map(id => id.toString());
            await faissService.addVectors(embeddings, embeddingIds);

            // 7. Save FAISS index
            await faissService.saveIndex();

            logger.info(`  ✅ Reindexed: ${document.title} (${embeddings.length} embeddings)`);
            return { success: true };
        } catch (error) {
            logger.error(`  ❌ Reindex failed for ${document?.title || 'Unknown Document'}: ${error.message}`);
            // Don't throw here for batch operations, just log error so others can proceed
            // But if specific reindex fails, maybe rethrow? 
            // Logic in fullReindex catches it anyway. Let's throw to indicate failure for this doc.
            throw error;
        }
    }

    /**
     * Full reindex (for bulk operations)
     */
    async fullReindex() {
        try {
            logger.info('🔄 Starting full reindex (Latest -> Oldest)...');

            // Fetch with sorting: createdAt -1 (Newest first)
            const documents = await mongodbService.getAllDocuments({}, { sort: { createdAt: -1 } });

            logger.info(`Found ${documents.length} documents to reindex.`);

            let successCount = 0;
            let skippedCount = 0;
            let errorCount = 0;

            for (const doc of documents) {
                try {
                    const result = await this.reindexSingleDocument(doc);
                    if (result && result.skipped) {
                        skippedCount++;
                    } else {
                        successCount++;
                    }
                } catch (err) {
                    errorCount++;
                    // Continue to next document even if one fails
                }
            }

            logger.info(`✅ Full reindex completed. Success: ${successCount}, Skipped: ${skippedCount}, Errors: ${errorCount}`);
            return { success: true, count: documents.length, stats: { success: successCount, skipped: skippedCount, errors: errorCount } };
        } catch (error) {
            logger.error(`Full reindex error: ${error.message}`);
            throw error;
        }
    }
}

module.exports = new HotReloadService();
