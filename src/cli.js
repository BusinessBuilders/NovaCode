import chalk from 'chalk';
import { execa } from 'execa';
import { FileManager } from './services/FileManager.js';
import { AiderBridge } from './services/AiderBridge.js';
import { TerminalUI } from './components/TerminalUI.js';
import { AutoCompleter } from './services/AutoCompleter.js';
import { WebSearchService } from './services/WebSearchService.js';
import { EnhancedWebSearchService } from './services/EnhancedWebSearchService.js';
import { TerminalUIService } from './services/TerminalUIService.js';
import { GitHubService } from './services/GitHubService.js';
import { MCPService } from './services/MCPService.js';
import { IntentDetector } from './services/IntentDetector.js';
import path from 'path';
import fs from 'fs/promises';

export class NovaCodeCLI {
  constructor(options = {}) {
    this.options = {
      dir: process.cwd(),
      autoAdd: true,
      model: 'claude-3-5-sonnet-20241022',
      verbose: false,
      search: false,
      webSearch: false,
      mcpServer: false,
      ...options
    };

    this.fileManager = new FileManager(this.options.dir);
    this.aiderBridge = new AiderBridge(this.options);
    this.terminalUI = new TerminalUI();
    this.autoCompleter = new AutoCompleter(this.fileManager);
    
    // Enhanced services with professional libraries
    this.webSearch = new EnhancedWebSearchService(); // Uses google-it, got, crawlee
    this.ui = new TerminalUIService(); // Beautiful terminal UI with boxen, tables, figlet
    this.githubService = new GitHubService();
    this.mcpService = this.options.mcpServer ? new MCPService({ rootDir: this.options.dir }) : null;
    this.intentDetector = new IntentDetector();
    
    this.currentFiles = new Set();
    this.isRunning = true;
  }

  async start() {
    // Show beautiful welcome banner
    const banner = await this.ui.createWelcomeBanner();
    console.log(banner);

    // Show initial status
    const statusBox = this.ui.createInfoBox(
      '🚀 Ready for AI Pair Programming',
      '• Auto-file access enabled\n• Enhanced web search ready\n• GitHub integration active\n• Content reading available\n\nType your request or /help for commands',
      'feature'
    );
    console.log(statusBox);
    
    // Auto-scan current directory for files
    if (this.options.autoAdd) {
      await this.autoDetectFiles();
    }

    // Interactive file search if requested
    if (this.options.search) {
      await this.interactiveFileSearch();
    }

    // Start the main chat loop
    await this.chatLoop();
  }

  async autoDetectFiles() {
    console.log(chalk.yellow('🔍 Auto-detecting project files...'));
    
    const files = await this.fileManager.getRelevantFiles();
    const importantFiles = this.fileManager.prioritizeFiles(files);
    
    // Auto-add top priority files
    for (const file of importantFiles.slice(0, 10)) {
      this.currentFiles.add(file);
      console.log(chalk.green(`✓ Added ${file}`));
    }
    
    if (importantFiles.length > 10) {
      console.log(chalk.gray(`... and ${importantFiles.length - 10} more files available`));
    }
  }

  async interactiveFileSearch() {
    const { select, checkbox } = await import('@inquirer/prompts');
    
    const allFiles = await this.fileManager.getAllFiles();
    const choices = allFiles.map(file => ({
      name: file,
      value: file,
      checked: this.currentFiles.has(file)
    }));

    const selectedFiles = await checkbox({
      message: 'Select files to include in context:',
      choices,
      pageSize: 15,
    });

    this.currentFiles = new Set(selectedFiles);
    console.log(chalk.green(`Selected ${selectedFiles.length} files`));
  }

