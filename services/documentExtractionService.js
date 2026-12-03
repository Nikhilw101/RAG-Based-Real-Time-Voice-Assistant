/**
 * Document Extraction Service
 * Handles PDF and Word document text extraction
 */

const mammoth = require('mammoth');
const logger = require('../utils/logger');

class DocumentExtractionService {
    /**
     * Extract text from PDF buffer
     * @param {Buffer} buffer - PDF file buffer
     * @returns {Promise<string>} - Extracted text
     */
    async extractFromPDF(buffer) {
        try {
            logger.info('Extracting text from PDF...');
            // Loaded lazily so pdf-parse's debug entry point never runs while
            // the server is starting in a bundled environment.
            // eslint-disable-next-line global-require
            const pdf = require('pdf-parse');
            const data = await pdf(buffer);
            const text = data.text.trim();

            logger.info(`✅ PDF extraction complete: ${text.length} characters, ${data.numpages} pages`);

            if (!text || text.length === 0) {
                throw new Error('PDF appears to be empty or contains no extractable text');
            }

            return text;
        } catch (error) {
            logger.error(`PDF extraction error: ${error.message}`);
            throw new Error(`Failed to extract text from PDF: ${error.message}`);
        }
    }

    /**
     * Extract text from Word document buffer
     * @param {Buffer} buffer - Word file buffer
     * @returns {Promise<string>} - Extracted text
     */
    async extractFromWord(buffer) {
        try {
            logger.info('Extracting text from Word document...');
            const result = await mammoth.extractRawText({ buffer });
            const text = result.value.trim();

            logger.info(`✅ Word extraction complete: ${text.length} characters`);

            if (!text || text.length === 0) {
                throw new Error('Word document appears to be empty or contains no extractable text');
            }

            if (result.messages.length > 0) {
                logger.warn('Word extraction warnings:', result.messages);
            }

            return text;
        } catch (error) {
            logger.error(`Word extraction error: ${error.message}`);
            throw new Error(`Failed to extract text from Word document: ${error.message}`);
        }
    }

    /**
     * Extract text from document based on file type
     * @param {Buffer} buffer - File buffer
     * @param {string} mimetype - File MIME type
     * @param {string} filename - Original filename
     * @returns {Promise<string>} - Extracted text
     */
    async extractText(buffer, mimetype, filename) {
        try {
            logger.info(`Extracting text from: ${filename} (${mimetype})`);

            // Determine file type
            const isPDF = mimetype === 'application/pdf' || filename.toLowerCase().endsWith('.pdf');
            const isWord = mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
                mimetype === 'application/msword' ||
                filename.toLowerCase().endsWith('.docx') ||
                filename.toLowerCase().endsWith('.doc');

            if (isPDF) {
                return await this.extractFromPDF(buffer);
            } else if (isWord) {
                return await this.extractFromWord(buffer);
            } else {
                throw new Error(`Unsupported file type: ${mimetype}. Only PDF and Word documents are supported.`);
            }
        } catch (error) {
            logger.error(`Document extraction error: ${error.message}`);
            throw error;
        }
    }

    /**
     * Chunk text into smaller pieces for vectorization
     * @param {string} text - Full document text
     * @param {number} chunkSize - Maximum characters per chunk
     * @param {number} overlap - Overlap between chunks
     * @returns {Array<string>} - Array of text chunks
     */
    chunkText(text, chunkSize = 500, overlap = 50) {
        const chunks = [];
        let start = 0;

        while (start < text.length) {
            const end = Math.min(start + chunkSize, text.length);
            const chunk = text.substring(start, end).trim();

            if (chunk.length > 0) {
                chunks.push(chunk);
            }

            start += chunkSize - overlap;
        }

        logger.info(`✅ Text chunked into ${chunks.length} pieces`);
        return chunks;
    }

    /**
     * Process document: extract text and chunk it
     * @param {Buffer} buffer - File buffer
     * @param {string} mimetype - File MIME type
     * @param {string} filename - Original filename
     * @returns {Promise<Object>} - { text, chunks }
     */
    async processDocument(buffer, mimetype, filename) {
        try {
            // Extract text
            const text = await this.extractText(buffer, mimetype, filename);

            // Chunk text
            const chunkSize = parseInt(process.env.CHUNK_SIZE) || 500;
            const chunkOverlap = parseInt(process.env.CHUNK_OVERLAP) || 50;
            const chunks = this.chunkText(text, chunkSize, chunkOverlap);

            return {
                text,
                chunks,
                metadata: {
                    filename,
                    mimetype,
                    textLength: text.length,
                    chunkCount: chunks.length,
                    chunkSize,
                    chunkOverlap
                }
            };
        } catch (error) {
            logger.error(`Document processing error: ${error.message}`);
            throw error;
        }
    }
}

module.exports = new DocumentExtractionService();
