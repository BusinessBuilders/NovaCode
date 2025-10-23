import fs from 'fs-extra';
import chokidar from 'chokidar';
import Fuse from 'fuse.js';
import { globby } from 'globby';
import path from 'path';
import chalk from 'chalk';

export class EnhancedFileManager {
  constructor(rootDir = process.cwd()) {
    this.rootDir = rootDir;
    this.watchedFiles = new Map();
    this.fileIndex = new Map();
    this.watcher = null;
    this.fuseIndex = null;
    
    // Initialize file search engine
    this.initializeFuseSearch();
    
    // Auto-watch for file changes (like Claude Code does)
    this.startFileWatcher();
  }

  // Initialize fuzzy search like Claude Code's file finder
  initializeFuseSearch() {
    this.fuseOptions = {
      keys: [
        { name: 'path', weight: 0.7 },
        { name: 'name', weight: 0.3 },
        { name: 'extension', weight: 0.1 }
      ],
      threshold: 0.3,
      includeScore: true,
      includeMatches: true
    };
  }

  // Start file watcher (Claude Code watches files in real-time)
  async startFileWatcher() {
    console.log(chalk.blue('👁️  Starting smart file watcher...'));
    
    try {
      // Watch only source directories, not node_modules
      const watchPaths = [
        path.join(this.rootDir, 'src'),
        path.join(this.rootDir, '*.js'),
        path.join(this.rootDir, '*.ts'), 
        path.join(this.rootDir, '*.json'),
        path.join(this.rootDir, '*.md'),
        path.join(this.rootDir, '*.yml'),
        path.join(this.rootDir, '*.yaml')
      ].filter(p => {
        // Only watch paths that exist
        try {
          return fs.existsSync(p.includes('*') ? this.rootDir : p);
        } catch {
          return false;
        }
      });

      // If no src directory, watch root but with heavy filtering
      if (watchPaths.length === 0) {
        watchPaths.push(this.rootDir);
      }

      this.watcher = chokidar.watch(watchPaths, {
        ignored: [
          '**/node_modules/**',
          '**/.git/**',
          '**/dist/**',
          '**/build/**', 
          '**/.next/**',
          '**/coverage/**',
          '**/tmp/**',
          '**/temp/**',
          '**/.cache/**',
          '**/logs/**',
          '**/*.log',
          '**/test/**' // Skip test directories for now
        ],
        persistent: true,
        ignoreInitial: true,
        depth: 5, // Limit depth
        usePolling: false
      });

      this.watcher
        .on('add', (filePath) => this.handleFileAdded(filePath))
        .on('change', (filePath) => this.handleFileChanged(filePath))
        .on('unlink', (filePath) => this.handleFileRemoved(filePath))
        .on('error', (error) => console.warn(chalk.yellow(`File watcher: ${error.message}`)));

      console.log(chalk.green(`✓ Smart file watcher active (${watchPaths.length} paths)`));

      // Perform initial scan
      setTimeout(async () => {
        await this.performInitialScan();
      }, 500);

    } catch (error) {
      console.error(chalk.red(`Failed to start file watcher: ${error.message}`));
    }
  }

  async performInitialScan() {
    console.log(chalk.gray('🔄 Performing initial project scan...'));
    try {
      const files = await this.discoverFiles();
      let scanned = 0;
      
      for (const filePath of files.slice(0, 100)) { // Limit initial scan
        const fileInfo = await this.analyzeFile(filePath);
        if (fileInfo) {
          this.fileIndex.set(filePath, fileInfo);
          scanned++;
        }
      }
      
      this.updateFuseIndex();
      console.log(chalk.green(`✓ Initial scan complete: ${scanned} files indexed`));
    } catch (error) {
      console.warn(chalk.yellow(`⚠️  Initial scan failed: ${error.message}`));
    }
  }

  async handleFileAdded(filePath) {
    const fileInfo = await this.analyzeFile(filePath);
    this.fileIndex.set(filePath, fileInfo);
    this.updateFuseIndex();
    
    console.log(chalk.cyan(`📄 Added: ${path.relative(this.rootDir, filePath)}`));
  }

  async handleFileChanged(filePath) {
    if (this.fileIndex.has(filePath)) {
      const fileInfo = await this.analyzeFile(filePath);
      this.fileIndex.set(filePath, fileInfo);
      console.log(chalk.yellow(`📝 Changed: ${path.relative(this.rootDir, filePath)}`));
    }
  }

  handleFileRemoved(filePath) {
    this.fileIndex.delete(filePath);
    this.updateFuseIndex();
    console.log(chalk.red(`🗑️  Removed: ${path.relative(this.rootDir, filePath)}`));
  }

