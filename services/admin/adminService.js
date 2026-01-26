/**
 * Admin Service
 * Core admin operations with hot reload integration
 */

const logger = require('../../utils/logger');
const mongodbService = require('../mongodbService');
const hotReloadService = require('../hotReloadService');

class AdminService {
    /**
     * Create a new document with auto-reindexing
     */
    async createDocument(documentData) {
        try {
            // Add timestamps
            const doc = {
                ...documentData,
                createdAt: new Date(),
                updatedAt: new Date(),
                version: 1
            };

            // Create in MongoDB
            const created = await mongodbService.createDocument(doc);

            // Trigger hot reload
            await hotReloadService.reloadDocument(created);

            logger.info(`✅ Created and indexed: ${created.title}`);
            return created;
        } catch (error) {
            logger.error(`Create document error: ${error.message}`);
            throw error;
        }
    }

    /**
     * Update a document with auto-reindexing
     */
    async updateDocument(docId, updates) {
        try {
            // Get existing document
            const existing = await mongodbService.getDocumentById(docId);

            if (!existing) {
                throw new Error('Document not found');
            }

            // Prepare update fields (don't include _id)
            const updateFields = {
                ...updates,
                updatedAt: new Date(),
                version: (existing.version || 1) + 1
            };

            // Update in MongoDB
            await mongodbService.updateDocument(docId, updateFields);

            // Fetch the updated document
            const updated = await mongodbService.getDocumentById(docId);

            if (!updated) {
                throw new Error('Failed to fetch updated document');
            }

            // Trigger hot reload
            await hotReloadService.reloadDocument(updated);

            logger.info(`✅ Updated and reindexed: ${updated.title}`);
            return updated;
        } catch (error) {
            logger.error(`Update document error: ${error.message}`);
            throw error;
        }
    }

    /**
     * Delete a document and its embeddings
     */
    async deleteDocument(docId) {
        try {
            // Delete embeddings first
            await mongodbService.deleteEmbeddingsByDocId(docId);

            // Delete document
            await mongodbService.deleteDocument(docId);

            logger.info(`✅ Deleted document and embeddings: ${docId}`);
            return { success: true };
        } catch (error) {
            logger.error(`Delete document error: ${error.message}`);
            throw error;
        }
    }

    /**
     * Get all documents by category
     */
    async getDocumentsByCategory(category) {
        try {
            const documents = await mongodbService.getAllDocuments();
            return documents
                .filter(doc => doc.category === category)
                .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)); // Latest first
        } catch (error) {
            logger.error(`Get documents error: ${error.message}`);
            throw error;
        }
    }

    /**
     * Bulk update with single reindex
     */
    async bulkUpdate(updates) {
        try {
            logger.info(`🔄 Bulk updating ${updates.length} documents...`);

            const results = [];
            for (const update of updates) {
                const result = await this.updateDocument(update.id, update.data);
                results.push(result);
            }

            logger.info(`✅ Bulk update completed: ${results.length} documents`);
            return results;
        } catch (error) {
            logger.error(`Bulk update error: ${error.message}`);
            throw error;
        }
    }
}

module.exports = new AdminService();
