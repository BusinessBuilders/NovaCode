import googleIt from 'google-it';
import { CheerioCrawler } from 'crawlee';
import got from 'got';
import fetch from 'node-fetch';
import chalk from 'chalk';
import { ContentExtractionService } from './ContentExtractionService.js';

export class EnhancedWebSearchService {
  constructor(options = {}) {
    this.maxResults = options.maxResults || 5;
    this.timeout = options.timeout || 15000;
    this.userAgent = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
    
    // Initialize content extraction service
    this.contentExtractor = new ContentExtractionService({
      timeout: this.timeout,
      maxContentLength: 25000
    });

    // Initialize crawler for robust scraping
    this.crawler = new CheerioCrawler({
      maxRequestsPerCrawl: this.maxResults * 2,
      requestHandlerTimeoutSecs: 30,
      maxRequestRetries: 2,
      requestHandler: async ({ request, $ }) => {
        // This will be used for crawling search results
        return {
          url: request.url,
          title: $('title').text(),
          content: $('body').text().slice(0, 1000)
        };
      },
    });
  }

  async search(query, options = {}) {
    const { 
      maxResults = this.maxResults,
      includeSummary = true,
      filterDomains = [],
      excludeDomains = [],
      readFullContent = false
    } = options;

    try {
      console.log(chalk.blue(`🔍 Searching Google: "${query}"`));
      
      // Use google-it for direct Google search (no redirects!)
      const googleResults = await this.searchWithGoogleIt(query, maxResults);
      
      // Filter domains if specified
      let results = this.filterResults(googleResults, filterDomains, excludeDomains);
      
      // Read full content from top results if requested
      if (readFullContent || includeSummary) {
        results = await this.enhanceWithContent(results, readFullContent);
      }

      console.log(chalk.green(`✓ Found ${results.length} results`));
      return results;

    } catch (error) {
      console.error(chalk.red(`❌ Search failed: ${error.message}`));
      
      // Fallback to alternative search methods
      console.log(chalk.yellow('🔄 Trying fallback search methods...'));
      return await this.fallbackSearch(query, maxResults);
    }
  }

  async searchWithGoogleIt(query, maxResults) {
    try {
      const options = {
        query: query,
        limit: maxResults,
        'user-agent': this.userAgent,
        // Fix the includeSites issue
        includeSites: [],
        excludeSites: [],
        requestTimeout: this.timeout
      };

      const results = await googleIt(options);
      
      return results.map(result => ({
        title: result.title || 'No Title',
        url: result.link || result.url,
        snippet: result.snippet || '',
        source: 'Google'
      }));

    } catch (error) {
      console.warn(chalk.yellow(`⚠️  Google-it failed: ${error.message}`));
      throw error;
    }
  }

  async fallbackSearch(query, maxResults) {
    // Fallback 1: Try manual Google scraping with Got
    try {
      console.log(chalk.blue('🔄 Fallback: Manual Google scraping...'));
      return await this.scrapeGoogleWithGot(query, maxResults);
    } catch (error) {
      console.warn(chalk.yellow(`⚠️  Got scraping failed: ${error.message}`));
    }

    // Fallback 2: Try Bing search
    try {
      console.log(chalk.blue('🔄 Fallback: Bing search...'));
      return await this.searchBing(query, maxResults);
    } catch (error) {
      console.warn(chalk.yellow(`⚠️  Bing search failed: ${error.message}`));
    }

    // Fallback 3: Return empty results with helpful message
    console.log(chalk.yellow('⚠️  All search methods failed'));
    return [{
      title: 'Search Failed',
      url: `https://www.google.com/search?q=${encodeURIComponent(query)}`,
      snippet: 'Unable to perform web search. Please check your internet connection.',
      source: 'Error'
    }];
  }

  async scrapeGoogleWithGot(query, maxResults) {
    const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}&num=${maxResults}`;
    
    const response = await got(searchUrl, {
      headers: {
        'User-Agent': this.userAgent,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Accept-Encoding': 'gzip, deflate',
        'Connection': 'keep-alive',
      },
      timeout: {
        request: this.timeout
      }
    });

    // Parse results with Cheerio (loaded via Crawlee)
    const { load } = await import('cheerio');
    const $ = load(response.body);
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
          source: 'Google (Got)'
        });
      }
    });

    return results;
  }

  async searchBing(query, maxResults) {
    const searchUrl = `https://www.bing.com/search?q=${encodeURIComponent(query)}&count=${maxResults}`;
    
    const response = await fetch(searchUrl, {
      headers: {
        'User-Agent': this.userAgent,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      timeout: this.timeout
    });

    const html = await response.text();
    const { load } = await import('cheerio');
    const $ = load(html);
    const results = [];

    // Parse Bing search results
    $('.b_algo').slice(0, maxResults).each((i, elem) => {
      const $elem = $(elem);
      const titleElem = $elem.find('h2 a').first();
      const snippetElem = $elem.find('.b_caption p').first();

      const title = titleElem.text().trim();
      const url = titleElem.attr('href') || '';
      const snippet = snippetElem.text().trim();

      if (title && url) {
        results.push({
          title,
          url,
          snippet,
          source: 'Bing'
        });
      }
    });

    return results;
  }

  filterResults(results, filterDomains, excludeDomains) {
    let filtered = results;

    if (filterDomains.length > 0) {
      filtered = filtered.filter(result => 
        filterDomains.some(domain => result.url.includes(domain))
      );
    }
    
    if (excludeDomains.length > 0) {
      filtered = filtered.filter(result => 
        !excludeDomains.some(domain => result.url.includes(domain))
      );
    }

    return filtered;
  }

  async enhanceWithContent(results, readFullContent = false) {
    console.log(chalk.blue(`📖 Reading content from ${results.length} pages...`));
    
    const enhancedResults = [];
    
    for (const result of results) {
      try {
        if (readFullContent) {
          // Read full content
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
          // Just get summary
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

  // Specialized search methods
  async searchCode(query, language = null, options = {}) {
    const codeQuery = language 
      ? `${query} ${language} code examples site:github.com OR site:stackoverflow.com OR site:dev.to`
      : `${query} code examples site:github.com OR site:stackoverflow.com OR site:dev.to`;
    
    return this.search(codeQuery, options);
  }

  async searchDocs(query, technology = null, options = {}) {
    const docsQuery = technology
      ? `${query} ${technology} documentation site:docs.* OR site:*.readthedocs.io OR site:developer.mozilla.org`
      : `${query} documentation site:docs.* OR site:*.readthedocs.io OR site:developer.mozilla.org`;
    
    return this.search(docsQuery, options);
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

    let output = chalk.blue.bold('\n🔍 Enhanced Search Results:\n');
    
    results.forEach((result, index) => {
      output += chalk.cyan(`\n${index + 1}. ${result.title}\n`);
      output += chalk.blue(`   ${result.url}\n`);
      
      if (result.snippet) {
        const snippet = result.snippet.length > maxSnippetLength 
          ? result.snippet.slice(0, maxSnippetLength) + '...'
          : result.snippet;
        output += chalk.gray(`   ${snippet}\n`);
      }
      
      // Show full content if available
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
    // Don't call crawler.teardown() as it's not properly initialized
  }
}