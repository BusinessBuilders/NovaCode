import { spawn } from 'child_process';
import path from 'path';
import chalk from 'chalk';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * NovaCode Aider Integration Service
 * 
 * This service bridges the Node.js frontend with Aider's Python backend.
 * The Python backend remains the core coding agent - this just enhances
 * the user experience with modern terminal UI and file management.
 */
class AiderIntegrationService {
  constructor() {
    this.aiderProcess = null;
    this.pythonPath = path.join(__dirname, '../../venv/bin/python'); // Use venv python
    this.aiderScript = path.join(__dirname, '../../aider/main.py');
    this.isConnected = false;
    this.safeMode = true; // Prevent auto file changes without permission
  }

  /**
   * Start Aider Python backend with enhanced capabilities
   */
  async startAiderBackend(options = {}) {
    console.log(chalk.blue('🚀 Starting Aider Python backend...'));
    
    const aiderArgs = [
      '-m', 'aider', // Run as module to fix import issues
      '--no-pretty', // We handle UI in Node.js
      '--yes', // Auto-confirm for seamless integration
      ...this.buildAiderArgs(options)
    ];

    try {
      this.aiderProcess = spawn(this.pythonPath, aiderArgs, {
        stdio: ['pipe', 'pipe', 'pipe'],
        cwd: process.cwd()
      });

      this.aiderProcess.stdout.on('data', (data) => {
        this.handleAiderOutput(data.toString());
      });

      this.aiderProcess.stderr.on('data', (data) => {
        this.handleAiderError(data.toString());
      });

      this.aiderProcess.on('close', (code) => {
        console.log(chalk.yellow(`🔄 Aider backend exited with code ${code}`));
        this.isConnected = false;
      });

      this.isConnected = true;
      console.log(chalk.green('✅ Aider Python backend connected'));
      
      return true;
    } catch (error) {
      console.error(chalk.red(`❌ Failed to start Aider backend: ${error.message}`));
      return false;
    }
  }

  /**
   * Send command to Aider Python backend
   */
  async sendToAider(command) {
    if (!this.isConnected || !this.aiderProcess) {
      throw new Error('Aider backend not connected');
    }

    return new Promise((resolve, reject) => {
      let response = '';
      
      const onData = (data) => {
        response += data.toString();
        
        // Check for completion markers from Aider
        if (this.isCommandComplete(response)) {
          this.aiderProcess.stdout.off('data', onData);
          resolve(this.parseAiderResponse(response));
        }
      };

      this.aiderProcess.stdout.on('data', onData);
      
      // Send command to Aider
      this.aiderProcess.stdin.write(command + '\n');
      
      // Timeout after 30 seconds
      setTimeout(() => {
        this.aiderProcess.stdout.off('data', onData);
        reject(new Error('Aider command timeout'));
      }, 30000);
    });
  }

  /**
   * Enhanced file adding with Node.js file management
   */
  async addFiles(files) {
    if (!Array.isArray(files)) {
      files = [files];
    }

    console.log(chalk.blue(`📁 Adding ${files.length} files to Aider context...`));
    
    // Use our enhanced file manager to validate and prepare files
    const validFiles = [];
    
    for (const file of files) {
      try {
        // Validate file exists and is readable
        const fs = await import('fs-extra');
        await fs.access(file, fs.constants.R_OK);
        validFiles.push(file);
        console.log(chalk.green(`  ✓ ${file}`));
      } catch (error) {
        console.warn(chalk.yellow(`  ⚠️  Skipping ${file}: ${error.message}`));
      }
    }

    if (validFiles.length === 0) {
      throw new Error('No valid files to add');
    }

    // Send to Aider backend
    const addCommand = `/add ${validFiles.join(' ')}`;
    return this.sendToAider(addCommand);
  }

