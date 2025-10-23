#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { NovaCodeCLI } from './cli.js';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const program = new Command();

program
  .name('nova')
  .description(chalk.blue('NovaCode - Claude & Copilot inspired AI pair programming'))
  .version('1.0.0');

program
  .option('-d, --dir <directory>', 'Working directory', process.cwd())
  .option('--auto-add', 'Automatically add files mentioned in chat (default: true)', true)
  .option('--no-auto-add', 'Disable automatic file adding')
  .option('-m, --model <model>', 'AI model to use', 'claude-3-5-sonnet-20241022')
  .option('-v, --verbose', 'Verbose output', false)
  .option('--search', 'Interactive file search mode', false)
  .option('--web-search', 'Enable web search capabilities', false)
  .option('--mcp-server', 'Start as MCP server', false)
  .action(async (options) => {
    try {
      console.log(chalk.blue.bold('🚀 NovaCode CLI'));
      console.log(chalk.gray(`Working directory: ${options.dir}`));
      
      const cli = new NovaCodeCLI(options);
      await cli.start();
    } catch (error) {
      console.error(chalk.red('Error:'), error.message);
      process.exit(1);
    }
  });

program
  .command('search')
  .description('Interactive file search and selection')
  .action(async () => {
    const { FileSearcher } = await import('./services/FileSearcher.js');
    const searcher = new FileSearcher(process.cwd());
    await searcher.interactive();
  });

program
  .command('init')
  .description('Initialize NovaCode in current directory')
  .action(async () => {
    const { ProjectInitializer } = await import('./services/ProjectInitializer.js');
    const initializer = new ProjectInitializer(process.cwd());
    await initializer.init();
  });

program
  .command('web-search <query>')
  .description('Search the web for information')
  .option('-n, --max-results <number>', 'Maximum results', '5')
  .option('-c, --code', 'Search for code examples')
  .option('-d, --docs', 'Search for documentation')
  .action(async (query, options) => {
    const { WebSearchService } = await import('./services/WebSearchService.js');
    const webSearch = new WebSearchService();
    
    let results;
    if (options.code) {
      results = await webSearch.searchCode(query, null, { maxResults: parseInt(options.maxResults) });
    } else if (options.docs) {
      results = await webSearch.searchDocs(query, null, { maxResults: parseInt(options.maxResults) });
    } else {
      results = await webSearch.search(query, { maxResults: parseInt(options.maxResults) });
    }
    
    console.log(webSearch.formatResults(results));
  });

program
  .command('github <action>')
  .description('GitHub operations (repos, prs, issues)')
  .option('-q, --query <query>', 'Search query')
  .option('-o, --owner <owner>', 'Repository owner')
  .option('-r, --repo <repo>', 'Repository name')
  .option('-n, --max-results <number>', 'Maximum results', '10')
  .action(async (action, options) => {
    const { GitHubService } = await import('./services/GitHubService.js');
    const github = new GitHubService();
    
    switch (action) {
      case 'repos':
        if (options.query) {
          const results = await github.searchRepositories(options.query, { 
            per_page: parseInt(options.maxResults) 
          });
          console.log(github.formatRepositories(results));
        } else {
          const results = await github.getCurrentUserRepos({ 
            per_page: parseInt(options.maxResults) 
          });
          console.log(github.formatRepositories(results));
        }
        break;
        
      case 'prs':
        if (options.owner && options.repo) {
          const results = await github.listPullRequests(options.owner, options.repo);
          console.log(github.formatPullRequests(results));
        } else {
          console.error(chalk.red('Owner and repo required for PR listing'));
        }
        break;
        
      case 'issues':
        if (options.owner && options.repo) {
          const results = await github.listIssues(options.owner, options.repo);
          console.log(github.formatIssues(results));
        } else {
          console.error(chalk.red('Owner and repo required for issue listing'));
        }
        break;
        
      default:
        console.error(chalk.red(`Unknown action: ${action}`));
    }
  });

program
  .command('mcp-server')
  .description('Start NovaCode as an MCP server')
  .action(async () => {
    const { MCPService } = await import('./services/MCPService.js');
    const mcp = new MCPService({ rootDir: process.cwd() });
    await mcp.start();
  });

// Handle unknown commands
program.on('command:*', () => {
  console.error(chalk.red(`Unknown command: ${program.args.join(' ')}`));
  console.log(chalk.yellow('Run "nova --help" for available commands'));
  process.exit(1);
});

program.parse();