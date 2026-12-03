/**
 * MongoDB Service
 * Handles CRUD operations for documents and embeddings collections
 */

const mongodbConnection = require('../utils/mongodbConnection');
const logger = require('../utils/logger');
const { ObjectId } = require('mongodb');

class MongoDBService {
    constructor() {
        this.documentsCollection = 'documents';
        this.embeddingsCollection = 'embeddings';
    }

    /**
     * Connect to MongoDB and initialize collections
     */
    async connect() {
        await mongodbConnection.connect();
        await this.initializeCollections();
    }

    /**
     * Initialize MongoDB collections with indexes
     */
    async initializeCollections() {
        try {
            const db = mongodbConnection.getDb();

            // Create indexes for documents collection
            await db.collection(this.documentsCollection).createIndexes([
                { key: { lang: 1 } },
                { key: { category: 1 } },
                { key: { createdAt: -1 } },
                { key: { title: 'text', content: 'text' } } // Text search index
            ]);

            // Create indexes for embeddings collection
            await db.collection(this.embeddingsCollection).createIndexes([
                { key: { doc_id: 1 } },
                { key: { lang: 1 } },
                { key: { chunk_index: 1 } }
            ]);

            logger.info('✅ MongoDB collections and indexes initialized');
        } catch (error) {
            logger.error(`Failed to initialize collections: ${error.message}`);
            throw error;
        }
    }

    // ============================================================================
    // DOCUMENTS COLLECTION METHODS
    // ============================================================================

    /**
     * Create a new document
     * @param {Object} document - Document data
     * @returns {Promise<Object>}
     */
    async createDocument(document) {
        try {
            const db = mongodbConnection.getDb();
            const collection = db.collection(this.documentsCollection);

            const doc = {
                ...document,
                createdAt: new Date(),
                updatedAt: new Date()
            };

            const result = await collection.insertOne(doc);
            logger.info(`Document created with ID: ${result.insertedId}`);

            return { _id: result.insertedId, ...doc };
        } catch (error) {
            logger.error(`Failed to create document: ${error.message}`);
            throw error;
        }
    }

    /**
     * Get document by ID
     * @param {string} id - Document ID
     * @returns {Promise<Object|null>}
     */
    async getDocumentById(id) {
        try {
            const db = mongodbConnection.getDb();
            const collection = db.collection(this.documentsCollection);

            return await collection.findOne({ _id: new ObjectId(id) });
        } catch (error) {
            logger.error(`Failed to get document: ${error.message}`);
            throw error;
        }
    }

    /**
     * Get all documents
     * @param {Object} filter - Optional filter
     * @param {Object} options - Optional query options (sort, limit, etc.)
     * @returns {Promise<Array>}
     */
    async getAllDocuments(filter = {}, options = {}) {
        try {
            const db = mongodbConnection.getDb();
            const collection = db.collection(this.documentsCollection);

            let cursor = collection.find(filter);

            if (options.sort) {
                cursor = cursor.sort(options.sort);
            }

            return await cursor.toArray();
        } catch (error) {
            logger.error(`Failed to get documents: ${error.message}`);
            throw error;
        }
    }

    /**
     * Update document
     * @param {string} id - Document ID
     * @param {Object} update - Update data
     * @returns {Promise<Object>}
     */
    async updateDocument(id, update) {
        try {
            const db = mongodbConnection.getDb();
            const collection = db.collection(this.documentsCollection);

            const result = await collection.findOneAndUpdate(
                { _id: new ObjectId(id) },
                {
                    $set: {
                        ...update,
                        updatedAt: new Date()
                    }
                },
                { returnDocument: 'after' }
            );

            return result.value;
        } catch (error) {
            logger.error(`Failed to update document: ${error.message}`);
            throw error;
        }
    }

    /**
     * Delete document
     * @param {string} id - Document ID
     * @returns {Promise<boolean>}
     */
    async deleteDocument(id) {
        try {
            const db = mongodbConnection.getDb();
            const collection = db.collection(this.documentsCollection);

            const result = await collection.deleteOne({ _id: new ObjectId(id) });

            // Also delete associated embeddings
            await this.deleteEmbeddingsByDocId(id);

            return result.deletedCount > 0;
        } catch (error) {
            logger.error(`Failed to delete document: ${error.message}`);
            throw error;
        }
    }

    // ============================================================================
    // EMBEDDINGS COLLECTION METHODS
    // ============================================================================

    /**
     * Create embedding
     * @param {Object} embedding - Embedding data
     * @returns {Promise<Object>}
     */
    async createEmbedding(embedding) {
        try {
            const db = mongodbConnection.getDb();
            const collection = db.collection(this.embeddingsCollection);

            const emb = {
                ...embedding,
                createdAt: new Date()
            };

            const result = await collection.insertOne(emb);
            return { _id: result.insertedId, ...emb };
        } catch (error) {
            logger.error(`Failed to create embedding: ${error.message}`);
            throw error;
        }
    }