  // Analyze file like Claude Code does (content, type, importance)
  async analyzeFile(filePath) {
    try {
      const stats = await fs.stat(filePath);
      const ext = path.extname(filePath);
      const name = path.basename(filePath);
      const relativePath = path.relative(this.rootDir, filePath);
      
      // Get file content for analysis (like Claude Code)
      let content = '';
      let preview = '';
      
      if (this.isTextFile(ext) && stats.size < 100 * 1024) { // Max 100KB
        try {
          content = await fs.readFile(filePath, 'utf8');
          preview = content.split('\n').slice(0, 5).join('\n');
        } catch (error) {
          console.warn(chalk.yellow(`⚠️  Could not read ${filePath}: ${error.message}`));
        }
      }

      return {
        path: filePath,
        relativePath,
        name,
        extension: ext,
        size: stats.size,
        modified: stats.mtime,
        isDirectory: stats.isDirectory(),
        content,
        preview,
        priority: this.calculateFilePriority(relativePath, ext, content),
        language: this.detectLanguage(ext),
        importance: this.calculateImportance(relativePath, name, content)
      };
    } catch (error) {
      console.error(chalk.red(`Error analyzing ${filePath}: ${error.message}`));
      return null;
    }
  }

  // Calculate file priority like Claude Code (important files first)
  calculateFilePriority(relativePath, ext, content) {
    let priority = 0.5; // Base priority

    // Configuration files (highest priority)
    const configFiles = ['package.json', 'tsconfig.json', '.env', 'docker-compose.yml', 'Dockerfile'];
    if (configFiles.some(config => relativePath.includes(config))) {
      priority += 0.4;
    }

    // Source code files
    const codeExts = ['.js', '.ts', '.jsx', '.tsx', '.py', '.java', '.cpp', '.c', '.go', '.rs'];
    if (codeExts.includes(ext)) {
      priority += 0.3;
    }

    // Documentation files
    const docExts = ['.md', '.txt', '.rst'];
    if (docExts.includes(ext)) {
      priority += 0.2;
    }

    // Recently modified files
    const stats = fs.statSync(path.join(this.rootDir, relativePath));
    const daysSinceModified = (Date.now() - stats.mtime.getTime()) / (1000 * 60 * 60 * 24);
    if (daysSinceModified < 1) priority += 0.2;
    else if (daysSinceModified < 7) priority += 0.1;

    // File size consideration (not too big, not too small)
    if (stats.size > 1000 && stats.size < 50000) {
      priority += 0.1;
    }

    return Math.min(priority, 1.0);
  }

  // Calculate importance like Claude Code (main entry points, etc.)
  calculateImportance(relativePath, name, content) {
    let importance = 0;

    // Entry points
    const entryPoints = ['index.js', 'main.js', 'app.js', 'server.js', 'index.ts', 'main.ts'];
    if (entryPoints.includes(name)) importance += 0.3;

    // Root level files
    if (!relativePath.includes('/')) importance += 0.2;

    // Files with exports/imports (likely important modules)
    if (content && (content.includes('export') || content.includes('import'))) {
      importance += 0.2;
    }

    // README and documentation
    if (name.toLowerCase().includes('readme')) importance += 0.2;

    return importance;
  }

  // Detect programming language like Claude Code
  detectLanguage(ext) {
    const languageMap = {
      '.js': 'javascript',
      '.jsx': 'javascript',
      '.ts': 'typescript',
      '.tsx': 'typescript',
      '.py': 'python',
      '.java': 'java',
      '.cpp': 'cpp',
      '.c': 'c',
      '.go': 'go',
      '.rs': 'rust',
      '.php': 'php',
      '.rb': 'ruby',
      '.swift': 'swift',
      '.kt': 'kotlin',
      '.scala': 'scala',
      '.md': 'markdown',
      '.html': 'html',
      '.css': 'css',
      '.scss': 'scss',
      '.json': 'json',
      '.yaml': 'yaml',
      '.yml': 'yaml',
      '.xml': 'xml',
      '.sql': 'sql'
    };

    return languageMap[ext] || 'text';
  }

  // Check if file is text-based
  isTextFile(ext) {
    const textExts = [
      '.js', '.jsx', '.ts', '.tsx', '.py', '.java', '.cpp', '.c', '.go', '.rs',
      '.php', '.rb', '.swift', '.kt', '.scala', '.md', '.txt', '.json', '.yaml',
      '.yml', '.xml', '.html', '.css', '.scss', '.less', '.sql', '.sh', '.bat',
      '.env', '.gitignore', '.dockerfile', '.vue', '.svelte'
    ];
    
    return textExts.includes(ext) || ext === '';
  }

  // Update fuzzy search index
  updateFuseIndex() {
    const files = Array.from(this.fileIndex.values());
    this.fuseIndex = new Fuse(files, this.fuseOptions);
  }

