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

      if (results && results.length > 0) {
        console.log(chalk.green(`✓ Found ${results.length} results`));
        results.forEach((result, i) => {
          console.log(chalk.cyan(`\n${i+1}. ${result.title}`));
          console.log(chalk.blue(`   ${result.url}`));
          if (result.snippet) {
            console.log(chalk.gray(`   ${result.snippet.slice(0, 200)}...`));
          }
        });
      } else {
        console.log(chalk.yellow('No results found'));
      }
    }

  } catch (error) {
    console.error(chalk.red(`❌ Search failed: ${error.message}`));
  } finally {
    await searchService.close();
  }
}

// Run the search
searchClaudeCodeNpmFiles().catch(console.error);
