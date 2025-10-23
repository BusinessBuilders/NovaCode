import chalk from 'chalk';
import React from 'react';
import { render, Text, Box, useInput, useApp } from 'ink';
import Spinner from 'ink-spinner';

export class TerminalUI {
  constructor() {
    this.isRendering = false;
  }

  // Simple text-based spinner for operations
  createSpinner(text = 'Processing...') {
    const frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
    let i = 0;
    
    const interval = setInterval(() => {
      process.stdout.write(`\r${chalk.cyan(frames[i % frames.length])} ${text}`);
      i++;
    }, 80);

    return {
      stop: () => {
        clearInterval(interval);
        process.stdout.write('\r' + ' '.repeat(text.length + 2) + '\r');
      }
    };
  }

  // Display a beautiful welcome banner
  showWelcomeBanner() {
    const banner = `
${chalk.blue.bold('╔═══════════════════════════════════════╗')}
${chalk.blue.bold('║')}           ${chalk.white.bold('NovaCode CLI')}             ${chalk.blue.bold('║')}
${chalk.blue.bold('║')}     ${chalk.gray('AI Pair Programming')}         ${chalk.blue.bold('║')}
${chalk.blue.bold('║')}   ${chalk.gray('Claude & Copilot Inspired')}    ${chalk.blue.bold('║')}
${chalk.blue.bold('╚═══════════════════════════════════════╝')}
    `;
    console.log(banner);
  }

  // Show file context in a nice format
  displayFileContext(files) {
    if (files.size === 0) {
      console.log(chalk.gray('📁 No files in context'));
      return;
    }

    console.log(chalk.blue('📁 Files in context:'));
    for (const file of files) {
      console.log(chalk.green(`  ✓ ${file}`));
    }
    console.log();
  }

  // Display AI response with proper formatting
  displayAIResponse(response, options = {}) {
    const { streaming = false, model = 'AI' } = options;
    
    console.log(chalk.cyan(`\n🤖 ${model}:`));
    console.log(chalk.cyan('─'.repeat(50)));
    
    if (streaming) {
      // For streaming responses, we'd implement token-by-token display
      this.displayStreamingResponse(response);
    } else {
      console.log(response);
    }
    
    console.log(chalk.cyan('─'.repeat(50)));
  }

  // Display code blocks with syntax highlighting (basic)
  displayCodeBlock(code, language = '') {
    console.log(chalk.gray(`\`\`\`${language}`));
    
    // Basic syntax highlighting for common languages
    if (language === 'javascript' || language === 'js') {
      console.log(this.highlightJavaScript(code));
    } else if (language === 'python' || language === 'py') {
      console.log(this.highlightPython(code));
    } else {
      console.log(code);
    }
    
    console.log(chalk.gray('```'));
  }

  // Basic JavaScript syntax highlighting
  highlightJavaScript(code) {
    return code
      .replace(/\b(function|const|let|var|if|else|for|while|return|class|import|export)\b/g, 
               chalk.blue('$1'))
      .replace(/\b(true|false|null|undefined)\b/g, 
               chalk.yellow('$1'))
      .replace(/(\/\/.*$)/gm, 
               chalk.gray('$1'))
      .replace(/(['"`])((?:(?!\1)[^\\]|\\.)*)(\1)/g, 
               chalk.green('$1$2$3'));
  }

  // Basic Python syntax highlighting
  highlightPython(code) {
    return code
      .replace(/\b(def|class|if|else|elif|for|while|return|import|from|try|except|with|as)\b/g, 
               chalk.blue('$1'))
      .replace(/\b(True|False|None)\b/g, 
               chalk.yellow('$1'))
      .replace(/(#.*$)/gm, 
               chalk.gray('$1'))
      .replace(/(['"`])((?:(?!\1)[^\\]|\\.)*)(\1)/g, 
               chalk.green('$1$2$3'));
  }

  // Display progress for operations
  showProgress(message, percentage = 0) {
    const width = 30;
    const filled = Math.round(width * (percentage / 100));
    const empty = width - filled;
    
    const progressBar = 
      chalk.green('█'.repeat(filled)) + 
      chalk.gray('░'.repeat(empty));
    
    process.stdout.write(`\r${message} [${progressBar}] ${percentage}%`);
    
    if (percentage >= 100) {
      console.log(); // New line when complete
    }
  }

  // Display error messages nicely
  displayError(error, options = {}) {
    const { title = 'Error', details = false } = options;
    
    console.log(chalk.red.bold(`\n❌ ${title}`));
    console.log(chalk.red(error.message || error));
    
    if (details && error.stack) {
      console.log(chalk.gray('\nStack trace:'));
      console.log(chalk.gray(error.stack));
    }
    console.log();
  }

  // Display success messages
  displaySuccess(message) {
    console.log(chalk.green.bold(`\n✅ ${message}\n`));
  }

  // Display warning messages
  displayWarning(message) {
    console.log(chalk.yellow.bold(`\n⚠️  ${message}\n`));
  }

  // Display info messages
  displayInfo(message) {
    console.log(chalk.blue.bold(`\nℹ️  ${message}\n`));
  }

  // Create a table for displaying structured data
  displayTable(data, headers) {
    if (!data.length) return;
    
    const colWidths = headers.map((header, i) => {
      const maxDataWidth = Math.max(...data.map(row => 
        String(row[i] || '').length
      ));
      return Math.max(header.length, maxDataWidth) + 2;
    });

    // Header
    const headerRow = headers.map((header, i) => 
      header.padEnd(colWidths[i])
    ).join('');
    console.log(chalk.blue.bold(headerRow));
    console.log(chalk.blue('─'.repeat(headerRow.length)));

    // Data rows
    for (const row of data) {
      const dataRow = row.map((cell, i) => 
        String(cell || '').padEnd(colWidths[i])
      ).join('');
      console.log(dataRow);
    }
    console.log();
  }

  // Clear screen (cross-platform)
  clearScreen() {
    process.stdout.write('\x1Bc');
  }

  // Display streaming response (for future streaming implementation)
  displayStreamingResponse(response) {
    // This would be enhanced for real streaming
    console.log(response);
  }

  // Create an interactive menu using Ink (React-based TUI)
  async createInteractiveMenu(title, items, options = {}) {
    const { multiSelect = false } = options;
    
    // This is a simplified version - in a full implementation,
    // we'd use Ink to create rich interactive components
    console.log(chalk.blue.bold(`\n${title}\n`));
    
    for (let i = 0; i < items.length; i++) {
      console.log(chalk.gray(`${i + 1}. ${items[i]}`));
    }
    
    return new Promise((resolve) => {
      // Simplified input handling - would be replaced with Ink components
      process.stdin.once('data', (data) => {
        const choice = parseInt(data.toString().trim()) - 1;
        if (choice >= 0 && choice < items.length) {
          resolve(items[choice]);
        } else {
          resolve(null);
        }
      });
    });
  }
}