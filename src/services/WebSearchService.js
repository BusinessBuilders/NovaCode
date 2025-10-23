import axios from 'axios';
import * as cheerio from 'cheerio';
import chalk from 'chalk';

export class WebSearchService {
  constructor(options = {}) {
    this.searchProvider = options.provider || 'duckduckgo'; // Default to DuckDuckGo for privacy
    this.maxResults = options.maxResults || 5;
    this.timeout = options.timeout || 10000;
    
    // API keys (optional)
    this.serpApiKey = process.env.SERP_API_KEY;
    this.bingApiKey = process.env.BING_SEARCH_API_KEY;
  }

  async search(query, options = {}) {
    const { 
      maxResults = this.maxResults,
      includeSummary = true,
      filterDomains = [],
      excludeDomains = []
    } = options;

    try {
      console.log(chalk.blue(`🔍 Searching: "${query}"`));
      
      let results;
      
      // Try different search providers in order of preference
      if (this.serpApiKey && this.searchProvider === 'serp') {
        results = await this.searchWithSerpApi(query, maxResults);
      } else if (this.bingApiKey && this.searchProvider === 'bing') {
        results = await this.searchWithBing(query, maxResults);
      } else {
        // Fallback to DuckDuckGo (no API key required)
        results = await this.searchWithDuckDuckGo(query, maxResults);
      }

      // Filter domains if specified
      if (filterDomains.length > 0) {
        results = results.filter(result => 
          filterDomains.some(domain => result.url.includes(domain))
        );
      }
      
      if (excludeDomains.length > 0) {
        results = results.filter(result => 
          !excludeDomains.some(domain => result.url.includes(domain))
        );
      }

      // Add content summary if requested
      if (includeSummary) {
        results = await this.addContentSummaries(results);
      }

      console.log(chalk.green(`✓ Found ${results.length} results`));
      return results;

    } catch (error) {
      console.error(chalk.red(`❌ Search failed: ${error.message}`));
      return [];
    }
  }

  async searchWithSerpApi(query, maxResults) {
    const { getJson } = await import('serpapi');
    
    const response = await getJson({
      engine: "google",
      q: query,
      api_key: this.serpApiKey,
      num: maxResults
    });

    return (response.organic_results || []).map(result => ({
      title: result.title || '',
      url: result.link || '',
      snippet: result.snippet || '',
      source: 'Google (SerpAPI)'
    }));
  }

  async searchWithBing(query, maxResults) {
    const response = await axios.get('https://api.bing.microsoft.com/v7.0/search', {
      headers: {
        'Ocp-Apim-Subscription-Key': this.bingApiKey
      },
      params: {
        q: query,
        count: maxResults,
        responseFilter: 'Webpages'
      },
      timeout: this.timeout
    });

    return (response.data.webPages?.value || []).map(result => ({
      title: result.name || '',
      url: result.url || '',
      snippet: result.snippet || '',
      source: 'Bing'
    }));
  }

  async searchWithDuckDuckGo(query, maxResults) {
    // DuckDuckGo Instant Answer API (limited but no key required)
    try {
      const response = await axios.get('https://api.duckduckgo.com/', {
        params: {
          q: query,
          format: 'json',
          no_html: '1',
          skip_disambig: '1'
        },
        timeout: this.timeout
      });

      const results = [];
      
      // Add main result if available
      if (response.data.Abstract) {
        results.push({
          title: response.data.Heading || query,
          url: response.data.AbstractURL || '',
          snippet: response.data.Abstract,
          source: 'DuckDuckGo'
        });
      }

      // Add related topics
      if (response.data.RelatedTopics) {
        for (const topic of response.data.RelatedTopics.slice(0, maxResults - 1)) {
          if (topic.Text && topic.FirstURL) {
            results.push({
              title: topic.Text.split(' - ')[0] || '',
              url: topic.FirstURL,
              snippet: topic.Text,
              source: 'DuckDuckGo'
            });
          }
        }
      }

      return results;
      
    } catch (error) {
      console.warn(chalk.yellow('⚠️  DuckDuckGo API failed, trying web scraping...'));
      return this.scrapeSearchResults(query, maxResults);
    }
  }

