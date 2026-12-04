/**
 * Web Search Service
 * Fallback used when local RAG data is not confident enough.
 *
 * Priority:
 *   1. Tavily, when WEB_SEARCH_API_KEY is configured.
 *   2. Wikipedia search (no key required).
 *   3. DuckDuckGo Instant Answer (no key required).
 *
 * The previous version returned a simulated result, which could make the LLM
 * answer from fabricated context. This version only ever returns real data, and
 * returns an empty array when nothing is found.
 */

const logger = require('../utils/logger');
const axios = require('axios');

const HTTP_TIMEOUT = 8000;

function stripHtml(value) {
  return String(value || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

class WebSearchService {
  constructor() {
    this.apiKey = process.env.WEB_SEARCH_API_KEY;
    this.isEnabled = !!this.apiKey;
  }

  /**
   * Perform a web search.
   * @param {string} query
   * @returns {Promise<Array<{title: string, content: string, url: string}>>}
   */
  async search(query) {
    logger.info(`🌐 Web search fallback for: "${query}"`);

    if (this.isEnabled) {
      try {
        const results = await this.tavily(query);
        if (results.length > 0) return results.slice(0, 3);
      } catch (error) {
        logger.error(`Tavily search failed: ${error.message}`);
      }
    }

    try {
      const results = await this.wikipedia(query);
      if (results.length > 0) return results.slice(0, 3);
    } catch (error) {
      logger.warn(`Wikipedia search failed: ${error.message}`);
    }

    try {
      return (await this.duckduckgo(query)).slice(0, 3);
    } catch (error) {
      logger.warn(`DuckDuckGo search failed: ${error.message}`);
      return [];
    }
  }

  async tavily(query) {
    const response = await axios.post(
      'https://api.tavily.com/search',
      {
        api_key: this.apiKey,
        query,
        search_depth: 'basic',
        include_answer: false,
        max_results: 3,
      },
      { timeout: HTTP_TIMEOUT }
    );

    return (response.data?.results || []).map((r) => ({
      title: r.title || query,
      content: r.content || '',
      url: r.url || '',
    }));
  }

  async wikipedia(query) {
    const response = await axios.get('https://en.wikipedia.org/w/api.php', {
      params: {
        action: 'query',
        list: 'search',
        srsearch: query,
        format: 'json',
        srlimit: 3,
        origin: '*',
      },
      timeout: HTTP_TIMEOUT,
      headers: { 'User-Agent': 'VIT-Pune-Voice-Assistant/1.0' },
    });

    const items = response.data?.query?.search || [];
    return items
      .filter((item) => item.snippet)
      .map((item) => ({
        title: item.title,
        content: stripHtml(item.snippet),
        url: `https://en.wikipedia.org/wiki/${encodeURIComponent(
          item.title.replace(/\s+/g, '_')
        )}`,
      }));
  }

  async duckduckgo(query) {
    const response = await axios.get('https://api.duckduckgo.com/', {
      params: {
        q: query,
        format: 'json',
        no_html: 1,
        skip_disambig: 1,
      },
      timeout: HTTP_TIMEOUT,
      headers: { 'User-Agent': 'VIT-Pune-Voice-Assistant/1.0' },
    });

    const data = response.data || {};
    const results = [];

    if (data.AbstractText) {
      results.push({
        title: data.Heading || query,
        content: data.AbstractText,
        url:
          data.AbstractURL ||
          `https://duckduckgo.com/?q=${encodeURIComponent(query)}`,
      });
    }

    for (const topic of data.RelatedTopics || []) {
      if (results.length >= 3) break;
      if (topic.Text && topic.FirstURL) {
        results.push({
          title: topic.Text.slice(0, 80),
          content: topic.Text,
          url: topic.FirstURL,
        });
      }
    }

    return results;
  }
}

module.exports = new WebSearchService();
