import axios from 'axios';
import * as cheerio from 'cheerio';
import chalk from 'chalk';
import { ContentExtractionService } from './ContentExtractionService.js';

export class WebSearchService {
  constructor(options = {}) {
    this.maxResults = options.maxResults || 5;
    this.timeout = options.timeout || 10000;
    // No API keys needed - use free scraping like Claude Code does
    
    // Initialize content extraction service (like Claude Code does)
    this.contentExtractor = new ContentExtractionService({
      timeout: this.timeout,
      maxContentLength: 25000 // Reasonable limit for AI processing
    });
  }

  async search(query, options = {}) {
    const { 
      maxResults = this.maxResults,
      includeSummary = true,
      filterDomains = [],
      excludeDomains = [],
      readFullContent = false // New option to read full content like Claude Code
    } = options;

    try {
      console.log(chalk.blue(`🔍 Searching: "${query}"`));
      
      // Use free scraping methods (like Claude Code does)
      let results = await this.scrapeGoogleResults(query, maxResults);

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

      // Read full content from top results (like Claude Code does)
      if (readFullContent || includeSummary) {
        results = await this.enhanceWithContent(results, readFullContent);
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
    // Use free web scraping like Claude Code does
    return this.scrapeGoogleResults(query, maxResults);
  }

  async scrapeGoogleResults(query, maxResults) {
    // Free Google search scraping (like Claude Code does)
    try {
      const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}&num=${maxResults}`;
      const response = await axios.get(searchUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        },
        timeout: this.timeout
      });

      const $ = cheerio.load(response.data);
      const results = [];

      // Parse Google search results
      $('div.g').slice(0, maxResults).each((i, elem) => {
        const $elem = $(elem);
        const titleElem = $elem.find('h3').first();
        const linkElem = $elem.find('a').first();
        const snippetElem = $elem.find('[data-sncf], .VwiC3b, .s3v9rd').first();

        const title = titleElem.text().trim();
        const url = linkElem.attr('href') || '';
        const snippet = snippetElem.text().trim();

        if (title && url && url.startsWith('http')) {
          results.push({
            title,
            url,
            snippet,
            source: 'Google'
          });
        }
      });

      // Fallback to DuckDuckGo if Google fails
      if (results.length === 0) {
        return this.scrapeDuckDuckGo(query, maxResults);
      }

      return results;
    } catch (error) {
      console.warn(chalk.yellow(`⚠️  Google scraping failed, trying DuckDuckGo...`));
      return this.scrapeDuckDuckGo(query, maxResults);
    }
  }

  async scrapeDuckDuckGo(query, maxResults) {
    // Fallback: scrape DuckDuckGo results
    try {
      const searchUrl = `https://lite.duckduckgo.com/lite/?q=${encodeURIComponent(query)}`;
      const response = await axios.get(searchUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
        },
        timeout: this.timeout
      });

      const $ = cheerio.load(response.data);
      const results = [];

      $('tr').slice(1, maxResults + 1).each((i, elem) => {
        const $elem = $(elem);
        const linkElem = $elem.find('a.result-link').first();
        const snippetElem = $elem.find('.result-snippet').first();

        const title = linkElem.text().trim();
        const url = linkElem.attr('href') || '';
        const snippet = snippetElem.text().trim();

        if (title && url) {
          results.push({
            title,
            url: url.startsWith('//') ? 'https:' + url : url,
            snippet,
            source: 'DuckDuckGo'
          });
        }
      });

      return results;
    } catch (error) {
      console.warn(chalk.yellow(`⚠️  All web scraping methods failed: ${error.message}`));
      return [];
    }
  }

  async enhanceWithContent(results, readFullContent = false) {
    console.log(chalk.blue(`📖 Reading content from ${results.length} pages...`));
    
    const enhancedResults = [];
    
    for (const result of results) {
      try {
        if (readFullContent) {
          // Read full content like Claude Code does
          const extraction = await this.contentExtractor.extractContent(result.url, {
            format: 'markdown',
            includeMetadata: true,
            usePlaywright: this.contentExtractor.shouldUsePlaywright(result.url)
          });
          
          if (extraction.content) {
            enhancedResults.push({
              ...result,
              fullContent: extraction.content,
              metadata: extraction.metadata,
              readableText: extraction.content.slice(0, 1000) + '...',
              contentLength: extraction.content.length,
              extractionMethod: extraction.method
            });
          } else {
            enhancedResults.push(result);
          }
        } else {
          // Just get summary like before
          const summary = await this.getContentSummary(result.url);
          enhancedResults.push({
            ...result,
            summary
          });
        }
      } catch (error) {
        console.warn(chalk.yellow(`⚠️  Failed to read ${result.url}: ${error.message}`));
        enhancedResults.push(result);
      }
    }
    
    return enhancedResults;
  }

  async getContentSummary(url) {
    try {
      const extraction = await this.contentExtractor.extractContent(url, {
        format: 'text',
        includeMetadata: false
      });
      
      if (extraction.content) {
        // Extract first few sentences as summary
        const sentences = extraction.content.split(/[.!?]+/).filter(s => s.trim().length > 20);
        return sentences.slice(0, 2).join('. ').slice(0, 300) + '...';
      }
      
      return null;
    } catch (error) {
      return null;
    }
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
    const { 
      maxSnippetLength = 150, 
      showSource = true,
      showFullContent = false 
    } = options;
    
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
      
      // Show full content if available (like Claude Code does)
      if (showFullContent && result.fullContent) {
        output += chalk.green('\n   📖 Full Content:\n');
        const content = result.fullContent.length > 1000 
          ? result.fullContent.slice(0, 1000) + '\n   ' + chalk.gray('[Content truncated - use /read command for full content]')
          : result.fullContent;
        output += chalk.white(`   ${content.replace(/\n/g, '\n   ')}\n`);
      } else if (result.summary) {
        output += chalk.green(`   📄 ${result.summary}\n`);
      }
      
      if (showSource) {
        output += chalk.gray(`   Source: ${result.source}`);
        if (result.extractionMethod) {
          output += chalk.gray(` | Extracted via: ${result.extractionMethod}`);
        }
        output += '\n';
      }
    });
    
    return output;
  }

  // Method to read full content from a specific URL
  async readUrl(url, options = {}) {
    console.log(chalk.blue(`📖 Reading full content from: ${url}`));
    
    try {
      const extraction = await this.contentExtractor.extractContent(url, {
        format: 'markdown',
        includeMetadata: true,
        usePlaywright: this.contentExtractor.shouldUsePlaywright(url),
        ...options
      });
      
      return this.contentExtractor.formatExtractedContent(extraction, {
        includeMetadata: true,
        maxContentLength: 5000,
        showSource: true
      });
      
    } catch (error) {
      return chalk.red(`❌ Failed to read content: ${error.message}`);
    }
  }

  async close() {
    if (this.contentExtractor) {
      await this.contentExtractor.close();
    }
  }
}