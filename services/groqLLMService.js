/**
 * Groq LLM Service
 * Handles language detection and RAG response generation using Groq API
 */

const axios = require('axios');
const logger = require('../utils/logger');

class GroqLLMService {
    constructor() {
        this.apiKey = process.env.GROQ_API_KEY;
        if (!this.apiKey) {
            throw new Error('GROQ_API_KEY is not set in environment variables');
        }

        // Groq retires models periodically. openai/gpt-oss-120b is available on
        // current accounts; override with GROQ_LLM_MODEL if it changes again.
        this.model = process.env.GROQ_LLM_MODEL || 'openai/gpt-oss-120b';
        this.temperature = parseFloat(process.env.GROQ_TEMPERATURE) || 0.3;
        this.maxTokens = parseInt(process.env.GROQ_MAX_TOKENS) || 1500; // Increased for detailed responses
        this.baseURL = 'https://api.groq.com/openai/v1';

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
     * Detect language from text
     * @param {string} text - Text to analyze
     * @returns {Promise<string>} - ISO 639-1 language code (en, hi, mr, etc.)
     */
    async detectLanguage(text) {
        try {
            if (!text || text.trim().length === 0) {
                return 'en'; // Default to English
            }

            logger.info('Detecting language with Groq LLM...');

            const prompt = `Detect the language of the following text and return ONLY the ISO 639-1 language code (2 letters).

Examples:
- English text → en
- Hindi text → hi
- Marathi text → mr

Text: "${text}"

Output (just the 2-letter code):`;

            const response = await this.axiosInstance.post('/chat/completions', {
                model: this.model,
                messages: [
                    {
                        role: 'system',
                        content: 'You are a language detection expert. Return ONLY the 2-letter ISO 639-1 language code, nothing else.'
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.1, // Low temperature for deterministic output
                max_tokens: 10
            });

            const langCode = response.data.choices[0].message.content.trim().toLowerCase();

            // Validate language code (should be 2 letters)
            const validCode = /^[a-z]{2}$/.test(langCode) ? langCode : 'en';

            logger.info(`✅ Language detected: ${validCode}`);

            return validCode;
        } catch (error) {
            logger.error(`Language detection error: ${error.message}`);
            return 'en'; // Fallback to English
        }
    }

    /**
     * Translate text to English
     * @param {string} text - Text to translate
     * @param {string} sourceLanguage - Source language code (optional)
     * @returns {Promise<string>} - Translated English text
     */
    async translateToEnglish(text, sourceLanguage) {
        try {
            if (!text || text.trim().length === 0) return '';

            logger.info(`Translating to English (from ${sourceLanguage || 'auto'})...`);

            const prompt = `Translate the following ${sourceLanguage ? sourceLanguage + ' ' : ''}text to English. 
Return ONLY the English translation, nothing else.

Text: "${text}"

English Translation:`;

            const response = await this.axiosInstance.post('/chat/completions', {
                model: this.model,
                messages: [
                    {
                        role: 'system',
                        content: 'You are a professional translator. Translate text to English accurately. Return ONLY the translation.'
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.1,
                max_tokens: 1000
            });

            const translation = response.data.choices[0].message.content.trim();
            logger.info(`✅ Translated: "${text}" -> "${translation}"`);

            return translation;
        } catch (error) {
            logger.error(`Translation error: ${error.message}`);
            return text; // Fallback to original text
        }
    }

    /**
     * Generate RAG response
     * @param {string} userQuery - User's question
     * @param {Array<string>} retrievedChunks - Retrieved context chunks
     * @param {string} language - Response language (en, hi, mr)
     * @returns {Promise<string>} - Generated response
     */
    async generateRAGResponse(userQuery, retrievedChunks, language = 'en') {
        try {
            logger.info(`Generating RAG response in language: ${language}...`);

            // Build context from retrieved chunks
            const context = retrievedChunks.join('\n\n---\n\n');

            // Language-specific instructions
            const languageInstructions = {
                'en': 'Respond in English.',
                'hi': 'Respond in Hindi (Devanagari script).',
                'mr': 'Respond in Marathi (Devanagari script).'
            };

            const langInstruction = languageInstructions[language] || languageInstructions['en'];

            const systemPrompt = `You are a friendly, clear voice assistant for VIT Pune (Vishwakarma Institute of Technology).

Answer using ONLY the provided context. If the context truly has no relevant information, say so briefly.

Formatting rules (your answer is shown in a chat and read aloud):
1. Start with a direct one-sentence answer.
2. Then give the key details in short sections. Start each section with a Markdown heading like "### Placement Assistance", followed by "- " bullet points.
3. Keep one idea per bullet and one or two short sentences per bullet.
4. Never use tables, horizontal rules, emojis, code blocks, or HTML.
5. Do not use bold/italic markers, pipes, or backticks. Headings and "- " bullets are allowed.
6. If the user asks for "all" details, include every item from the context, but keep each line short.
7. Write plain, natural sentences that sound good when spoken aloud.
8. ${langInstruction}
9. Be warm and professional.

IMPORTANT: If there is ANY relevant information in the context, use it.`;

            const userPrompt = `Context from knowledge base:
${context}

User Question: ${userQuery}

Answer:`;

            const response = await this.axiosInstance.post('/chat/completions', {
                model: this.model,
                messages: [
                    {
                        role: 'system',
                        content: systemPrompt
                    },
                    {
                        role: 'user',
                        content: userPrompt
                    }
                ],
                temperature: this.temperature,
                max_tokens: this.maxTokens
            });

            const answer = response.data.choices[0].message.content.trim();

            logger.info(`✅ RAG response generated (${answer.length} chars)`);

            return answer;
        } catch (error) {
            logger.error(`RAG response generation error: ${error.message}`);
            throw new Error(`Failed to generate response: ${error.message}`);
        }
    }

    /**
     * Generate response without RAG (direct question)
     * @param {string} userQuery - User's question
     * @param {string} language - Response language
     * @returns {Promise<string>} - Generated response
     */
    async generateDirectResponse(userQuery, language = 'en') {
        try {
            logger.info(`Generating direct response in language: ${language}...`);

            const languageInstructions = {
                'en': 'Respond in English.',
                'hi': 'Respond in Hindi (Devanagari script).',
                'mr': 'Respond in Marathi (Devanagari script).'
            };

            const langInstruction = languageInstructions[language] || languageInstructions['en'];

            const systemPrompt = `You are a helpful assistant.${langInstruction} `;

            const response = await this.axiosInstance.post('/chat/completions', {
                model: this.model,
                messages: [
                    {
                        role: 'system',
                        content: systemPrompt
                    },
                    {
                        role: 'user',
                        content: userQuery
                    }
                ],
                temperature: this.temperature,
                max_tokens: this.maxTokens
            });

            const answer = response.data.choices[0].message.content.trim();

            logger.info(`✅ Direct response generated(${answer.length} chars)`);

            return answer;
        } catch (error) {
            logger.error(`Direct response generation error: ${error.message} `);
            throw new Error(`Failed to generate response: ${error.message} `);
        }
    }
}

module.exports = new GroqLLMService();
