import path from 'path';
import chalk from 'chalk';

export class AutoCompleter {
  constructor(fileManager) {
    this.fileManager = fileManager;
    this.cache = new Map();
    this.lastCacheUpdate = 0;
    this.cacheTimeout = 30000; // 30 seconds
  }

  async getCompletions(input, cursorPosition = input.length) {
    const beforeCursor = input.slice(0, cursorPosition);
    const afterCursor = input.slice(cursorPosition);

    // Different completion modes
    if (beforeCursor.startsWith('/')) {
      return this.getCommandCompletions(beforeCursor);
    }

    if (this.looksLikeFilePath(beforeCursor)) {
      return this.getFileCompletions(beforeCursor);
    }

    return this.getContextualCompletions(beforeCursor);
  }

  async getCommandCompletions(input) {
    const commands = [
      { name: '/help', description: 'Show help information' },
      { name: '/files', description: 'List current files in context' },
      { name: '/search', description: 'Interactive file search' },
      { name: '/add', description: 'Add file to context' },
      { name: '/remove', description: 'Remove file from context' },
      { name: '/exit', description: 'Exit NovaCode' },
      { name: '/quit', description: 'Exit NovaCode' },
      { name: '/model', description: 'Switch AI model' },
      { name: '/reset', description: 'Reset conversation' },
      { name: '/save', description: 'Save current session' },
    ];

    const query = input.slice(1).toLowerCase();
    return commands
      .filter(cmd => cmd.name.slice(1).startsWith(query))
      .map(cmd => ({
        text: cmd.name,
        description: cmd.description,
        type: 'command'
      }));
  }

  async getFileCompletions(input) {
    // Extract the file path part
    const words = input.split(/\s+/);
    const lastWord = words[words.length - 1];
    
    if (!this.looksLikeFilePath(lastWord)) {
      return [];
    }

    const files = await this.getCachedFiles();
    const query = lastWord.toLowerCase();
    
    return files
      .filter(file => {
        const filename = path.basename(file).toLowerCase();
        const filepath = file.toLowerCase();
        return filename.includes(query) || filepath.includes(query);
      })
      .slice(0, 10) // Limit to 10 suggestions
      .map(file => ({
        text: file,
        description: `File: ${file}`,
        type: 'file',
        score: this.calculateFileScore(file, query)
      }))
      .sort((a, b) => b.score - a.score);
  }

  async getContextualCompletions(input) {
    const files = await this.getCachedFiles();
    const words = input.toLowerCase().split(/\s+/);
    const suggestions = new Set();

    // Look for partial file mentions
    for (const word of words) {
      if (word.length < 2) continue;
      
      for (const file of files) {
        const basename = path.basename(file).toLowerCase();
        const dirname = path.dirname(file).toLowerCase();
        
        if (basename.includes(word) || dirname.includes(word)) {
          suggestions.add(file);
        }
      }
    }

    return Array.from(suggestions)
      .slice(0, 5)
      .map(file => ({
        text: file,
        description: `Suggested file: ${file}`,
        type: 'suggestion'
      }));
  }

  looksLikeFilePath(text) {
    // Heuristics to detect if text looks like a file path
    const filePathPatterns = [
      /\.[a-zA-Z0-9]+$/, // has file extension
      /\//,              // contains slash
      /\\\\/,            // contains backslash
      /^\./,             // starts with dot (relative path)
      /^[a-zA-Z]:/,      // Windows drive letter
    ];

    return filePathPatterns.some(pattern => pattern.test(text));
  }

  calculateFileScore(file, query) {
    let score = 0;
    const basename = path.basename(file).toLowerCase();
    const filepath = file.toLowerCase();
    
    // Exact basename match
    if (basename === query) score += 100;
    
    // Basename starts with query
    if (basename.startsWith(query)) score += 50;
    
    // Basename contains query
    if (basename.includes(query)) score += 25;
    
    // Full path contains query
    if (filepath.includes(query)) score += 10;
    
    // Prefer shorter paths
    score -= file.split('/').length;
    
    // Prefer common file types
    const ext = path.extname(file).toLowerCase();
    const commonExts = ['.js', '.ts', '.py', '.java', '.cpp', '.c', '.go', '.rs'];
    if (commonExts.includes(ext)) score += 5;
    
    return score;
  }

  async getCachedFiles() {
    const now = Date.now();
    
    if (this.cache.has('files') && (now - this.lastCacheUpdate) < this.cacheTimeout) {
      return this.cache.get('files');
    }
    
    try {
      const files = await this.fileManager.getAllFiles();
      this.cache.set('files', files);
      this.lastCacheUpdate = now;
      return files;
    } catch (error) {
      console.error(chalk.red('Error loading files for completion:'), error.message);
      return [];
    }
  }

  clearCache() {
    this.cache.clear();
    this.lastCacheUpdate = 0;
  }

  // Method to provide suggestions for common coding tasks
  getTaskSuggestions() {
    return [
      'Create a new function',
      'Add error handling',
      'Write unit tests',
      'Refactor this code',
      'Add documentation',
      'Optimize performance',
      'Fix bugs',
      'Add type annotations',
      'Create API endpoint',
      'Setup database model'
    ];
  }

  // Method to suggest git commands
  getGitSuggestions() {
    return [
      'git status',
      'git add .',
      'git commit -m "feat: "',
      'git push',
      'git pull',
      'git checkout -b ',
      'git merge',
      'git rebase',
      'git stash',
      'git log --oneline'
    ];
  }
}