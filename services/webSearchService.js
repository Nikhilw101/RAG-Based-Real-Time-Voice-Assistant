/**
 * Web Search Service
 * Handles fallback to web search when local RAG data is insufficient.
 * 
 * NOTE: This is a placeholder implementation. 
 * To make it live, integrate with a real API like Google Custom Search, Bing Search, or Tavily.
 */

const logger = require('../utils/logger');
const axios = require('axios'); // Useful for future real implementation

class WebSearchService {
    constructor() {
        this.apiKey = process.env.WEB_SEARCH_API_KEY;
        this.isEnabled = !!this.apiKey;
    }

    /**
     * Perform a web search
     * @param {string} query - The search query
     * @returns {Promise<Array>} - Array of search results { title, content, url }
     */
    async search(query) {
        logger.info(`🌐 Initiating Web Search for: "${query}"`);

        if (!this.isEnabled) {
            logger.warn('⚠️ Web Search API Key not found. Returning mock results.');
            return this.getMockResults(query);
        }

        try {
            // TODO: Implement real API call here
            // Example for Tavily:
            // const response = await axios.post('https://api.tavily.com/search', { query, api_key: this.apiKey });
            // return response.data.results.map(r => ({ title: r.title, content: r.content, url: r.url }));

            return this.getMockResults(query);
        } catch (error) {
            logger.error(`❌ Web Search failed: ${error.message}`);
            return [];
        }
    }

    /**
     * Mock results for demonstration/testing
     */
    getMockResults(query) {
        return [
            {
                title: `Web Result for ${query}`,
                content: `This is a simulated web search result for "${query}". In a production environment, this would contain real-time data fetched from the internet, such as latest news, weather, or specific details not present in the static database.`,
                url: "https://google.com/search?q=" + encodeURIComponent(query),
                source: "Web Search (Simulation)"
            }
        ];
    }
}

module.exports = new WebSearchService();