  async chatLoop() {
    const { input } = await import('@inquirer/prompts');
    
    console.log(chalk.green('\n💬 Ready to chat! (Type "exit" to quit, "/help" for commands)'));
    console.log(chalk.gray('Files are automatically added when mentioned in conversation.'));
    
    while (this.isRunning) {
      try {
        const userInput = await input({
          message: chalk.blue('nova>'),
        });

        if (await this.handleCommands(userInput)) {
          continue;
        }

        // Auto-detect intent and handle accordingly
        const intent = this.intentDetector.detectIntent(userInput);
        
        if (await this.handleIntent(intent)) {
          continue;
        }

        // Auto-detect and add files mentioned in input
        if (this.options.autoAdd) {
          await this.autoAddMentionedFiles(userInput);
        }

        // Send to Aider backend
        console.log(chalk.gray('🤖 Processing with Aider backend...'));
        const response = await this.aiderBridge.sendMessage(userInput, Array.from(this.currentFiles));
        
        // Display response
        console.log(chalk.cyan('🧠 Sending request to Aider AI...'));
        this.displayResponse(response);

      } catch (error) {
        if (error.name === 'ExitPromptError') {
          break;
        }
        console.error(chalk.red('Error:'), error.message);
      }
    }

    console.log(chalk.yellow('👋 Goodbye!'));
  }

  async handleCommands(input) {
    if (input.startsWith('/')) {
      const [command, ...args] = input.slice(1).split(' ');
      
      switch (command) {
        case 'exit':
        case 'quit':
          this.isRunning = false;
          return true;
          
        case 'help':
          this.showHelp();
          return true;
          
        case 'files':
          this.showCurrentFiles();
          return true;
          
        case 'search':
          await this.interactiveFileSearch();
          return true;
          
        case 'add':
          if (args.length > 0) {
            this.addFile(args[0]);
          }
          return true;
          
        case 'remove':
          if (args.length > 0) {
            this.removeFile(args[0]);
          }
          return true;
          
        case 'web':
        case 'websearch':
          if (args.length > 0) {
            await this.handleWebSearch(args.join(' '));
          } else {
            console.log(chalk.red('Usage: /web <search query>'));
          }
          return true;
          
        case 'code':
          if (args.length > 0) {
            await this.handleCodeSearch(args.join(' '));
          } else {
            console.log(chalk.red('Usage: /code <search query>'));
          }
          return true;
          
        case 'docs':
          if (args.length > 0) {
            await this.handleDocsSearch(args.join(' '));
          } else {
            console.log(chalk.red('Usage: /docs <search query>'));
          }
          return true;
          
        case 'gh':
        case 'github':
          if (args.length >= 2) {
            await this.handleGitHub(args[0], args.slice(1));
          } else {
            console.log(chalk.red('Usage: /github <action> <args>'));
            console.log(chalk.gray('Actions: repos, prs, issues, search'));
          }
          return true;

        case 'read':
          if (args.length > 0) {
            await this.handleReadUrl(args[0]);
          } else {
            console.log(chalk.red('Usage: /read <url>'));
          }
          return true;
          
        default:
          console.log(chalk.red(`Unknown command: /${command}`));
          this.showHelp();
          return true;
      }
    }
    return false;
  }

  async autoAddMentionedFiles(input) {
    // Claude Code style auto-discovery
    console.log(chalk.gray('🔍 Finding relevant files for context: ') + chalk.white(`"${input}"`));
    
    const relevantFiles = await this.fileManager.findRelevantFiles(input);
    const addedFiles = [];
    
    for (const file of relevantFiles.slice(0, 20)) { // Limit to 20 most relevant
      if (!this.currentFiles.has(file)) {
        this.currentFiles.add(file);
        addedFiles.push(file);
      }
    }
    
    if (addedFiles.length > 0) {
      console.log(chalk.green(`✓ Found ${addedFiles.length} relevant files`));
      if (this.options.verbose) {
        addedFiles.forEach(file => {
          console.log(chalk.gray(`   ✅ ${path.relative(this.options.dir, file)}`));
        });
      }
    } else {
      console.log(chalk.yellow('✓ No new relevant files found'));
    }
  }

  displayResponse(response) {
    console.log(chalk.cyan('\n📝 Response:'));
    console.log(response);
    console.log();
  }