  async scrapeSearchResults(query, maxResults) {
    // Fallback: scrape search results (be respectful)
    try {
      const searchUrl = `https://lite.duckduckgo.com/lite/?q=${encodeURIComponent(query)}`;
      const response = await axios.get(searchUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; NovaCode/1.0; +https://github.com/BusinessBuilders/NovaCode)'
        },
        timeout: this.timeout
      });

      const $ = cheerio.load(response.data);
      const results = [];

      $('.result').slice(0, maxResults).each((i, elem) => {
        const $elem = $(elem);
        const title = $elem.find('.result-title').text().trim();
        const url = $elem.find('.result-title a').attr('href') || '';
        const snippet = $elem.find('.result-snippet').text().trim();

        if (title && url) {
          results.push({
            title,
            url: url.startsWith('//') ? 'https:' + url : url,
            snippet,
            source: 'DuckDuckGo (scraped)'
          });
        }
      });

      return results;
    } catch (error) {
      console.warn(chalk.yellow(`⚠️  Web scraping failed: ${error.message}`));
      return [];
    }
  }

  async addContentSummaries(results) {
    const summariesPromises = results.map(async (result) => {
      try {
        // Try to fetch and summarize page content
        const content = await this.fetchPageContent(result.url);
        if (content) {
          result.summary = this.summarizeContent(content);
        }
        return result;
      } catch (error) {
        // Silently fail for individual pages
        return result;
      }
    });

    return Promise.all(summariesPromises);
  }

  async fetchPageContent(url) {
    try {
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; NovaCode/1.0)'
        },
        timeout: 5000,
        maxContentLength: 50000 // Limit content size
      });

      const $ = cheerio.load(response.data);
      
      // Remove script and style elements
      $('script, style, nav, footer, aside').remove();
      
      // Extract main content
      const content = $('main, article, .content, #content, .post, .entry').text() || 
                     $('body').text();
      
      return content.replace(/\s+/g, ' ').trim().slice(0, 2000); // Limit length
      
    } catch (error) {
      return null;
    }
  }

  summarizeContent(content) {
    // Simple extractive summarization
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 20);
    
    // Take first few sentences and most informative ones
    const summary = sentences
      .slice(0, 3)
      .join('. ')
      .slice(0, 300);
      
    return summary + (summary.length === 300 ? '...' : '');
  }

  async searchCode(query, language = null, options = {}) {
    // Specialized code search
    let searchQuery = `${query} code`;
    
    if (language) {
      searchQuery += ` ${language}`;
    }
    
    // Add site filters for code-specific sites
    const codeSites = ['github.com', 'stackoverflow.com', 'dev.to', 'medium.com'];
    const siteFilter = codeSites.map(site => `site:${site}`).join(' OR ');
    searchQuery += ` (${siteFilter})`;

    return this.search(searchQuery, {
      ...options,
      filterDomains: codeSites
    });
  }

  async searchDocs(query, framework = null, options = {}) {
    // Specialized documentation search
    let searchQuery = `${query} documentation`;
    
    if (framework) {
      searchQuery += ` ${framework}`;
    }

    // Add site filters for documentation
    const docSites = ['docs.', 'documentation.', 'developer.', 'api.', 'guides.'];
    
    return this.search(searchQuery, {
      ...options,
      includeSummary: true
    });
  }

  formatResults(results, options = {}) {
    const { maxSnippetLength = 150, showSource = true } = options;
    
    if (results.length === 0) {
      return chalk.yellow('No search results found.');
    }

    let output = chalk.blue.bold('\n🔍 Search Results:\n');
    
    results.forEach((result, index) => {
      output += chalk.cyan(`\n${index + 1}. ${result.title}\n`);
      output += chalk.blue(`   ${result.url}\n`);
      
      if (result.snippet) {
        const snippet = result.snippet.length > maxSnippetLength 
          ? result.snippet.slice(0, maxSnippetLength) + '...'
          : result.snippet;
        output += chalk.gray(`   ${snippet}\n`);
      }
      
      if (result.summary) {
        output += chalk.green(`   📄 ${result.summary}\n`);
      }
      
      if (showSource) {
        output += chalk.gray(`   Source: ${result.source}\n`);
      }
    });
    
    return output;
  }
}