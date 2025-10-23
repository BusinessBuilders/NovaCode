#!/usr/bin/env node

/**
 * NovaCode - Enhanced Aider with Claude Code & GitHub Copilot Features
 * Combines the best of Claude Code UX + GitHub Copilot Intelligence + Aider Power
 */

import fs from 'fs-extra';
import path from 'path';
import { spawn } from 'child_process';
import chalk from 'chalk';
import figlet from 'figlet';
import boxen from 'boxen';
import { EnhancedFileManager } from './services/EnhancedFileManager.js';
import { EnhancedWebSearchService } from './services/EnhancedWebSearchService.js';
import { AiderIntegrationService } from './services/AiderIntegrationService.js';

class NovaCode {
    constructor() {
        this.fileManager = new EnhancedFileManager();
        this.webSearch = new EnhancedWebSearchService();
        this.aiderIntegration = new AiderIntegrationService();
        this.currentDirectory = process.cwd();
    }

    async start() {
        // Display banner
        console.log(chalk.cyan(figlet.textSync('NOVACODE', { horizontalLayout: 'full' })));
        console.log(boxen(chalk.green('🚀 AI Pair Programming with Claude Code UX + Copilot Intelligence + Aider Power'), {
            padding: 1,
            margin: 1,
            borderStyle: 'round',
            borderColor: 'cyan'
        }));

        // Initialize services
        console.log(chalk.yellow('🔧 Initializing NovaCode services...'));
        
        try {
            // Auto-discover files in current directory (like Claude Code)
            console.log(chalk.blue('📁 Discovering project files...'));
            const files = await this.fileManager.discoverFiles();
            console.log(chalk.green(`   ✅ Found ${files.length} files`));
            
            // Initialize Aider backend
            console.log(chalk.blue('🐍 Initializing Aider backend...'));
            const aiderReady = await this.aiderIntegration.startAiderBackend();
            if (aiderReady) {
                console.log(chalk.green('   ✅ Aider backend ready'));
            } else {
                console.log(chalk.yellow('   ⚠️  Aider backend limited (voice features disabled)'));
            }
            
            console.log(boxen(chalk.green('🎉 NovaCode ready! All systems operational.'), {
                padding: 1,
                borderStyle: 'round',
                borderColor: 'green'
            }));
            
            // Show quick help
            this.showQuickHelp();
            
            // Start interactive mode
            this.startInteractiveMode();
            
        } catch (error) {
            console.error(chalk.red('❌ Initialization failed:'), error.message);
            process.exit(1);
        }
    }

    showQuickHelp() {
        console.log(chalk.cyan('\n📋 Quick Commands:'));
        console.log(chalk.white('  • Type your request naturally - files auto-added like Claude Code'));
        console.log(chalk.white('  • "search web for..." - Enhanced context like Copilot'));
        console.log(chalk.white('  • "find files..." - Fuzzy search across project'));
        console.log(chalk.white('  • "help" - Show full help'));
        console.log(chalk.white('  • "exit" - Quit NovaCode'));
        console.log(chalk.gray('\n💡 NovaCode automatically discovers and includes relevant files!'));
    }

