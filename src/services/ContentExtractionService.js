import axios from 'axios';
import * as cheerio from 'cheerio';
import { JSDOM } from 'jsdom';
import { Readability } from '@mozilla/readability';
import metascraper from 'metascraper';
import metascraperDescription from 'metascraper-description';
import metascraperReadability from 'metascraper-readability';
import TurndownService from 'turndown';
import { webkit } from 'playwright';
import chalk from 'chalk';

export class ContentExtractionService {
  constructor(options = {}) {
    this.timeout = options.timeout || 15000;
    this.maxContentLength = options.maxContentLength || 50000;
    this.userAgent = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
    
    // Initialize metascraper with same plugins as Claude Code
    this.metascraper = metascraper([
      metascraperDescription(),
      metascraperReadability()
    ]);
    
    // Initialize Turndown for HTML to Markdown conversion (like Claude Code)
    this.turndownService = new TurndownService({
      headingStyle: 'atx',
      codeBlockStyle: 'fenced'
    });
    
    this.browser = null;
  }

  async extractContent(url, options = {}) {
    const { 
      usePlaywright = false,
      includeMetadata = true,
      format = 'markdown' // 'markdown', 'text', 'html'
    } = options;

    try {
      console.log(chalk.blue(`📄 Extracting content from: ${url}`));
      
      let content, metadata = {};
      
      if (usePlaywright) {
        // Use Playwright for JavaScript-heavy sites (like Copilot CLI does)
        const result = await this.extractWithPlaywright(url);
        content = result.content;
        metadata = result.metadata;
      } else {
        // Use HTTP + readability for faster extraction (like Claude Code)
        const result = await this.extractWithReadability(url);
        content = result.content;
        metadata = result.metadata;
      }

      // Get additional metadata using metascraper
      if (includeMetadata) {
        try {
          const response = await axios.get(url, {
            headers: { 'User-Agent': this.userAgent },
            timeout: this.timeout
          });
          
          const additionalMetadata = await this.metascraper({
            html: response.data,
            url
          });
          
          metadata = { ...metadata, ...additionalMetadata };
        } catch (error) {
          console.warn(chalk.yellow(`⚠️  Failed to extract metadata: ${error.message}`));
        }
      }

      // Format content based on requested format
      let formattedContent = content;
      if (format === 'markdown' && content) {
        formattedContent = this.convertToMarkdown(content);
      } else if (format === 'text' && content) {
        formattedContent = this.convertToText(content);
      }

      console.log(chalk.green(`✓ Extracted ${formattedContent?.length || 0} characters`));
      
      return {
        url,
        content: formattedContent,
        metadata,
        extractedAt: new Date().toISOString(),
        method: usePlaywright ? 'playwright' : 'readability'
      };

    } catch (error) {
      console.error(chalk.red(`❌ Content extraction failed: ${error.message}`));
      return {
        url,
        content: null,
        metadata: {},
        error: error.message,
        extractedAt: new Date().toISOString()
      };
    }
  }

  async extractWithReadability(url) {
    // Mozilla Readability extraction (same as Firefox Reader View)
    const response = await axios.get(url, {
      headers: { 
        'User-Agent': this.userAgent,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Accept-Encoding': 'gzip, deflate',
        'Connection': 'keep-alive',
      },
      timeout: this.timeout,
      maxContentLength: this.maxContentLength
    });

    const dom = new JSDOM(response.data, { url });
    const reader = new Readability(dom.window.document);
    const article = reader.parse();

    if (!article) {
      throw new Error('Failed to extract readable content');
    }

    return {
      content: article.content,
      metadata: {
        title: article.title,
        byline: article.byline,
        excerpt: article.excerpt,
        siteName: article.siteName,
        publishedTime: article.publishedTime,
        length: article.length,
        textContent: article.textContent?.slice(0, 1000) + '...'
      }
    };
  }

