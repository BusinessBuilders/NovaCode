import chalk from 'chalk';
import { execa } from 'execa';
import { FileManager } from './services/FileManager.js';
import { AiderBridge } from './services/AiderBridge.js';
import { TerminalUI } from './components/TerminalUI.js';
import { AutoCompleter } from './services/AutoCompleter.js';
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
      ...options
    };

    this.fileManager = new FileManager(this.options.dir);
    this.aiderBridge = new AiderBridge(this.options);
    this.terminalUI = new TerminalUI();
    this.autoCompleter = new AutoCompleter(this.fileManager);
    
    this.currentFiles = new Set();
    this.isRunning = true;
  }

  async start() {
    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.blue.bold('  NovaCode - AI Pair Programming'));
    console.log(chalk.gray(`  Enhanced with Claude & Copilot features`));
    console.log(chalk.cyan('━'.repeat(60)));
    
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

        if (this.handleCommands(userInput)) {
          continue;
        }

        // Auto-detect and add files mentioned in input
        if (this.options.autoAdd) {
          await this.autoAddMentionedFiles(userInput);
        }

        // Send to Aider backend
        const response = await this.aiderBridge.sendMessage(userInput, Array.from(this.currentFiles));
        
        // Display response with syntax highlighting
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

  handleCommands(input) {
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
          this.interactiveFileSearch();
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
          
        default:
          console.log(chalk.red(`Unknown command: /${command}`));
          this.showHelp();
          return true;
      }
    }
    return false;
  }

  async autoAddMentionedFiles(input) {
    const mentionedFiles = await this.fileManager.findMentionedFiles(input);
    
    for (const file of mentionedFiles) {
      if (!this.currentFiles.has(file)) {
        this.currentFiles.add(file);
        console.log(chalk.green(`✓ Auto-added ${file}`));
      }
    }
  }

  displayResponse(response) {
    console.log(chalk.cyan('\n📝 Response:'));
    console.log(response);
    console.log();
  }

  showHelp() {
    console.log(chalk.blue('\n🔧 NovaCode Commands:'));
    console.log(chalk.gray('  /help     - Show this help'));
    console.log(chalk.gray('  /files    - Show current files in context'));
    console.log(chalk.gray('  /search   - Interactive file search'));
    console.log(chalk.gray('  /add <file> - Add file to context'));
    console.log(chalk.gray('  /remove <file> - Remove file from context'));
    console.log(chalk.gray('  /exit     - Exit NovaCode'));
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
}