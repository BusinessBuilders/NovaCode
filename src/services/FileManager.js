import fs from 'fs/promises';
import path from 'path';
import fg from 'fast-glob';
import ignore from 'ignore';
import chalk from 'chalk';

export class FileManager {
  constructor(rootDir = process.cwd()) {
    this.rootDir = path.resolve(rootDir);
    this.ignorePatterns = null;
  }

  async getIgnorePatterns() {
    if (this.ignorePatterns) return this.ignorePatterns;

    this.ignorePatterns = ignore();
    
    // Load .gitignore
    try {
      const gitignoreContent = await fs.readFile(
        path.join(this.rootDir, '.gitignore'), 
        'utf8'
      );
      this.ignorePatterns.add(gitignoreContent);
    } catch (error) {
      // .gitignore doesn't exist, that's fine
    }

    // Load .aiderignore
    try {
      const aiderignoreContent = await fs.readFile(
        path.join(this.rootDir, '.aiderignore'), 
        'utf8'
      );
      this.ignorePatterns.add(aiderignoreContent);
    } catch (error) {
      // .aiderignore doesn't exist, that's fine
    }

    // Default ignores
    this.ignorePatterns.add([
      'node_modules/**',
      '.git/**',
      '.DS_Store',
      '*.log',
      'dist/**',
      'build/**',
      '.env*',
      '*.pyc',
      '__pycache__/**',
      '.pytest_cache/**',
      '.vscode/**',
      '.idea/**',
    ]);

    return this.ignorePatterns;
  }

  async getAllFiles() {
    const patterns = [
      '**/*.{js,jsx,ts,tsx,py,java,cpp,c,h,hpp,cs,php,rb,go,rs,swift,kt}',
      '**/*.{json,yaml,yml,toml,ini,cfg,conf}',
      '**/*.{md,txt,rst,doc}',
      '**/*.{html,css,scss,sass,less}',
      '**/*.{sql,graphql,proto}',
      '**/Dockerfile*',
      '**/Makefile*',
      '**/.env*',
      '**/package.json',
      '**/requirements.txt',
      '**/pyproject.toml',
      '**/Cargo.toml',
      '**/go.mod',
      '**/pom.xml',
    ];

    const files = await fg(patterns, {
      cwd: this.rootDir,
      ignore: await this.getDefaultIgnorePatterns(),
      dot: false,
    });

    const ignoreFilter = await this.getIgnorePatterns();
    return files.filter(file => !ignoreFilter.ignores(file));
  }

  async getRelevantFiles() {
    const allFiles = await this.getAllFiles();
    return this.prioritizeFiles(allFiles);
  }

  prioritizeFiles(files) {
    // Priority scoring system
    const scores = new Map();
    
    for (const file of files) {
      let score = 0;
      const basename = path.basename(file).toLowerCase();
      const dirname = path.dirname(file).toLowerCase();
      const ext = path.extname(file).toLowerCase();

      // High priority files
      if (basename.includes('main') || basename.includes('index')) score += 10;
      if (basename.includes('app') || basename.includes('server')) score += 8;
      if (basename.includes('config') || basename.includes('settings')) score += 7;
      if (basename === 'readme.md' || basename === 'package.json') score += 9;
      
      // Source code gets priority
      if (['.js', '.ts', '.py', '.java', '.cpp', '.c', '.go', '.rs'].includes(ext)) score += 5;
      if (['.jsx', '.tsx', '.vue', '.svelte'].includes(ext)) score += 4;
      
      // Config files
      if (['.json', '.yaml', '.yml', '.toml'].includes(ext)) score += 3;
      
      // Documentation
      if (['.md', '.txt', '.rst'].includes(ext)) score += 2;
      
      // Penalize deep nesting and common low-priority dirs
      const depth = file.split('/').length;
      if (depth > 3) score -= 1;
      
      if (dirname.includes('test') || dirname.includes('spec')) score -= 2;
      if (dirname.includes('vendor') || dirname.includes('third_party')) score -= 5;
      
      scores.set(file, score);
    }

    return files.sort((a, b) => scores.get(b) - scores.get(a));
  }

  async findRelevantFiles(input) {
    const allFiles = await this.getAllFiles();
    const relevantFiles = new Set();
    
    // Keywords extraction from input
    const keywords = this.extractKeywords(input);
    
    for (const file of allFiles) {
      const relativePath = path.relative(this.rootDir, file);
      const basename = path.basename(file);
      const content = await this.getFilePreview(file);
      
      let score = 0;
      
      // Check filename matches
      for (const keyword of keywords) {
        if (basename.toLowerCase().includes(keyword.toLowerCase())) {
          score += 10;
        }
        if (relativePath.toLowerCase().includes(keyword.toLowerCase())) {
          score += 5;
        }
        if (content.toLowerCase().includes(keyword.toLowerCase())) {
          score += 2;
        }
      }
      
      // Base priority from file type
      score += this.getFileTypePriority(file);
      
      if (score > 3) { // Threshold for relevance
        relevantFiles.add(file);
      }
    }
    
    return Array.from(relevantFiles).sort((a, b) => {
      return this.getFileTypePriority(b) - this.getFileTypePriority(a);
    });
  }

