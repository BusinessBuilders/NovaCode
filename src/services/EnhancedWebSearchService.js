import got from 'got';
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
  }

  async search(query, options = {}) {
    const { 
      maxResults = this.maxResults,
      includeSummary = true,
      filterDomains = [],
      excludeDomains = [],
      readFullContent = false
    } = options;

    console.log(chalk.blue(`🔍 Direct Google Search: "${query}"`));
    
    try {
      // Use direct Google scraping (most reliable method)
      const googleResults = await this.scrapeGoogleWithGot(query, maxResults);
      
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
      throw error; // Don't hide errors with fallbacks
    }
  }

  async scrapeGoogleWithGot(query, maxResults) {
    const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}&num=${maxResults}&hl=en`;
    
    console.log(chalk.gray(`🌐 Direct Google search: ${searchUrl}`));
    
    const response = await got(searchUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
        'Cache-Control': 'max-age=0'
      },
      timeout: {
        request: this.timeout
      },
      retry: {
        limit: 2,
        methods: ['GET']
      }
    });

    // Parse results with Cheerio
    const { load } = await import('cheerio');
    const $ = load(response.body);
    const results = [];

    // Parse Google search results (updated selectors)
    $('.g, .tF2Cxc').slice(0, maxResults).each((i, elem) => {
      const $elem = $(elem);
      
      // Try different selectors for title and link
      const titleElem = $elem.find('h3').first();
      const linkElem = $elem.find('a[href]').first();
      const snippetElem = $elem.find('.VwiC3b, .s3v9rd, .yXK7lf').first();

      const title = titleElem.text().trim();
      let url = linkElem.attr('href') || '';
      const snippet = snippetElem.text().trim();

      // Clean up URL (remove Google redirect)
      if (url.startsWith('/url?q=')) {
        url = url.split('/url?q=')[1].split('&')[0];
        url = decodeURIComponent(url);
      }

      if (title && url && url.startsWith('http')) {
        results.push({
          title,
          url,
          snippet,
          source: 'Google'
        });
      }
    });

    if (results.length === 0) {
      throw new Error('No results found - Google may be blocking requests or selectors need updating');
    }

    console.log(chalk.cyan(`📊 Parsed ${results.length} search results`));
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

    let output = chalk.blue.bold('\n🔍 Search Results (Direct Google):\n');
    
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
      throw new Error(`Failed to read content: ${error.message}`);
    }
  }

  async searchWithGoogleIt(query, maxResults) {
    try {
      const options = {
        query: query,
        limit: maxResults,
        'user-agent': this.userAgent,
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

  async scrapeGoogleWithGot(query, maxResults) {
    const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}&num=${maxResults}&hl=en`;
    
    console.log(chalk.gray(`🌐 Direct Google search: ${searchUrl}`));
    
    const response = await got(searchUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
        'Cache-Control': 'max-age=0'
      },
      timeout: {
        request: this.timeout
      },
      retry: {
        limit: 2,
        methods: ['GET']
      }
    });

    const { load } = await import('cheerio');
    const $ = load(response.body);
    const results = [];

    $('.g, .tF2Cxc').slice(0, maxResults).each((i, elem) => {
      const $elem = $(elem);
      
      const titleElem = $elem.find('h3').first();
      const linkElem = $elem.find('a[href]').first();
      const snippetElem = $elem.find('.VwiC3b, .s3v9rd, .yXK7lf').first();

      const title = titleElem.text().trim();
      let url = linkElem.attr('href') || '';
      const snippet = snippetElem.text().trim();

      if (url.startsWith('/url?q=')) {
        url = url.split('/url?q=')[1].split('&')[0];
        url = decodeURIComponent(url);
      }

      if (title && url && url.startsWith('http')) {
        results.push({
          title,
          url,
          snippet,
          source: 'Google'
        });
      }
    });

    if (results.length === 0) {
      throw new Error('No results found - Google may be blocking requests');
    }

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
        const sentences = extraction.content.split(/[.!?]+/).filter(s => s.trim().length > 20);
        return sentences.slice(0, 2).join('. ').slice(0, 300) + '...';
      }
      
      return null;
    } catch (error) {
      return null;
    }
  }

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