  showHelp() {
    console.log(chalk.blue('\n🔧 NovaCode Commands:'));
    console.log(chalk.gray('  /help          - Show this help'));
    console.log(chalk.gray('  /files         - Show current files in context'));
    console.log(chalk.gray('  /search        - Interactive file search'));
    console.log(chalk.gray('  /add <file>    - Add file to context'));
    console.log(chalk.gray('  /remove <file> - Remove file from context'));
    console.log(chalk.blue('\n🌐 Web & Search Commands:'));
    console.log(chalk.gray('  /web <query>   - Search the web'));
    console.log(chalk.gray('  /code <query>  - Search for code examples'));
    console.log(chalk.gray('  /docs <query>  - Search documentation'));
    console.log(chalk.gray('  /read <url>    - Read full content from URL'));
    console.log(chalk.blue('\n🐙 GitHub Commands:'));
    console.log(chalk.gray('  /github repos <query>     - Search repositories'));
    console.log(chalk.gray('  /github prs <owner/repo>  - List pull requests'));
    console.log(chalk.gray('  /github issues <owner/repo> - List issues'));
    console.log(chalk.blue('\n⚙️  System Commands:'));
    console.log(chalk.gray('  /exit          - Exit NovaCode'));
    console.log();
  }

  showCurrentFiles() {
    console.log(chalk.blue('\n📁 Current Files:'));
    if (this.currentFiles.size === 0) {
      console.log(chalk.gray('  No files in context'));
    } else {
      for (const file of this.currentFiles) {
        console.log(chalk.green(`  ✓ ${file}`));
      }
    }
    console.log();
  }

  addFile(filename) {
    this.currentFiles.add(filename);
    console.log(chalk.green(`✓ Added ${filename}`));
  }

  removeFile(filename) {
    this.currentFiles.delete(filename);
    console.log(chalk.yellow(`✗ Removed ${filename}`));
  }

  async handleWebSearch(query) {
    console.log(chalk.blue(`🔍 Searching web: "${query}"`));
    try {
      const results = await this.webSearch.search(query, { maxResults: 5 });
      console.log(this.webSearch.formatResults(results));
    } catch (error) {
      console.error(chalk.red(`Web search error: ${error.message}`));
    }
  }

  async handleCodeSearch(query) {
    console.log(chalk.blue(`💻 Searching code: "${query}"`));
    try {
      const results = await this.webSearch.searchCode(query, null, { maxResults: 5 });
      console.log(this.webSearch.formatResults(results));
    } catch (error) {
      console.error(chalk.red(`Code search error: ${error.message}`));
    }
  }

  async handleDocsSearch(query) {
    console.log(chalk.blue(`📚 Searching docs: "${query}"`));
    try {
      const results = await this.webSearch.searchDocs(query, null, { maxResults: 5 });
      console.log(this.webSearch.formatResults(results));
    } catch (error) {
      console.error(chalk.red(`Documentation search error: ${error.message}`));
    }
  }

  async handleGitHub(action, args) {
    try {
      switch (action) {
        case 'repos':
          if (args.length > 0) {
            const query = args.join(' ');
            console.log(chalk.blue(`🔍 Searching GitHub repos: "${query}"`));
            const results = await this.githubService.searchRepositories(query, { per_page: 5 });
            console.log(this.githubService.formatRepositories(results));
          } else {
            console.log(chalk.blue('📦 Your repositories:'));
            const results = await this.githubService.getCurrentUserRepos({ per_page: 10 });
            console.log(this.githubService.formatRepositories(results));
          }
          break;
          
        case 'prs':
          if (args.length >= 1) {
            const [ownerRepo] = args;
            const [owner, repo] = ownerRepo.split('/');
            if (owner && repo) {
              console.log(chalk.blue(`🔀 Pull requests for ${owner}/${repo}:`));
              const results = await this.githubService.listPullRequests(owner, repo);
              console.log(this.githubService.formatPullRequests(results));
            } else {
              console.log(chalk.red('Usage: /github prs <owner/repo>'));
            }
          }
          break;
          
        case 'issues':
          if (args.length >= 1) {
            const [ownerRepo] = args;
            const [owner, repo] = ownerRepo.split('/');
            if (owner && repo) {
              console.log(chalk.blue(`🐛 Issues for ${owner}/${repo}:`));
              const results = await this.githubService.listIssues(owner, repo);
              console.log(this.githubService.formatIssues(results));
            } else {
              console.log(chalk.red('Usage: /github issues <owner/repo>'));
            }
          }
          break;
          
        case 'search':
          if (args.length > 0) {
            const query = args.join(' ');
            console.log(chalk.blue(`🔍 Searching GitHub code: "${query}"`));
            const results = await this.githubService.searchCode(query, { per_page: 5 });
            console.log('Search results:', results);
          }
          break;
          
        default:
          console.log(chalk.red(`Unknown GitHub action: ${action}`));
          console.log(chalk.gray('Available actions: repos, prs, issues, search'));
      }
    } catch (error) {
      console.error(chalk.red(`GitHub error: ${error.message}`));
    }
  }

