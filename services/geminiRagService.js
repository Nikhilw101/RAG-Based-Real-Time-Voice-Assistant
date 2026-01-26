/**
 * Gemini RAG Service - OPTIMIZED FOR SPEED
 * Handles RAG (Retrieval Augmented Generation) using Gemini Flash model
 * Searches user dataset and generates contextual responses
 * 
 * OPTIMIZATIONS:
 * - Pre-compiled keyword maps for O(1) lookups
 * - Branch index for instant matching
 * - Limited context size (max 500 chars)
 * - Cached common queries
 * - Optimized prompt length
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs').promises;
const path = require('path');
const logger = require('../utils/logger');

class GeminiRagService {
  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY;
    if (!this.apiKey) {
      throw new Error('GEMINI_API_KEY is not set in environment variables');
    }
    this.genAI = new GoogleGenerativeAI(this.apiKey);
    // Use gemini-pro (FREE Tier - Verified working)
    // Note: gemini-1.5-flash requires different API version, using gemini-pro for compatibility
    const modelName = process.env.GEMINI_MODEL || 'gemini-pro';
    this.model = this.genAI.getGenerativeModel({
      model: modelName,
    });
    this.dataset = null;
    this.datasetPath = process.env.DATASET_PATH || './data/vitPuneData.json';
    
    // Performance: Pre-compiled indexes
    this.keywordMap = new Map();
    this.branchIndex = new Map();
    this.queryCache = new Map(); // Simple cache for common queries
    this.maxCacheSize = 50;
    this.maxContextLength = 300; // Reduced to 300 for faster processing
  }

  /**
   * Load dataset from JSON file and build indexes
   */
  async loadDataset() {
    try {
      const filePath = path.resolve(this.datasetPath);
      const data = await fs.readFile(filePath, 'utf-8');
      this.dataset = JSON.parse(data);
      
      // Build performance indexes
      this._buildIndexes();
      
      logger.info('Dataset loaded and indexed successfully');
      return this.dataset;
    } catch (error) {
      logger.error(`Failed to load dataset: ${error.message}`);
      throw new Error(`Dataset loading failed: ${error.message}`);
    }
  }

  /**
   * Verify if response is in correct language
   * @param {string} text - Response text
   * @param {string} expectedLang - Expected language code
   * @returns {boolean} - True if language matches
   */
  _verifyLanguage(text, expectedLang) {
    if (!text || text.length === 0) return false;
    
    // Check for Devanagari script (Marathi/Hindi)
    const hasDevanagari = /[\u0900-\u097F]/.test(text);
    
    if (expectedLang === 'mr' || expectedLang === 'hi') {
      // Should have Devanagari for Marathi/Hindi
      return hasDevanagari;
    } else if (expectedLang === 'en') {
      // Should NOT have Devanagari for English
      return !hasDevanagari;
    }
    
    return true; // Default to true if unsure
  }

  /**
   * Build performance indexes for fast lookups
   */
  _buildIndexes() {
    if (!this.dataset) return;

    // Build keyword map for O(1) lookups
    const keywords = {
      'cse': 'cse', 'cs': 'cse', 'computer': 'cse', 'computer science': 'cse',
      'it': 'it', 'information technology': 'it',
      'me': 'me', 'mechanical': 'me', 'mech': 'me',
      'ce': 'ce', 'civil': 'ce',
      'ee': 'ee', 'electrical': 'ee',
      'ece': 'ece', 'electronics': 'ece', 'ec': 'ece',
      'aids': 'aids', 'ai': 'aids', 'data science': 'aids'
    };
    
    Object.entries(keywords).forEach(([key, value]) => {
      this.keywordMap.set(key.toLowerCase(), value);
    });

    // Build branch index
    if (this.dataset.branches && Array.isArray(this.dataset.branches)) {
      this.dataset.branches.forEach(branch => {
        const code = branch.code?.toLowerCase() || '';
        const name = branch.name?.toLowerCase() || '';
        const id = branch.id?.toLowerCase() || '';
        
        if (code) this.branchIndex.set(code, branch);
        if (name) this.branchIndex.set(name, branch);
        if (id) this.branchIndex.set(id, branch);
        
        // Index partial matches
        name.split(' ').forEach(word => {
          if (word.length > 3) this.branchIndex.set(word, branch);
        });
      });
    }
  }

  /**
   * Search dataset for relevant information - OPTIMIZED FOR SPEED
   * @param {string} query - User query
   * @returns {string} - Relevant context from dataset (limited to maxContextLength)
   */
  searchDataset(query) {
    if (!this.dataset) return '';

    // Fast early exit for empty queries
    if (!query || query.trim().length === 0) return '';

    const queryLower = query.toLowerCase().trim();
    // Optimize: only process first 5 words for speed
    const queryWords = queryLower.split(/\s+/).filter(w => w.length > 2).slice(0, 5);
    const contextParts = [];
    let contextLength = 0;

    // Fast keyword lookup
    let matchedBranchCode = null;
    for (const word of queryWords) {
      if (this.keywordMap.has(word)) {
        matchedBranchCode = this.keywordMap.get(word);
        break;
      }
    }

    // Fast branch lookup via index
    let matchedBranch = null;
    if (this.branchIndex.has(queryLower)) {
      matchedBranch = this.branchIndex.get(queryLower);
    } else if (matchedBranchCode && this.branchIndex.has(matchedBranchCode)) {
      matchedBranch = this.branchIndex.get(matchedBranchCode);
    } else {
      // Try word-by-word lookup
      for (const word of queryWords) {
        if (this.branchIndex.has(word)) {
          matchedBranch = this.branchIndex.get(word);
          break;
        }
      }
    }

    // Add branch info if found
    if (matchedBranch) {
      const branchInfo = `${matchedBranch.name} (${matchedBranch.code}): ${matchedBranch.description || ''}. Subjects: ${(matchedBranch.subjects || []).slice(0, 3).join(', ')}`;
      if (contextLength + branchInfo.length <= this.maxContextLength) {
        contextParts.push(branchInfo);
        contextLength += branchInfo.length;
      }
    }

    // Add college info if relevant
    if (this.dataset.college && (queryLower.includes('vit') || queryLower.includes('college'))) {
      const college = this.dataset.college;
      const collegeInfo = `${college.name}, ${college.location}, Est: ${college.established}`;
      if (contextLength + collegeInfo.length <= this.maxContextLength) {
        contextParts.push(collegeInfo);
        contextLength += collegeInfo.length;
      }
    }

    // Add admissions if relevant
    if (this.dataset.admissions && queryLower.includes('admission')) {
      const adm = this.dataset.admissions;
      const admInfo = `Admissions: ${adm.entranceExam || 'JEE/MHT-CET'}, Eligibility: ${adm.eligibility || '12th pass'}`;
      if (contextLength + admInfo.length <= this.maxContextLength) {
        contextParts.push(admInfo);
        contextLength += admInfo.length;
      }
    }

    // Add placements if relevant
    if (this.dataset.placements && queryLower.includes('placement')) {
      const pl = this.dataset.placements;
      const plInfo = `Placements: Avg ${pl.averagePackage || 'N/A'}, Rate: ${pl.placementRate || 'N/A'}%`;
      if (contextLength + plInfo.length <= this.maxContextLength) {
        contextParts.push(plInfo);
        contextLength += plInfo.length;
      }
    }

    return contextParts.join('. ').substring(0, this.maxContextLength);
  }

  /**
   * Generate response using RAG - OPTIMIZED with Multilingual Support
   * @param {string} userQuery - User's text query
   * @param {Object} options - Options including language
   * @returns {Promise<string>} - Generated response in same language as input
   */
  async generateResponse(userQuery, options = {}) {
    try {
      const { language = 'en' } = options;
      const startTime = Date.now();
      
      logger.info(`[Gemini RAG] 🌐 Processing query in ${language}`, {
        queryLength: userQuery.length,
        queryPreview: userQuery.substring(0, 50) + '...'
      });

      // Check cache first
      const cacheKey = `${language}:${userQuery.toLowerCase().trim()}`;
      if (this.queryCache.has(cacheKey)) {
        const cached = this.queryCache.get(cacheKey);
        logger.info(`[Gemini RAG] ⚡ Using cached response (${Date.now() - startTime}ms)`);
        return cached;
      }

      // Search dataset for relevant context (optimized - fast lookup)
      const searchStart = Date.now();
      const context = this.searchDataset(userQuery);
      const searchTime = Date.now() - searchStart;
      logger.info(`[Gemini RAG] 📚 Dataset context found: ${context ? context.length : 0} chars (${searchTime}ms)`);

      // CRITICAL: Friendly, conversational, youthful tone - MUST respond in same language (including mixed languages)
      const languageInstructions = {
        'mr': 'तुम्ही एक मैत्रीपूर्ण, सहाय्यक VIT Pune सहाय्यक आहात. तुमचा स्वभाव मैत्रीपूर्ण, समर्थन करणारा आणि तरुण आहे - जसे एक मदत करणारा वरिष्ठ/विद्यार्थी मार्गदर्शक. थोडे मजेदार, भावनिक आणि संभाषणात्मक. लहान, स्पष्ट आणि समजण्यास सोपे. IMPORTANT: तुम्ही केवळ मराठी भाषेतच उत्तर द्या. जर वापरकर्ता मिश्र भाषा बोलत असेल (उदा. Marathi-English), तर त्याच प्रकारे मिश्र भाषेत उत्तर द्या. संदर्भ वापरून नैसर्गिक पद्धतीने उत्तर द्या. 60 शब्दांपेक्षा कमी.',
        'hi': 'आप एक मैत्रीपूर्ण, सहायक VIT Pune सहायक हैं। आपका स्वभाव मैत्रीपूर्ण, सहायक और युवा है - जैसे एक मदद करने वाला वरिष्ठ/छात्र मार्गदर्शक। थोड़ा मजेदार, भावनात्मक और बातचीत जैसा। छोटा, स्पष्ट और समझने में आसान। IMPORTANT: आप केवल हिंदी भाषा में ही उत्तर दें। अगर user मिश्र भाषा बोलता है (जैसे Hinglish), तो उसी तरह मिश्र भाषा में उत्तर दें। संदर्भ का उपयोग करके प्राकृतिक तरीके से उत्तर दें। 60 शब्दों से कम।',
        'en': 'You are a friendly, supportive VIT Pune assistant. Your tone is friendly, supportive, and youthful - like a helpful senior/student mentor. Slightly fun, emotional, and conversational. Short, clear, and easy to understand. Use light humor when appropriate. IMPORTANT: You MUST respond ONLY in English. If user speaks mixed language (e.g., Hinglish), respond in the same mixed format. Answer naturally using the context. Keep under 60 words.'
      };
      
      const systemInstruction = languageInstructions[language] || languageInstructions['en'];
      
      // CRITICAL: Language enforcement with friendly tone - handle mixed languages
      const languageEnforcement = {
        'mr': 'CRITICAL RULES: 1) उत्तर फक्त मराठीत द्या (किंवा मिश्र भाषा जर user ने वापरली असेल). 2) English मध्ये उत्तर देऊ नका जोपर्यंत user English मध्ये बोलत नाही. 3) मैत्रीपूर्ण आणि संभाषणात्मक स्वर वापरा. 4) Dataset content English मध्ये असल्यास, ते मराठीत नैसर्गिकरित्या समजावून सांगा.',
        'hi': 'CRITICAL RULES: 1) उत्तर केवल हिंदी में दें (या मिश्र भाषा अगर user ने इस्तेमाल की हो). 2) English में उत्तर न दें जब तक user English में न बोले. 3) मैत्रीपूर्ण और बातचीत जैसा स्वर उपयोग करें. 4) Dataset content English में हो तो, उसे हिंदी में प्राकृतिक तरीके से समझाएं.',
        'en': 'CRITICAL RULES: 1) Respond ONLY in English (or mixed format if user used it like Hinglish). 2) Do not switch to Hindi/Marathi unless user originally spoke in those languages. 3) Use friendly, conversational tone. 4) If dataset content is in English but user language is different, translate and explain naturally in user\'s language.'
      };
      
      // Optimized prompt (shorter = faster) with STRONG language enforcement
      // Note: If dataset is in English but user language is different, translate naturally
      const prompt = context
        ? `${systemInstruction}\n${languageEnforcement[language] || languageEnforcement['en']}\nContext (may be in English): ${context}\nUser Question (in ${language === 'mr' ? 'Marathi' : language === 'hi' ? 'Hindi' : 'English'}): ${userQuery}\nYour Answer (in ${language === 'mr' ? 'Marathi' : language === 'hi' ? 'Hindi' : 'English'} ONLY, friendly tone):`
        : `${systemInstruction}\n${languageEnforcement[language] || languageEnforcement['en']}\nUser Question (in ${language === 'mr' ? 'Marathi' : language === 'hi' ? 'Hindi' : 'English'}): ${userQuery}\nYour Answer (in ${language === 'mr' ? 'Marathi' : language === 'hi' ? 'Hindi' : 'English'} ONLY, friendly tone):`;
      
      logger.info(`[Gemini RAG] 📤 Sending request to Gemini API...`);

      // Optimized generation config (lower tokens = faster for real-time)
      // Reduced tokens significantly for faster response
      const generationConfig = {
        temperature: parseFloat(process.env.GEMINI_TEMPERATURE) || 0.8, // Higher for more natural, friendly responses
        maxOutputTokens: parseInt(process.env.GEMINI_MAX_TOKENS) || 120, // Reduced to 120 for MUCH faster response
        topP: 0.9, // Higher for more natural responses
        topK: 20, // Balanced for speed and quality
      };

      // Direct API call with retry logic for 503 errors
      const geminiStart = Date.now();
      let result;
      let retries = 0;
      const maxRetries = 2;
      
      while (retries <= maxRetries) {
        try {
          result = await this.model.generateContent(prompt, {
            generationConfig,
          });
          break; // Success, exit retry loop
        } catch (error) {
          if (error.message?.includes('503') || error.message?.includes('overloaded')) {
            retries++;
            if (retries <= maxRetries) {
              const waitTime = retries * 1000; // Exponential backoff: 1s, 2s
              logger.warn(`[Gemini RAG] ⚠️ Model overloaded, retrying in ${waitTime}ms (attempt ${retries}/${maxRetries})...`);
              await new Promise(resolve => setTimeout(resolve, waitTime));
              continue;
            }
          }
          throw error; // Re-throw if not 503 or max retries reached
        }
      }
      
      const geminiTime = Date.now() - geminiStart;
      
      const response = result.response;
      let text = response.text().trim();
      
      // CRITICAL: Verify response is in correct language, if not, add instruction
      const isCorrectLanguage = this._verifyLanguage(text, language);
      if (!isCorrectLanguage) {
        logger.warn(`[Gemini RAG] ⚠️ Response may not be in ${language}, enforcing language...`);
        // Retry with stronger language enforcement
        const retryPrompt = `${systemInstruction}\n${languageEnforcement[language]}\nCRITICAL: Previous response was wrong language. Respond ONLY in ${language === 'mr' ? 'Marathi' : language === 'hi' ? 'Hindi' : 'English'}.\nQ: ${userQuery}\nA:`;
        const retryResult = await this.model.generateContent(retryPrompt, { generationConfig });
        text = retryResult.response.text().trim();
        logger.info(`[Gemini RAG] ✅ Retry response received`);
      }
      
      logger.info(`[Gemini RAG] ✅ Response received from Gemini API`, {
        responseTime: `${geminiTime}ms`,
        responseLength: text.length,
        language: language,
        languageVerified: isCorrectLanguage,
        responsePreview: text.substring(0, 100) + '...'
      });
      
      // Cache result (only if successful)
      if (text && text.length > 0) {
        if (this.queryCache.size >= this.maxCacheSize) {
          // Remove oldest entry (simple FIFO)
          const firstKey = this.queryCache.keys().next().value;
          if (firstKey) this.queryCache.delete(firstKey);
        }
        this.queryCache.set(cacheKey, text);
      }
      
      const totalTime = Date.now() - startTime;
      logger.info(`[Gemini RAG] ⚡ Total processing time: ${totalTime}ms`);
      
      return text;
    } catch (error) {
      logger.error(`Gemini RAG error: ${error.message}`);
      throw new Error(`Gemini RAG generation failed: ${error.message}`);
    }
  }
}

module.exports = new GeminiRagService();
