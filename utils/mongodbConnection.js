/**
 * MongoDB Connection Utility
 * Handles MongoDB connection and provides database instance
 */

const { MongoClient } = require('mongodb');
const logger = require('./logger');

class MongoDBConnection {
  constructor() {
    this.client = null;
    this.db = null;
    this.uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/';
    this.dbName = process.env.MONGODB_DB_NAME || 'edi_voice_rag';
  }

  /**
   * Connect to MongoDB
   * @returns {Promise<void>}
   */
  async connect() {
    try {
      if (this.client && this.client.topology && this.client.topology.isConnected()) {
        logger.info('MongoDB already connected');
        return;
      }

      logger.info(`Connecting to MongoDB at ${this.uri}...`);
      
      this.client = new MongoClient(this.uri, {
        maxPoolSize: 10,
        minPoolSize: 2,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      });

      await this.client.connect();
      this.db = this.client.db(this.dbName);

      // Test connection
      await this.db.command({ ping: 1 });
      
      logger.info(`✅ MongoDB connected successfully to database: ${this.dbName}`);
    } catch (error) {
      logger.error(`MongoDB connection error: ${error.message}`);
      throw new Error(`Failed to connect to MongoDB: ${error.message}`);
    }
  }

  /**
   * Get database instance
   * @returns {Db}
   */
  getDb() {
    if (!this.db) {
      throw new Error('MongoDB not connected. Call connect() first.');
    }
    return this.db;
  }

  /**
   * Get collection
   * @param {string} collectionName
   * @returns {Collection}
   */
  getCollection(collectionName) {
    return this.getDb().collection(collectionName);
  }

  /**
   * Close MongoDB connection
   * @returns {Promise<void>}
   */
  async close() {
    try {
      if (this.client) {
        await this.client.close();
        logger.info('MongoDB connection closed');
      }
    } catch (error) {
      logger.error(`Error closing MongoDB connection: ${error.message}`);
    }
  }

  /**
   * Check if connected
   * @returns {boolean}
   */
  isConnected() {
    return this.client && this.client.topology && this.client.topology.isConnected();
  }
}

// Export singleton instance
module.exports = new MongoDBConnection();
