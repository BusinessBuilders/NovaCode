import { execa } from 'execa';
import path from 'path';
import fs from 'fs/promises';
import chalk from 'chalk';

export class AiderBridge {
  constructor(options = {}) {
    this.options = options;
    this.pythonPath = this.findPythonPath();
    this.aiderPath = path.resolve(options.dir || process.cwd());
    
    // Check if we're in the aider directory
    this.isAiderRepo = this.aiderPath.includes('aider') || 
                      this.aiderPath.includes('NovaCode');
  }

  findPythonPath() {
    // Try common Python paths
    const pythonPaths = ['python3', 'python', '/opt/homebrew/bin/python3'];
    
    for (const pythonPath of pythonPaths) {
      try {
        // This is a sync check, we'll validate async later
        return pythonPath;
      } catch {
        continue;
      }
    }
    
    return 'python3'; // Default fallback
  }

  async validateSetup() {
    try {
      // Check if Python is available
      await execa(this.pythonPath, ['--version']);
      
      // Check if we can import aider
      if (this.isAiderRepo) {
        // We're in the aider dev environment
        const result = await execa(this.pythonPath, ['-c', 'import sys; sys.path.insert(0, "."); import aider; print("OK")'], {
          cwd: this.aiderPath
        });
        return result.stdout.trim() === 'OK';
      } else {
        // Try to import installed aider
        const result = await execa(this.pythonPath, ['-c', 'import aider; print("OK")']);
        return result.stdout.trim() === 'OK';
      }
    } catch (error) {
      console.log(chalk.yellow('⚠️  Aider Python backend not found. Installing...'));
      return false;
    }
  }

  async sendMessage(userInput, contextFiles = []) {
    try {
      if (!await this.validateSetup()) {
        throw new Error('Aider backend not available. Please install aider first.');
      }

      // Use virtual environment python if available
      const pythonCmd = this.isAiderRepo ? 
        path.join(this.aiderPath, 'venv', 'bin', 'python') : 
        this.pythonPath;

      // Prepare the aider command
      const aiderArgs = [
        '-m', 'aider.main',
        '--model', this.options.model || 'claude-3-5-sonnet-20241022',
        '--yes-always',
        '--no-show-model-warnings'
      ];

      // Add context files if they exist and are valid
      const validFiles = [];
      for (const file of contextFiles) {
        if (typeof file === 'string' && file.trim()) {
          const fullPath = path.isAbsolute(file) ? file : path.join(this.aiderPath, file);
          try {
            await fs.access(fullPath);
            validFiles.push(fullPath);
          } catch {
            // File doesn't exist, skip it
          }
        }
      }

      if (validFiles.length > 0) {
        aiderArgs.push(...validFiles);
      }

      // Add the message
      aiderArgs.push('--message', userInput);

      if (this.options.verbose) {
        console.log(chalk.gray(`Running: ${this.pythonPath} ${aiderArgs.join(' ')}`));
      }

      // Execute aider
      const result = await execa(pythonCmd, aiderArgs, {
        cwd: this.aiderPath,
        stdio: 'pipe',
        timeout: 120000, // 2 minute timeout
        env: { 
          ...process.env,
          PYTHONPATH: this.aiderPath
        }
      });

      return this.formatAiderOutput(result.stdout);

    } catch (error) {
      if (error.timedOut) {
        return chalk.red('❌ Request timed out. The operation took too long.');
      }
      
      // Check for common error patterns
      if (error.message.includes('API key')) {
        return chalk.red('❌ API key error. Please check your API configuration.');
      }
      
      if (error.message.includes('rate limit')) {
        return chalk.yellow('⚠️  Rate limit reached. Please wait and try again.');
      }

      return chalk.red(`❌ Error: ${error.message}`);
    }
  }

  formatAiderOutput(output) {
    // Clean up aider's output for better display
    let formatted = output;
    
    // Remove ANSI codes if any
    formatted = formatted.replace(/\x1b\[[0-9;]*m/g, '');
    
    // Split into lines for processing
    const lines = formatted.split('\n');
    const cleanedLines = [];
    
    for (const line of lines) {
      // Skip empty lines and common aider noise
      if (!line.trim()) continue;
      if (line.includes('Aider v')) continue;
      if (line.includes('Model:')) continue;
      if (line.includes('Git repo:')) continue;
      if (line.includes('Use /help')) continue;
      
      // Highlight important messages
      if (line.includes('Added') || line.includes('Created')) {
        cleanedLines.push(chalk.green(line));
      } else if (line.includes('Error') || line.includes('Failed')) {
        cleanedLines.push(chalk.red(line));
      } else if (line.includes('Warning')) {
        cleanedLines.push(chalk.yellow(line));
      } else {
        cleanedLines.push(line);
      }
    }
    
    return cleanedLines.join('\n') || chalk.gray('✓ Operation completed successfully');
  }

  async runAiderInteractive(contextFiles = []) {
    // For cases where we want to drop into full aider mode
    try {
      const aiderArgs = ['-m', 'aider.main', '--auto-add'];
      
      if (contextFiles.length > 0) {
        contextFiles.forEach(file => aiderArgs.push(file));
      }

      // Run in interactive mode
      const subprocess = execa(this.pythonPath, aiderArgs, {
        cwd: this.aiderPath,
        stdio: 'inherit', // Pass through stdin/stdout
      });

      return subprocess;
    } catch (error) {
      throw new Error(`Failed to start interactive aider: ${error.message}`);
    }
  }

  async getAiderVersion() {
    try {
      const result = await execa(this.pythonPath, ['-c', 'import aider; print(aider.__version__)'], {
        cwd: this.aiderPath
      });
      return result.stdout.trim();
    } catch {
      return 'unknown';
    }
  }

  async installAider() {
    console.log(chalk.blue('📦 Installing Aider...'));
    
    try {
      if (this.isAiderRepo) {
        // Install in development mode
        await execa(this.pythonPath, ['-m', 'pip', 'install', '-e', '.'], {
          cwd: this.aiderPath,
          stdio: 'inherit'
        });
      } else {
        // Install from PyPI
        await execa(this.pythonPath, ['-m', 'pip', 'install', 'aider-chat'], {
          stdio: 'inherit'
        });
      }
      
      console.log(chalk.green('✅ Aider installed successfully!'));
      return true;
    } catch (error) {
      console.log(chalk.red('❌ Failed to install Aider:'), error.message);
      return false;
    }
  }
}