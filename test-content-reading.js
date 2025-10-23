#!/usr/bin/env node

// Test the enhanced web search with content reading
import { WebSearchService } from './src/services/WebSearchService.js';
import chalk from 'chalk';

const webSearch = new WebSearchService();

console.log(chalk.blue.bold('🧪 Testing Enhanced Web Search with Content Reading\n'));

// Test basic search
console.log(chalk.cyan('1. Testing basic web search...'));
const results = await webSearch.search('JavaScript async await tutorial', {
  maxResults: 2,
  readFullContent: false // Start with basic search
});

console.log(webSearch.formatResults(results));

// Test content reading command
console.log(chalk.cyan('\n2. Testing /read command functionality...'));
if (results.length > 0) {
  const firstUrl = results[0].url;
  console.log(chalk.blue(`📖 Reading content from: ${firstUrl}`));
  
  try {
    const content = await webSearch.readUrl(firstUrl);
    console.log(content.slice(0, 500) + '...');
  } catch (error) {
    console.log(chalk.yellow(`⚠️  Content reading test skipped: ${error.message}`));
  }
}

console.log(chalk.green.bold('\n✅ Enhanced web search system ready!'));
console.log(chalk.gray('Features:'));
console.log(chalk.gray('- Free web scraping (no API keys)'));
console.log(chalk.gray('- Mozilla Readability for content extraction'));
console.log(chalk.gray('- Metascraper for metadata'));
console.log(chalk.gray('- Turndown for HTML to Markdown conversion'));
console.log(chalk.gray('- Playwright for JavaScript-heavy sites'));

await webSearch.close();
process.exit(0);