  // Fuzzy file search like Claude Code's Ctrl+P
  searchFiles(query, maxResults = 10) {
    if (!this.fuseIndex || !query) {
      return [];
    }

    const results = this.fuseIndex.search(query, { limit: maxResults });
    
    return results.map(result => ({
      ...result.item,
      score: result.score,
      matches: result.matches
    }));
  }

  // Get relevant files for a specific context (like Claude Code's smart file selection)
  async getRelevantFiles(context = '', maxFiles = 20) {
    console.log(chalk.blue(`🔍 Finding relevant files for context: "${context}"`));
    
    // Get all files from index
    let files = Array.from(this.fileIndex.values());
    
    // If context provided, search for relevant files
    if (context) {
      const searchResults = this.searchFiles(context, maxFiles * 2);
      files = searchResults.length > 0 ? searchResults : files;
    }

    // Sort by priority and importance
    files.sort((a, b) => {
      const scoreA = (a.priority || 0) + (a.importance || 0);
      const scoreB = (b.priority || 0) + (b.importance || 0);
      return scoreB - scoreA;
    });

    // Return top files
    const topFiles = files.slice(0, maxFiles);
    
    console.log(chalk.green(`✓ Found ${topFiles.length} relevant files`));
    return topFiles;
  }

  // Smart file discovery using globby (like Claude Code's file patterns)
  async discoverFiles(patterns = null) {
    console.log(chalk.blue('🔍 Discovering project files...'));
    
    const defaultPatterns = [
      '**/*.{js,jsx,ts,tsx}',
      '**/*.{py,java,cpp,c,go,rs}',
      '**/*.{md,txt,json,yaml,yml}',
      'package.json',
      'tsconfig.json',
      'README*',
      '.env*',
      'Dockerfile*',
      'docker-compose*'
    ];

    const searchPatterns = patterns || defaultPatterns;
    
    try {
      const files = await globby(searchPatterns, {
        cwd: this.rootDir,
        gitignore: true,
        ignoreFiles: ['.gitignore', '.npmignore'],
        ignore: [
          'node_modules/**',
          '.git/**',
          'dist/**',
          'build/**',
          '.next/**',
          'coverage/**'
        ]
      });

      console.log(chalk.green(`✓ Discovered ${files.length} files`));
      return files.map(file => path.resolve(this.rootDir, file));
      
    } catch (error) {
      console.error(chalk.red(`File discovery failed: ${error.message}`));
      return [];
    }
  }

  // Get file statistics like Claude Code's project overview
  getProjectStats() {
    const files = Array.from(this.fileIndex.values());
    
    const stats = {
      totalFiles: files.length,
      languages: {},
      totalSize: 0,
      recentlyModified: 0
    };

    const oneDayAgo = Date.now() - (24 * 60 * 60 * 1000);

    files.forEach(file => {
      // Language stats
      if (file.language) {
        stats.languages[file.language] = (stats.languages[file.language] || 0) + 1;
      }

      // Size stats
      stats.totalSize += file.size || 0;

      // Recent modifications
      if (file.modified && file.modified.getTime() > oneDayAgo) {
        stats.recentlyModified++;
      }
    });

    return stats;
  }

  // Enhanced file operations using fs-extra
  async ensureFile(filePath) {
    try {
      await fs.ensureFile(filePath);
      console.log(chalk.green(`✓ Ensured file exists: ${filePath}`));
    } catch (error) {
      console.error(chalk.red(`Failed to ensure file: ${error.message}`));
    }
  }

  async copyFile(src, dest) {
    try {
      await fs.copy(src, dest);
      console.log(chalk.green(`✓ Copied: ${src} → ${dest}`));
    } catch (error) {
      console.error(chalk.red(`Copy failed: ${error.message}`));
    }
  }

  async moveFile(src, dest) {
    try {
      await fs.move(src, dest);
      console.log(chalk.green(`✓ Moved: ${src} → ${dest}`));
    } catch (error) {
      console.error(chalk.red(`Move failed: ${error.message}`));
    }
  }

  async readFileContents(filePath) {
    try {
      const content = await fs.readFile(filePath, 'utf8');
      return content;
    } catch (error) {
      console.error(chalk.red(`Read failed: ${error.message}`));
      return null;
    }
  }

  async writeFileContents(filePath, content) {
    try {
      await fs.writeFile(filePath, content, 'utf8');
      console.log(chalk.green(`✓ Written: ${filePath}`));
    } catch (error) {
      console.error(chalk.red(`Write failed: ${error.message}`));
    }
  }

  // Cleanup
  async close() {
    if (this.watcher) {
      await this.watcher.close();
      console.log(chalk.gray('👁️  File watcher stopped'));
    }
  }
}