    async startInteractiveMode() {
        const readline = await import('readline');
        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout,
            prompt: chalk.cyan('NovaCode> ')
        });

        rl.prompt();

        rl.on('line', async (input) => {
            const command = input.trim();
            
            if (command === 'exit') {
                console.log(chalk.yellow('👋 Goodbye!'));
                rl.close();
                process.exit(0);
            }
            
            if (command === 'help') {
                this.showDetailedHelp();
                rl.prompt();
                return;
            }
            
            if (command.startsWith('search web')) {
                const query = command.replace('search web for', '').trim();
                await this.handleWebSearch(query);
                rl.prompt();
                return;
            }
            
            if (command.startsWith('find files')) {
                const query = command.replace('find files', '').trim();
                await this.handleFileSearch(query);
                rl.prompt();
                return;
            }
            
            if (command) {
                await this.handleAiderRequest(command);
            }
            
            rl.prompt();
        });
    }

    async handleWebSearch(query) {
        console.log(chalk.blue(`🌐 Searching web for: ${query}`));
        try {
            const results = await this.webSearch.search(query, { maxResults: 5 });
            console.log(chalk.green(`✅ Found ${results.length} relevant results`));
            results.forEach((result, index) => {
                console.log(chalk.cyan(`${index + 1}. ${result.title}`));
                console.log(chalk.gray(`   ${result.url}`));
            });
        } catch (error) {
            console.log(chalk.red(`❌ Web search failed: ${error.message}`));
        }
    }

    async handleFileSearch(query) {
        console.log(chalk.blue(`🔍 Searching files for: ${query}`));
        const results = this.fileManager.searchFiles(query);
        console.log(chalk.green(`✅ Found ${results.length} matching files`));
        results.slice(0, 10).forEach((result, index) => {
            console.log(chalk.cyan(`${index + 1}. ${result.item.path}`));
        });
    }

    async handleAiderRequest(request) {
        console.log(chalk.blue('🤖 Processing with Aider backend...'));
        
        // Get relevant files (auto-add like Claude Code)
        const relevantFiles = await this.fileManager.getRelevantFiles(request);
        
        // Enhance with web search if needed
        let webContext = '';
        if (this.shouldEnhanceWithWeb(request)) {
            console.log(chalk.blue('🌐 Enhancing with web search...'));
            try {
                const searchQuery = this.extractSearchQuery(request);
                const webResults = await this.webSearch.search(searchQuery, { 
                    maxResults: 3, 
                    readFullContent: false,
                    includeSummary: true 
                });
                webContext = this.formatWebContext(webResults);
            } catch (error) {
                console.log(chalk.yellow('⚠️ Web search enhancement failed, continuing...'));
            }
        }
        
        // Send to Aider backend with enhanced context
        const enhancedPrompt = this.buildEnhancedPrompt(request, relevantFiles, webContext);
        
        try {
            await this.aiderIntegration.generateCode(enhancedPrompt, { files: relevantFiles });
            console.log(chalk.green('✅ Request processed successfully'));
        } catch (error) {
            console.log(chalk.red(`❌ Processing failed: ${error.message}`));
        }
    }

    shouldEnhanceWithWeb(request) {
        const webKeywords = ['latest', 'best practices', 'how to', 'documentation', 'tutorial', 'guide'];
        return webKeywords.some(keyword => request.toLowerCase().includes(keyword));
    }

    extractSearchQuery(request) {
        // Extract meaningful search terms from request
        return request.replace(/add|create|update|modify|refactor/gi, '').trim();
    }

    formatWebContext(webResults) {
        if (!Array.isArray(webResults) || webResults.length === 0) return '';
        return webResults.map(result => 
            `${result.title || 'No title'}: ${result.content || result.snippet || 'No content'}`
        ).join('\n\n');
    }

    buildEnhancedPrompt(originalRequest, files, webContext) {
        let prompt = originalRequest;
        
        if (files.length > 0) {
            prompt += `\n\nRelevant files automatically included:\n${files.map(f => `- ${f.path || f.relativePath || f.item?.path || f}`).join('\n')}`;
        }
        
        if (webContext) {
            prompt += `\n\nWeb research context:\n${webContext}`;
        }
        
        return prompt;
    }

    showDetailedHelp() {
        console.log(boxen(chalk.yellow(`
🚀 NOVACODE - ENHANCED AI PAIR PROGRAMMING

💡 KEY FEATURES:
• Automatic file discovery (like Claude Code)
• Real-time file watching and updates  
• Fuzzy search across entire project
• Web search integration (like Copilot)
• Professional terminal UI
• Aider AI backend for coding

🎯 USAGE EXAMPLES:
• "Refactor these components to use modern React patterns"
• "Add TypeScript support to this project" 
• "search web for Next.js best practices"
• "find files containing authentication logic"
• "Update the API to handle error cases better"

🔧 COMMANDS:
• help - Show this help
• search web for [query] - Search web for context
• find files [query] - Fuzzy search project files  
• exit - Quit NovaCode

✨ Just type naturally - NovaCode handles the rest!
        `), {
            padding: 1,
            borderStyle: 'double',
            borderColor: 'yellow'
        }));
    }
}

// Start NovaCode
const novaCode = new NovaCode();
novaCode.start().catch(console.error);