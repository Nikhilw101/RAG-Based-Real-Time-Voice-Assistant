/**
 * Document Controller
 * Handles document upload, processing, and management
 */

const documentExtractionService = require('../../services/documentExtractionService');
const embeddingService = require('../../services/embeddingService');
const mongodbService = require('../../services/mongodbService');
const faissService = require('../../services/faissService');
const logger = require('../../utils/logger');

class DocumentController {
    /**
     * Upload and process document
     * POST /api/admin/documents/upload
     */
    async uploadDocument(req, res) {
        try {
            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    error: 'No file uploaded'
                });
            }

            const { originalname, mimetype, buffer, size } = req.file;

            logger.info(`📄 Processing document: ${originalname} (${(size / 1024).toFixed(2)} KB)`);

            // 1. Extract and chunk text
            const processed = await documentExtractionService.processDocument(
                buffer,
                mimetype,
                originalname
            );

            // 2. Generate embeddings for all chunks
            logger.info(`🧠 Generating embeddings for ${processed.chunks.length} chunks...`);
            const embeddings = await embeddingService.generateEmbeddings(
                processed.chunks,
                'search_document'
            );

            // 3. Store document metadata in MongoDB
            const documentData = {
                filename: originalname,
                mimetype,
                size,
                textLength: processed.text.length,
                chunkCount: processed.chunks.length,
                uploadedAt: new Date(),
                status: 'processed'
            };

            const document = await mongodbService.createDocument(documentData);
            const docId = document._id;

            // 4. Store embeddings in MongoDB
            const embeddingRecords = processed.chunks.map((chunk, index) => ({
                doc_id: docId,
                chunk_index: index,
                chunk: chunk,
                embedding: embeddings[index],
                category: 'uploaded_document',
                title: originalname,
                lang: 'en' // Default, can be enhanced with language detection
            }));

            await mongodbService.bulkCreateEmbeddings(embeddingRecords);

            // 5. Add to FAISS index
            logger.info('📊 Adding embeddings to FAISS index...');
            const embeddingDocs = await mongodbService.getEmbeddingsByDocId(docId.toString());

            const embeddingVectors = embeddingDocs.map(emb => emb.embedding);
            const embeddingIds = embeddingDocs.map(emb => emb._id.toString());

            await faissService.addVectors(embeddingVectors, embeddingIds);

            logger.info(`✅ Document processed successfully: ${originalname}`);

            res.json({
                success: true,
                data: {
                    documentId: docId,
                    filename: originalname,
                    textLength: processed.text.length,
                    chunkCount: processed.chunks.length,
                    status: 'processed'
                }
            });

        } catch (error) {
            logger.error(`Document upload error: ${error.message}`);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to process document'
            });
        }
    }

    /**
     * Get all documents
     * GET /api/admin/documents
     */
    async getAllDocuments(req, res) {
        try {
            const documents = await mongodbService.getAllDocuments();

            res.json({
                success: true,
                data: documents
            });
        } catch (error) {
            logger.error(`Get documents error: ${error.message}`);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch documents'
            });
        }
    }

    /**
     * Delete document and its embeddings
     * DELETE /api/admin/documents/:id
     */
    async deleteDocument(req, res) {
        try {
            const { id } = req.params;

            // Delete from MongoDB (this also deletes associated embeddings)
            await mongodbService.deleteDocument(id);

            // Note: FAISS index will still contain old vectors until reindex is run
            // This is acceptable as MongoDB is the source of truth

            logger.info(`✅ Document deleted: ${id}`);

            res.json({
                success: true,
                message: 'Document deleted successfully'
            });
        } catch (error) {
            logger.error(`Delete document error: ${error.message}`);
            res.status(500).json({
                success: false,
                error: 'Failed to delete document'
            });
        }
    }

    /**
     * Reindex all documents
     * POST /api/admin/documents/reindex
     */
    async reindexDocuments(req, res) {
        try {
            logger.info('🔄 Starting document reindexing...');

            // Get all embeddings
            const allEmbeddings = await mongodbService.getAllEmbeddings();

            // Rebuild the in-memory vector store from MongoDB. Do not call
            // initialize() here: with VECTOR_STORE_SOURCE=mongodb it would
            // reload the same vectors and then duplicate them below.
            faissService.vectors = [];
            faissService.ids = [];
            faissService.isInitialized = true;

            // Add all embeddings back in batch
            const embeddingVectors = allEmbeddings.map(emb => emb.embedding);
            const embeddingIds = allEmbeddings.map(emb => emb._id.toString());

            await faissService.addVectors(embeddingVectors, embeddingIds);

            logger.info(`✅ Reindexing complete: ${allEmbeddings.length} vectors`);

            res.json({
                success: true,
                message: `Reindexed ${allEmbeddings.length} vectors successfully`
            });
        } catch (error) {
            logger.error(`Reindex error: ${error.message}`);
            res.status(500).json({
                success: false,
                error: 'Failed to reindex documents'
            });
        }
    }
}

module.exports = new DocumentController();