  async handleIntent(intent) {
    const response = this.intentDetector.formatIntentResponse(intent);
    if (response) {
      console.log(chalk.cyan(response));
    }

    try {
      switch (intent.type) {
        case 'web_search':
          const webResults = await this.webSearch.search(intent.query, { 
            maxResults: 3,
            readFullContent: true  // Read full content with enhanced search
          });
          console.log(this.webSearch.formatResults(webResults, { showFullContent: true }));
          return true;

        case 'code_search':
          const codeResults = await this.webSearch.searchCode(intent.query, null, { 
            maxResults: 3,
            readFullContent: true  // Read actual code examples
          });
          console.log(this.webSearch.formatResults(codeResults, { showFullContent: true }));
          return true;

        case 'docs_search':
          const docsResults = await this.webSearch.searchDocs(intent.query, null, { 
            maxResults: 3,
            readFullContent: true  // Read full documentation
          });
          console.log(this.webSearch.formatResults(docsResults, { showFullContent: true }));
          return true;

        case 'github':
          await this.handleGitHubIntent(intent);
          return true;

        case 'file':
          await this.handleFileIntent(intent);
          return true;

        case 'command_execution':
          await this.handleCommandIntent(intent);
          return true;

        case 'conversation':
          // Let it fall through to normal aider processing
          return false;

        default:
          return false;
      }
    } catch (error) {
      console.error(chalk.red(`Intent handling error: ${error.message}`));
      return false;
    }
  }

  async handleGitHubIntent(intent) {
    switch (intent.action) {
      case 'search_repos':
        const results = await this.githubService.searchRepositories(intent.query, { per_page: 5 });
        console.log(this.githubService.formatRepositories(results));
        break;
      case 'list_prs':
        console.log(chalk.yellow('Please specify repository: /github prs <owner/repo>'));
        break;
      case 'list_issues':
        console.log(chalk.yellow('Please specify repository: /github issues <owner/repo>'));
        break;
      default:
        const repos = await this.githubService.searchRepositories(intent.query, { per_page: 5 });
        console.log(this.githubService.formatRepositories(repos));
    }
  }

  async handleFileIntent(intent) {
    try {
      if (await this.fileManager.exists(intent.target)) {
        this.addFile(intent.target);
        console.log(chalk.green(`📁 Added ${intent.target} to context for analysis`));
      } else {
        console.log(chalk.yellow(`File not found: ${intent.target}`));
      }
    } catch (error) {
      console.error(chalk.red(`File error: ${error.message}`));
    }
  }

  async handleCommandIntent(intent) {
    console.log(chalk.yellow(`⚡ Would execute: ${intent.command}`));
    console.log(chalk.gray('Command execution disabled for safety. Use /help for available commands.'));
  }

  async handleReadUrl(url) {
    try {
      console.log(chalk.blue(`📖 Reading content from: ${url}`));
      const content = await this.webSearch.readUrl(url);
      console.log(content);
    } catch (error) {
      console.error(chalk.red(`Read error: ${error.message}`));
    }
  }
}