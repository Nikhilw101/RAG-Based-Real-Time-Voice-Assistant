/**
 * Document Chunking Utility
 * Splits documents into chunks of 200-400 tokens with overlap
 */

const logger = require('./logger');

class ChunkingUtility {
    constructor() {
        // tiktoken is loaded lazily: its WASM binary is not always available in
        // bundled serverless environments, and a missing tokenizer must not stop
        // the API from starting.
        this.encoding = null;
        this.encodingUnavailable = false;
        this.chunkSize = parseInt(process.env.CHUNK_SIZE) || 300;
        this.chunkOverlap = parseInt(process.env.CHUNK_OVERLAP) || 50;
    }

    /**
     * Load the tokenizer on first use.
     * @returns {Object|null}
     */
    _getEncoding() {
        if (this.encoding || this.encodingUnavailable) {
            return this.encoding;
        }

        try {
            // eslint-disable-next-line global-require
            const { encoding_for_model } = require('tiktoken');
            this.encoding = encoding_for_model('gpt-3.5-turbo');
        } catch (error) {
            this.encodingUnavailable = true;
            logger.warn(
                `tiktoken is unavailable, falling back to approximate token counts: ${error.message}`
            );
        }

        return this.encoding;
    }

    /**
     * Count tokens in text
     * @param {string} text
     * @returns {number}
     */
    countTokens(text) {
        const encoding = this._getEncoding();
        if (!encoding) {
            // Fallback: rough estimate (1 token ≈ 4 characters)
            return Math.ceil(text.length / 4);
        }

        try {
            const tokens = encoding.encode(text);
            return tokens.length;
        } catch (error) {
            logger.error(`Token counting error: ${error.message}`);
            // Fallback: rough estimate (1 token ≈ 4 characters)
            return Math.ceil(text.length / 4);
        }
    }

    /**
     * Split text into sentences
     * @param {string} text
     * @returns {Array<string>}
     */
    splitIntoSentences(text) {
        // Split by sentence endings, keeping the delimiter
        return text
            .split(/(?<=[.!?])\s+/)
            .filter(sentence => sentence.trim().length > 0);
    }

    /**
     * Chunk text into token-based chunks with overlap
     * @param {string} text - Text to chunk
     * @param {Object} options - Chunking options
     * @returns {Array<Object>} - Array of chunks with metadata
     */
    chunkText(text, options = {}) {
        try {
            const chunkSize = options.chunkSize || this.chunkSize;
            const chunkOverlap = options.chunkOverlap || this.chunkOverlap;

            if (!text || typeof text !== 'string' || text.trim().length === 0) {
                return [];
            }

            const sentences = this.splitIntoSentences(text);
            const chunks = [];
            let currentChunk = [];
            let currentTokenCount = 0;

            for (const sentence of sentences) {
                const sentenceTokens = this.countTokens(sentence);

                // If adding this sentence exceeds chunk size, save current chunk
                if (currentTokenCount + sentenceTokens > chunkSize && currentChunk.length > 0) {
                    const chunkText = currentChunk.join(' ');
                    chunks.push({
                        text: chunkText,
                        tokens: this.countTokens(chunkText),
                        sentences: currentChunk.length
                    });

                    // Create overlap by keeping last few sentences
                    const overlapSentences = [];
                    let overlapTokens = 0;

                    for (let i = currentChunk.length - 1; i >= 0; i--) {
                        const s = currentChunk[i];
                        const tokens = this.countTokens(s);

                        if (overlapTokens + tokens <= chunkOverlap) {
                            overlapSentences.unshift(s);
                            overlapTokens += tokens;
                        } else {
                            break;
                        }
                    }

                    currentChunk = overlapSentences;
                    currentTokenCount = overlapTokens;
                }

                currentChunk.push(sentence);
                currentTokenCount += sentenceTokens;
            }

            // Add remaining chunk
            if (currentChunk.length > 0) {
                const chunkText = currentChunk.join(' ');
                chunks.push({
                    text: chunkText,
                    tokens: this.countTokens(chunkText),
                    sentences: currentChunk.length
                });
            }

            logger.info(`Chunked text into ${chunks.length} chunks`, {
                totalTokens: this.countTokens(text),
                avgChunkSize: chunks.reduce((sum, c) => sum + c.tokens, 0) / chunks.length
            });

            return chunks;
        } catch (error) {
            logger.error(`Chunking error: ${error.message}`);
            throw error;
        }
    }

    /**
     * Chunk document with metadata
     * @param {Object} document - Document object
     * @returns {Array<Object>} - Array of chunks with metadata
     */
    chunkDocument(document) {
        try {
            const { title, content, lang, category } = document;

            // Combine title and content for better context
            const fullText = title ? `${title}\n\n${content}` : content;

            const chunks = this.chunkText(fullText);

            return chunks.map((chunk, index) => ({
                chunk: chunk.text,
                chunk_index: index,
                tokens: chunk.tokens,
                lang: lang || 'en',
                category: category || 'general',
                metadata: {
                    title: title,
                    sentences: chunk.sentences,
                    totalChunks: chunks.length
                }
            }));
        } catch (error) {
            logger.error(`Document chunking error: ${error.message}`);
            throw error;
        }
    }

    /**
     * Free encoding resources
     */
    free() {
        if (this.encoding) {
            this.encoding.free();
            this.encoding = null;
        }
    }
}

module.exports = new ChunkingUtility();