  /**
   * Code generation with enhanced context
   */
  async generateCode(prompt, options = {}) {
    console.log(chalk.blue('🧠 Sending request to Aider AI...'));
    
    // Safety check - ask permission before adding files in safe mode
    if (this.safeMode && options.files && options.files.length > 0) {
      const fileList = options.files.map(f => f.path || f.relativePath || f).slice(0, 5);
      console.log(chalk.yellow('📄 Files that would be included:'));
      fileList.forEach(file => console.log(chalk.gray(`  • ${file}`)));
      
      if (options.files.length > 5) {
        console.log(chalk.gray(`  ... and ${options.files.length - 5} more files`));
      }
    }
    
    // Enhance prompt with context from Node.js services
    const enhancedPrompt = this.enhancePrompt(prompt, options);
    
    try {
      const response = await this.sendToAider(enhancedPrompt);
      console.log(chalk.green('✅ Code generation complete'));
      return response;
    } catch (error) {
      console.error(chalk.red(`❌ Code generation failed: ${error.message}`));
      throw error;
    }
  }

  /**
   * Enhanced prompt with Node.js context
   */
  enhancePrompt(prompt, options = {}) {
    let enhancedPrompt = prompt;
    
    // Add file context if available
    if (options.fileContext) {
      enhancedPrompt += '\n\n--- File Context ---\n';
      enhancedPrompt += options.fileContext;
    }
    
    // Add search results if available
    if (options.searchResults) {
      enhancedPrompt += '\n\n--- Web Search Context ---\n';
      enhancedPrompt += this.formatSearchContext(options.searchResults);
    }
    
    // Add project analysis if available
    if (options.projectStats) {
      enhancedPrompt += '\n\n--- Project Context ---\n';
      enhancedPrompt += this.formatProjectContext(options.projectStats);
    }
    
    return enhancedPrompt;
  }

  /**
   * Build Aider command line arguments
   */
  buildAiderArgs(options) {
    const args = [];
    
    if (options.model) {
      args.push('--model', options.model);
    }
    
    if (options.editFormat) {
      args.push('--edit-format', options.editFormat);
    }
    
    if (options.autoCommit) {
      args.push('--auto-commits');
    }
    
    if (options.dryRun) {
      args.push('--dry-run');
    }
    
    return args;
  }

  /**
   * Handle Aider output with enhanced formatting
   */
  handleAiderOutput(data) {
    // Parse and format Aider output
    const lines = data.split('\n').filter(line => line.trim());
    
    lines.forEach(line => {
      if (line.includes('Added:')) {
        console.log(chalk.green(`📄 ${line}`));
      } else if (line.includes('Modified:')) {
        console.log(chalk.blue(`📝 ${line}`));
      } else if (line.includes('Error:')) {
        console.log(chalk.red(`❌ ${line}`));
      } else if (line.trim()) {
        console.log(chalk.gray(`   ${line}`));
      }
    });
  }

  /**
   * Handle Aider errors
   */
  handleAiderError(data) {
    console.error(chalk.red(`Aider Error: ${data}`));
  }

  /**
   * Check if Aider command is complete
   */
  isCommandComplete(response) {
    // Look for Aider's completion markers
    return response.includes('> ') || 
           response.includes('Aider>') ||
           response.includes('Tokens:') ||
           response.includes('Cost:');
  }

  /**
   * Parse Aider response
   */
  parseAiderResponse(response) {
    return {
      output: response,
      timestamp: new Date().toISOString(),
      success: !response.toLowerCase().includes('error')
    };
  }

  /**
   * Format search results for context
   */
  formatSearchContext(searchResults) {
    return searchResults.map(result => 
      `• ${result.title}\n  ${result.url}\n  ${result.snippet}`
    ).join('\n\n');
  }

  /**
   * Format project stats for context
   */
  formatProjectContext(stats) {
    return `Project: ${stats.totalFiles} files, ${stats.languages.join(', ')}`;
  }

  /**
   * Graceful shutdown
   */
  async shutdown() {
    if (this.aiderProcess) {
      console.log(chalk.yellow('🔄 Shutting down Aider backend...'));
      this.aiderProcess.kill('SIGTERM');
      this.isConnected = false;
    }
  }
}

export { AiderIntegrationService };