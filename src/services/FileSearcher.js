import { select, checkbox, input } from '@inquirer/prompts';
import chalk from 'chalk';
import path from 'path';
import { FileManager } from './FileManager.js';

export class FileSearcher {
  constructor(rootDir = process.cwd()) {
    this.fileManager = new FileManager(rootDir);
    this.rootDir = rootDir;
  }

  async interactive() {
    console.log(chalk.blue('🔍 Interactive File Search'));
    
    const searchMode = await select({
      message: 'How would you like to find files?',
      choices: [
        { name: 'Browse by type', value: 'type' },
        { name: 'Search by name', value: 'search' },
        { name: 'Show all files', value: 'all' },
        { name: 'Smart recommendations', value: 'smart' },
      ],
    });

    switch (searchMode) {
      case 'type':
        return this.browseByType();
      case 'search':
        return this.searchByName();
      case 'all':
        return this.showAllFiles();
      case 'smart':
        return this.showSmartRecommendations();
    }
  }

  async browseByType() {
    const files = await this.fileManager.getAllFiles();
    const filesByType = this.groupFilesByType(files);
    
    const selectedType = await select({
      message: 'Select file type:',
      choices: Object.keys(filesByType).map(type => ({
        name: `${type} (${filesByType[type].length} files)`,
        value: type
      }))
    });

    return this.selectFromList(filesByType[selectedType], `${selectedType} files`);
  }

  async searchByName() {
    const query = await input({
      message: 'Enter search term (filename or path):',
    });

    const files = await this.fileManager.getAllFiles();
    const matches = files.filter(file => 
      file.toLowerCase().includes(query.toLowerCase()) ||
      path.basename(file).toLowerCase().includes(query.toLowerCase())
    );

    if (matches.length === 0) {
      console.log(chalk.yellow('No files found matching your search.'));
      return [];
    }

    return this.selectFromList(matches, `Files matching "${query}"`);
  }

  async showAllFiles() {
    const files = await this.fileManager.getAllFiles();
    return this.selectFromList(files, 'All files');
  }

  async showSmartRecommendations() {
    const files = await this.fileManager.getRelevantFiles();
    const topFiles = files.slice(0, 20); // Show top 20 recommendations
    
    console.log(chalk.green('📈 Smart recommendations based on project structure:'));
    return this.selectFromList(topFiles, 'Recommended files');
  }

  async selectFromList(files, title) {
    if (files.length === 0) {
      console.log(chalk.yellow('No files available.'));
      return [];
    }

    const choices = files.map(file => ({
      name: this.formatFileName(file),
      value: file,
      checked: false
    }));

    // Add pagination for large lists
    const pageSize = Math.min(15, choices.length);

    const selectedFiles = await checkbox({
      message: `Select files from ${title}:`,
      choices,
      pageSize,
    });

    console.log(chalk.green(`✓ Selected ${selectedFiles.length} files`));
    return selectedFiles;
  }

  groupFilesByType(files) {
    const groups = {
      'Source Code': [],
      'Configuration': [],
      'Documentation': [],
      'Templates': [],
      'Data': [],
      'Other': []
    };

    for (const file of files) {
      const ext = path.extname(file).toLowerCase();
      const basename = path.basename(file).toLowerCase();

      if (this.isSourceCode(ext)) {
        groups['Source Code'].push(file);
      } else if (this.isConfiguration(ext, basename)) {
        groups['Configuration'].push(file);
      } else if (this.isDocumentation(ext)) {
        groups['Documentation'].push(file);
      } else if (this.isTemplate(ext)) {
        groups['Templates'].push(file);
      } else if (this.isDataFile(ext)) {
        groups['Data'].push(file);
      } else {
        groups['Other'].push(file);
      }
    }

    // Remove empty groups
    return Object.fromEntries(
      Object.entries(groups).filter(([_, files]) => files.length > 0)
    );
  }

  isSourceCode(ext) {
    const sourceExts = [
      '.js', '.jsx', '.ts', '.tsx',
      '.py', '.pyw',
      '.java', '.kt', '.scala',
      '.cpp', '.c', '.cc', '.cxx', '.h', '.hpp',
      '.cs', '.vb',
      '.php',
      '.rb', '.rbs',
      '.go',
      '.rs',
      '.swift',
      '.dart',
      '.lua',
      '.r', '.R',
      '.m', '.mm'
    ];
    return sourceExts.includes(ext);
  }

  isConfiguration(ext, basename) {
    const configExts = ['.json', '.yaml', '.yml', '.toml', '.ini', '.cfg', '.conf'];
    const configNames = ['dockerfile', 'makefile', '.env', '.gitignore', '.gitattributes'];
    
    return configExts.includes(ext) || 
           configNames.some(name => basename.includes(name)) ||
           basename.startsWith('.');
  }

  isDocumentation(ext) {
    return ['.md', '.txt', '.rst', '.adoc', '.tex'].includes(ext);
  }

  isTemplate(ext) {
    return ['.html', '.htm', '.xml', '.svg', '.vue', '.svelte', '.hbs', '.ejs'].includes(ext);
  }

  isDataFile(ext) {
    return ['.csv', '.json', '.xml', '.sql', '.db', '.sqlite', '.xlsx'].includes(ext);
  }

  formatFileName(file) {
    const maxLength = 80;
    const dir = path.dirname(file);
    const basename = path.basename(file);
    
    if (file.length <= maxLength) {
      return file;
    }
    
    // Truncate middle of path
    const availableLength = maxLength - basename.length - 3; // 3 for "..."
    if (availableLength > 0) {
      const truncatedDir = dir.length > availableLength 
        ? '...' + dir.slice(-(availableLength - 3))
        : dir;
      return path.join(truncatedDir, basename);
    }
    
    return '...' + file.slice(-(maxLength - 3));
  }

  // Quick file finder with fuzzy matching
  async quickFind(query) {
    const files = await this.fileManager.getAllFiles();
    const matches = [];
    
    for (const file of files) {
      const score = this.fuzzyMatchScore(query.toLowerCase(), file.toLowerCase());
      if (score > 0) {
        matches.push({ file, score });
      }
    }
    
    return matches
      .sort((a, b) => b.score - a.score)
      .slice(0, 10)
      .map(match => match.file);
  }

  fuzzyMatchScore(query, text) {
    let score = 0;
    let queryIndex = 0;
    
    for (let i = 0; i < text.length && queryIndex < query.length; i++) {
      if (text[i] === query[queryIndex]) {
        score += 1;
        queryIndex++;
        
        // Bonus for consecutive matches
        if (i > 0 && text[i - 1] === query[queryIndex - 2]) {
          score += 0.5;
        }
      }
    }
    
    // Must match all characters
    if (queryIndex !== query.length) {
      return 0;
    }
    
    // Bonus for shorter matches
    score *= (query.length / text.length);
    
    // Bonus for basename matches
    const basename = path.basename(text);
    if (basename.includes(query)) {
      score *= 2;
    }
    
    return score;
  }
}