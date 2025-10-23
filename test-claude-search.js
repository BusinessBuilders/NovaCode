import { EnhancedWebSearchService } from './src/services/EnhancedWebSearchService.js';
import chalk from 'chalk';

async function searchClaudeCodeNpmFiles() {
  const searchService = new EnhancedWebSearchService({
    maxResults: 10,
    timeout: 15000
  });

  try {
    console.log(chalk.blue('🔍 Searching for Claude Code npm dependencies...'));
    
    // Search for Claude Code package.json and npm dependencies
    const queries = [
      'Claude Code package.json dependencies npm',
      'Claude Code npm modules dependencies list',
      'Claude Code project dependencies package.json site:github.com',
      'Anthropic Claude Code npm packages used'
    ];

    for (const query of queries) {
      console.log(chalk.cyan(`\nSearching: "${query}"`));
      
      const results = await searchService.search(query, {
        maxResults: 5,
        readFullContent: true,
        filterDomains: ['github.com', 'npmjs.com', 'stackoverflow.com']
      });

      console.log(searchService.formatResults(results, {
        showFullContent: true,
        maxSnippetLength: 200
      }));
    }

  } catch (error) {
    console.error(chalk.red(`❌ Search failed: ${error.message}`));
  } finally {
    await searchService.close();
  }
}

// Run the search
searchClaudeCodeNpmFiles().catch(console.error);