  extractKeywords(input) {
    // Extract meaningful keywords from user input
    const stopWords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'can', 'you', 'i', 'me', 'we', 'they', 'this', 'that', 'is', 'are', 'was', 'were', 'be', 'been', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should']);
    
    return input
      .toLowerCase()
      .split(/\s+/)
      .filter(word => word.length > 2 && !stopWords.has(word))
      .slice(0, 10); // Top 10 keywords
  }

  async getFilePreview(filePath) {
    try {
      const content = await fs.readFile(filePath, 'utf8');
      return content.slice(0, 500); // First 500 chars for quick scanning
    } catch {
      return '';
    }
  }

  getFileTypePriority(file) {
    const ext = path.extname(file).toLowerCase();
    const basename = path.basename(file).toLowerCase();
    
    // Higher priority for important files
    if (basename.includes('main') || basename.includes('index')) return 15;
    if (basename.includes('app') || basename.includes('server')) return 12;
    if (basename === 'package.json' || basename === 'readme.md') return 10;
    
    // Code files
    if (['.js', '.ts', '.py', '.java', '.cpp', '.c', '.go', '.rs'].includes(ext)) return 8;
    if (['.jsx', '.tsx', '.vue', '.svelte'].includes(ext)) return 7;
    if (['.json', '.yaml', '.yml', '.toml'].includes(ext)) return 5;
    if (['.md', '.txt', '.rst'].includes(ext)) return 3;
    
    return 1;
  }

  async findMentionedFiles(text) {
    const allFiles = await this.getAllFiles();
    const mentionedFiles = new Set();

    // Enhanced file detection patterns (same as Python implementation but in JS)
    const patterns = [
      /[^\s"'`]+\.[a-zA-Z0-9]+(?:\/[^\s"'`]*)?/g,  // file.ext or file.ext/path
      /[a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+/g,           // dir/file
      /\.\/[^\s"'`]+/g,                              // ./relative/path
      /src\/[^\s"'`]+/g,                             // src/ paths
      /tests?\/[^\s"'`]+/g,                          // test/ paths
      /lib\/[^\s"'`]+/g,                             // lib/ paths
      /config\/[^\s"'`]+/g,                          // config/ paths
    ];

    // Extract potential file paths from text
    const candidates = new Set();
    
    // Add words that might be file paths
    const words = text.split(/\s+/).map(w => w.replace(/[.,!?:;'"]/g, ''));
    words.forEach(word => candidates.add(word));

    // Add regex matches
    for (const pattern of patterns) {
      const matches = text.match(pattern) || [];
      matches.forEach(match => candidates.add(match.replace(/[.,!?:;'"]/g, '')));
    }

    // Check candidates against actual files
    for (const candidate of candidates) {
      for (const file of allFiles) {
        // Exact match
        if (file === candidate || file.endsWith('/' + candidate)) {
          mentionedFiles.add(file);
        }
        
        // Basename match
        const basename = path.basename(file);
        if (basename === candidate) {
          mentionedFiles.add(file);
        }
        
        // Partial path match
        if (candidate.includes('/') && file.includes(candidate)) {
          mentionedFiles.add(file);
        }
      }
    }

    return Array.from(mentionedFiles);
  }

  async getFileContent(filename) {
    try {
      const fullPath = path.resolve(this.rootDir, filename);
      return await fs.readFile(fullPath, 'utf8');
    } catch (error) {
      throw new Error(`Could not read file ${filename}: ${error.message}`);
    }
  }

  async writeFile(filename, content) {
    try {
      const fullPath = path.resolve(this.rootDir, filename);
      await fs.mkdir(path.dirname(fullPath), { recursive: true });
      await fs.writeFile(fullPath, content, 'utf8');
      return true;
    } catch (error) {
      throw new Error(`Could not write file ${filename}: ${error.message}`);
    }
  }

  async getDefaultIgnorePatterns() {
    return [
      '**/node_modules/**',
      '**/.git/**',
      '**/dist/**',
      '**/build/**',
      '**/__pycache__/**',
      '**/.pytest_cache/**',
      '**/*.pyc',
      '**/.DS_Store',
      '**/*.log',
      '**/.env',
      '**/.env.*',
    ];
  }

  relativePath(filePath) {
    return path.relative(this.rootDir, path.resolve(filePath));
  }

  async exists(filename) {
    try {
      await fs.access(path.resolve(this.rootDir, filename));
      return true;
    } catch {
      return false;
    }
  }
}