  async extractWithPlaywright(url) {
    // Playwright extraction for dynamic content (like Copilot CLI uses)
    if (!this.browser) {
      this.browser = await webkit.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });
    }

    const context = await this.browser.newContext({
      userAgent: this.userAgent,
      viewport: { width: 1280, height: 720 }
    });

    const page = await context.newPage();
    
    try {
      await page.goto(url, { 
        waitUntil: 'networkidle',
        timeout: this.timeout 
      });

      // Wait for content to load
      await page.waitForTimeout(2000);

      // Extract content using Readability in the browser
      const result = await page.evaluate(() => {
        // Import Readability into the page context
        const script = document.createElement('script');
        script.textContent = `
          ${require('@mozilla/readability/Readability.js')}
        `;
        document.head.appendChild(script);

        const reader = new window.Readability(document);
        const article = reader.parse();
        
        return {
          content: article?.content || '',
          metadata: {
            title: article?.title || document.title,
            byline: article?.byline || '',
            excerpt: article?.excerpt || '',
            length: article?.length || 0,
            textContent: article?.textContent?.slice(0, 1000) + '...' || ''
          }
        };
      });

      return result;

    } finally {
      await context.close();
    }
  }

  convertToMarkdown(htmlContent) {
    if (!htmlContent) return '';
    
    try {
      // Use Turndown to convert HTML to Markdown (same as Claude Code)
      return this.turndownService.turndown(htmlContent);
    } catch (error) {
      console.warn(chalk.yellow(`⚠️  Markdown conversion failed: ${error.message}`));
      return this.convertToText(htmlContent);
    }
  }

  convertToText(htmlContent) {
    if (!htmlContent) return '';
    
    try {
      const $ = cheerio.load(htmlContent);
      
      // Remove unwanted elements
      $('script, style, nav, footer, aside, .ad, .advertisement').remove();
      
      // Extract clean text
      return $.text()
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, this.maxContentLength);
        
    } catch (error) {
      console.warn(chalk.yellow(`⚠️  Text conversion failed: ${error.message}`));
      return '';
    }
  }

  async extractMultipleUrls(urls, options = {}) {
    const { concurrency = 3 } = options;
    
    console.log(chalk.blue(`📄 Extracting content from ${urls.length} URLs...`));
    
    const results = [];
    
    // Process in batches to avoid overwhelming servers
    for (let i = 0; i < urls.length; i += concurrency) {
      const batch = urls.slice(i, i + concurrency);
      
      const batchPromises = batch.map(url => 
        this.extractContent(url, options).catch(error => ({
          url,
          content: null,
          metadata: {},
          error: error.message,
          extractedAt: new Date().toISOString()
        }))
      );
      
      const batchResults = await Promise.all(batchPromises);
      results.push(...batchResults);
      
      // Small delay between batches
      if (i + concurrency < urls.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    const successful = results.filter(r => r.content);
    console.log(chalk.green(`✓ Successfully extracted ${successful.length}/${urls.length} pages`));
    
    return results;
  }

  formatExtractedContent(extraction, options = {}) {
    const { 
      includeMetadata = true,
      maxContentLength = 2000,
      showSource = true 
    } = options;
    
    if (!extraction || !extraction.content) {
      return chalk.yellow('No content extracted');
    }

    let output = '';
    
    if (showSource) {
      output += chalk.blue.bold(`\n📄 Content from: ${extraction.url}\n`);
    }
    
    if (includeMetadata && extraction.metadata.title) {
      output += chalk.cyan.bold(`Title: ${extraction.metadata.title}\n`);
    }
    
    if (includeMetadata && extraction.metadata.byline) {
      output += chalk.gray(`Author: ${extraction.metadata.byline}\n`);
    }
    
    if (includeMetadata && extraction.metadata.excerpt) {
      output += chalk.gray(`Summary: ${extraction.metadata.excerpt}\n`);
    }
    
    output += chalk.blue('─'.repeat(60)) + '\n';
    
    // Truncate content if too long
    let content = extraction.content;
    if (content.length > maxContentLength) {
      content = content.slice(0, maxContentLength) + '\n\n' + chalk.gray('[Content truncated...]');
    }
    
    output += content;
    output += '\n' + chalk.blue('─'.repeat(60));
    
    if (includeMetadata) {
      output += chalk.gray(`\nExtracted: ${new Date(extraction.extractedAt).toLocaleString()}`);
      output += chalk.gray(` | Method: ${extraction.method}`);
      output += chalk.gray(` | Length: ${extraction.content.length} chars`);
    }
    
    return output;
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  // Helper method to determine if Playwright is needed
  shouldUsePlaywright(url) {
    // Use Playwright for known JavaScript-heavy sites
    const jsHeavySites = [
      'twitter.com', 'x.com',
      'facebook.com',
      'instagram.com', 
      'linkedin.com',
      'medium.com',
      'dev.to',
      'stackoverflow.com'
    ];
    
    return jsHeavySites.some(site => url.includes(site));
  }
}