    /**
     * Bulk insert embeddings
     * @param {Array} embeddings - Array of embedding objects
     * @returns {Promise<Array>}
     */
    async bulkCreateEmbeddings(embeddings) {
        try {
            const db = mongodbConnection.getDb();
            const collection = db.collection(this.embeddingsCollection);

            const embsWithTimestamp = embeddings.map(emb => ({
                ...emb,
                createdAt: new Date()
            }));

            const result = await collection.insertMany(embsWithTimestamp);
            logger.info(`Bulk inserted ${result.insertedCount} embeddings`);

            return result.insertedIds;
        } catch (error) {
            logger.error(`Failed to bulk create embeddings: ${error.message}`);
            throw error;
        }
    }

    /**
     * Get embeddings by document ID
     * @param {string} docId - Document ID
     * @returns {Promise<Array>}
     */
    async getEmbeddingsByDocId(docId) {
        try {
            const db = mongodbConnection.getDb();
            const collection = db.collection(this.embeddingsCollection);

            return await collection.find({
                doc_id: new ObjectId(docId)
            }).toArray();
        } catch (error) {
            logger.error(`Failed to get embeddings: ${error.message}`);
            throw error;
        }
    }

    /**
     * Get all embeddings
     * @returns {Promise<Array>}
     */
    async getAllEmbeddings() {
        try {
            const db = mongodbConnection.getDb();
            const collection = db.collection(this.embeddingsCollection);

            return await collection.find({}).toArray();
        } catch (error) {
            logger.error(`Failed to get all embeddings: ${error.message}`);
            throw error;
        }
    }

    /**
     * Get only the ID and vector for every embedding.
     * Used to warm the in-memory vector store from MongoDB without loading
     * all chunk text at startup.
     * @returns {Promise<Array<{_id: ObjectId, embedding: Array<number>}>>}
     */
    async getAllEmbeddingVectors() {
        try {
            const db = mongodbConnection.getDb();
            const collection = db.collection(this.embeddingsCollection);

            return await collection.find(
                {},
                { projection: { embedding: 1 } }
            ).toArray();
        } catch (error) {
            logger.error(`Failed to get embedding vectors: ${error.message}`);
            throw error;
        }
    }

    /**
     * Get embedding by ID
     * @param {string} id - Embedding ID
     * @returns {Promise<Object|null>}
     */
    async getEmbeddingById(id) {
        try {
            const db = mongodbConnection.getDb();
            const collection = db.collection(this.embeddingsCollection);

            return await collection.findOne({ _id: new ObjectId(id) });
        } catch (error) {
            logger.error(`Failed to get embedding: ${error.message}`);
            throw error;
        }
    }

    /**
     * Get multiple embeddings by IDs
     * @param {Array<string>} ids - Array of Embedding IDs
     * @returns {Promise<Array>}
     */
    async getEmbeddingsByIds(ids) {
        try {
            const db = mongodbConnection.getDb();
            const collection = db.collection(this.embeddingsCollection);

            const objectIds = ids.map(id => new ObjectId(id));

            return await collection.find({
                _id: { $in: objectIds }
            }).toArray();
        } catch (error) {
            logger.error(`Failed to get embeddings by IDs: ${error.message}`);
            throw error;
        }
    }

    /**
     * Delete embeddings by document ID
     * @param {string} docId - Document ID
     * @returns {Promise<number>}
     */
    async deleteEmbeddingsByDocId(docId) {
        try {
            const db = mongodbConnection.getDb();
            const collection = db.collection(this.embeddingsCollection);

            const result = await collection.deleteMany({
                doc_id: new ObjectId(docId)
            });

            logger.info(`Deleted ${result.deletedCount} embeddings for document ${docId}`);
            return result.deletedCount;
        } catch (error) {
            logger.error(`Failed to delete embeddings: ${error.message}`);
            throw error;
        }
    }

    /**
     * Delete all embeddings
     * @returns {Promise<number>}
     */
    async deleteAllEmbeddings() {
        try {
            const db = mongodbConnection.getDb();
            const collection = db.collection(this.embeddingsCollection);

            const result = await collection.deleteMany({});
            logger.info(`Deleted all ${result.deletedCount} embeddings`);

            return result.deletedCount;
        } catch (error) {
            logger.error(`Failed to delete all embeddings: ${error.message}`);
            throw error;
        }
    }

    /**
     * Get embedding statistics
     * @returns {Promise<Object>}
     */
    async getEmbeddingStats() {
        try {
            const db = mongodbConnection.getDb();
            const collection = db.collection(this.embeddingsCollection);

            const totalCount = await collection.countDocuments();

            const langStats = await collection.aggregate([
                {
                    $group: {
                        _id: '$lang',
                        count: { $sum: 1 }
                    }
                }
            ]).toArray();

            return {
                total: totalCount,
                byLanguage: langStats.reduce((acc, stat) => {
                    acc[stat._id] = stat.count;
                    return acc;
                }, {})
            };
        } catch (error) {
            logger.error(`Failed to get embedding stats: ${error.message}`);
            throw error;
        }
    }
}

module.exports = new MongoDBService();
