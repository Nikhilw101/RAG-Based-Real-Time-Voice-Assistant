/**
 * MongoDB Connection Utility
 *
 * Handles MongoDB connection and provides the database instance.
 *
 * The client is cached on `globalThis` so warm Netlify Server instances and
 * serverless-style environments reuse one connection pool instead of opening
 * a new one for every invocation.
 */

const { MongoClient } = require('mongodb');
const logger = require('./logger');

const GLOBAL_CLIENT_PROMISE = '__ediVoiceMongoClientPromise';

class MongoDBConnection {
  constructor() {
    this.client = null;
    this.db = null;
    this.uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/';
    this.dbName = process.env.MONGODB_DB_NAME || 'edi_voice_rag';
  }

  /**
   * Hide credentials before logging a MongoDB URI.
   */
  _safeUri() {
    return this.uri.replace(/\/\/([^:/@]+):([^@]+)@/, '//$1:***@');
  }

  /**
   * Connect to MongoDB.
   * @returns {Promise<void>}
   */
  async connect() {
    // Reuse an already-working connection.
    if (this.db && this.client) {
      try {
        await this.db.command({ ping: 1 });
        return;
      } catch (error) {
        logger.warn(`MongoDB ping failed, reconnecting: ${error.message}`);
        this.db = null;
        this.client = null;
      }
    }

    try {
      logger.info(`Connecting to MongoDB at ${this._safeUri()}...`);

      if (!globalThis[GLOBAL_CLIENT_PROMISE]) {
        const client = new MongoClient(this.uri, {
          maxPoolSize: 10,
          // Keep the pool small/idle-friendly for Netlify Server and Atlas
          // free-tier connection limits.
          minPoolSize: 0,
          maxIdleTimeMS: 30000,
          serverSelectionTimeoutMS: 10000,
          socketTimeoutMS: 45000,
          retryWrites: true,
          appName: 'edi-voice-assistant'
        });

        globalThis[GLOBAL_CLIENT_PROMISE] = client.connect();
      }

      this.client = await globalThis[GLOBAL_CLIENT_PROMISE];
      this.db = this.client.db(this.dbName);

      // Test connection
      await this.db.command({ ping: 1 });

      logger.info(`✅ MongoDB connected successfully to database: ${this.dbName}`);
    } catch (error) {
      // Do not cache a rejected connection promise.
      globalThis[GLOBAL_CLIENT_PROMISE] = null;
      this.client = null;
      this.db = null;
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
    } finally {
      this.client = null;
      this.db = null;
      globalThis[GLOBAL_CLIENT_PROMISE] = null;
    }
  }

  /**
   * Check if connected
   * @returns {boolean}
   */
  isConnected() {
    return Boolean(this.db);
  }
}

// Export singleton instance
module.exports = new MongoDBConnection();
