# 📦 NovaCode Dependencies Mapping - Complete Implementation Plan

## 🎯 Goal: Implement Every Library Claude Code & Copilot CLI Use

Based on research of actual Claude Code (`@anthropic-ai/claude-code`) and GitHub Copilot CLI packages, plus common AI/CLI tool patterns.

---

## 🧠 **CONTENT EXTRACTION & WEB READING** (Claude Code Core)

### ✅ Already Implemented
- `@mozilla/readability` - Firefox Reader View extraction (Claude Code's method)
- `metascraper` + plugins - Professional metadata extraction framework  
- `turndown` - HTML to Markdown conversion (industry standard)
- `playwright` - JavaScript-heavy sites automation
- `jsdom` - Server-side DOM manipulation
- `cheerio` - jQuery-like HTML parsing

### 🔄 Need to Add/Fix
- `@img/sharp-*` - Image processing (Claude Code's optional deps)
- `node-fetch` - Better HTTP client (alternative to axios)
- `puppeteer` - Alternative browser automation (more stable than playwright for some sites)
- `readability-js` - Alternative readability implementation
- `html-to-text` - Plain text extraction from HTML

**Purpose**: Read and extract content from web pages just like Claude Code does

---

## 🖥️ **TERMINAL UI & CLI EXPERIENCE** (Copilot CLI Style)

### ✅ Already Implemented  
- `ink` - React for CLI components (modern terminal UI)
- `chalk` - Terminal colors and styling
- `@inquirer/prompts` - Interactive CLI prompts
- `commander` - Command-line interface framework

### 🔄 Need to Add
- `ora` - Elegant terminal spinners (already in package.json)
- `boxen` - Create boxes in terminal output
- `cli-table3` - Beautiful terminal tables
- `figlet` - ASCII art text for branding
- `gradient-string` - Colorful gradient text
- `terminal-image` - Display images in terminal
- `blessed` - Full terminal UI framework (alternative to ink)
- `enquirer` - Alternative to inquirer with more features

**Purpose**: Create beautiful, responsive terminal experience like Copilot CLI

---

## 🌐 **WEB SEARCH & HTTP** (Better than DuckDuckGo redirects)

### ✅ Currently Have
- `axios` - HTTP client

### 🔄 Need to Add/Replace
- `node-fetch` - Alternative HTTP client with better stream support
- `got` - Human-friendly HTTP client with retry logic
- `ky` - Tiny HTTP client with timeout/retry
- `search-google` - Direct Google search without redirects
- `google-it` - Google search results scraper
- `bing-scraper` - Bing search results  
- `scraperapi-sdk` - Professional scraping service
- `crawlee` - Web scraping framework (by Apify)
- `x-ray` - Web scraper with clean API

**Purpose**: Fix the DuckDuckGo redirect issue and get real search results

---

## 🐙 **GITHUB INTEGRATION** (Copilot CLI Level)

### ✅ Already Implemented
- `@octokit/rest` - GitHub API client

### 🔄 Need to Add
- `@octokit/auth-app` - GitHub App authentication
- `@octokit/auth-token` - Token authentication  
- `@octokit/plugin-retry` - Retry failed requests
- `@octokit/plugin-throttling` - Rate limiting
- `github-url-from-git` - Extract GitHub URLs from git remotes
- `parse-github-url` - Parse GitHub repository URLs
- `simple-git` - Git operations from Node.js

**Purpose**: Complete GitHub workflow integration like Copilot CLI

---

## 🔧 **MODEL CONTEXT PROTOCOL (MCP)** (Claude Desktop Compatible)

### ✅ Already Implemented
- `@modelcontextprotocol/sdk` - MCP protocol implementation

### 🔄 Need to Add
- `ws` - WebSocket client/server for MCP transport
- `json-rpc-2.0` - JSON-RPC protocol implementation
- `uuid` - Generate unique identifiers for MCP messages
- `zod` - Schema validation (already have)
- `ajv` - Alternative JSON schema validator

**Purpose**: Full Claude Desktop ecosystem compatibility

---

## 📁 **FILE SYSTEM & PROJECT MANAGEMENT** (Auto-add improvements)

### ✅ Currently Have
- `fast-glob` - File pattern matching
- `ignore` - .gitignore parsing
- `minimatch` - Glob pattern matching

### 🔄 Need to Add
- `chokidar` - File system watcher (watch for file changes)
- `fs-extra` - Enhanced file system operations
- `globby` - User-friendly globbing
- `find-up` - Find files by walking up parent directories
- `pkg-dir` - Find root directory of a Node.js project
- `read-pkg` - Read package.json files
- `write-pkg` - Write package.json files
- `del` - Delete files and directories
- `make-dir` - Make directories recursively

**Purpose**: Better auto-file detection and project understanding

---

## ⚡ **PROCESS & COMMAND EXECUTION** (Like Copilot CLI)

### ✅ Currently Have
- `execa` - Better child_process execution
- `tree-kill` - Kill process trees

### 🔄 Need to Add
- `cross-spawn` - Cross-platform spawn
- `which` - Find executable files in PATH
- `shell-quote` - Quote shell commands safely
- `strip-ansi` - Strip ANSI escape codes
- `escape-string-regexp` - Escape RegExp special characters

**Purpose**: Safe command execution and output processing

---

## 📊 **DATA PROCESSING & UTILITIES** (Professional tools)

### ✅ Currently Have
- `yaml` - YAML parsing

### 🔄 Need to Add
- `lodash` - Utility library (or use es-toolkit for modern alternative)
- `ramda` - Functional programming utilities
- `date-fns` - Date manipulation library
- `ms` - Parse time strings to milliseconds
- `semver` - Semantic version parsing
- `validate-npm-package-name` - Validate npm package names
- `pluralize` - Pluralize and singularize words
- `humanize-duration` - Human-readable durations

**Purpose**: Data manipulation and formatting utilities

---

## 🔍 **SEARCH & FUZZY MATCHING** (Smart file/content finding)

### 🔄 Need to Add
- `fuse.js` - Fuzzy search library
- `fuzzy` - Fuzzy string matching
- `leven` - Levenshtein distance (edit distance)
- `string-similarity` - String similarity algorithms
- `match-sorter` - Sort matches by relevance
- `lunr` - Full-text search engine
- `flexsearch` - Fast full-text search

**Purpose**: Smart search within codebases and content

---

## 🎨 **SYNTAX HIGHLIGHTING & CODE** (Code processing)

### 🔄 Need to Add
- `highlight.js` - Syntax highlighting
- `prismjs` - Alternative syntax highlighting
- `shiki` - Beautiful syntax highlighter
- `prettier` - Code formatting
- `@babel/parser` - JavaScript/TypeScript parsing
- `@typescript-eslint/parser` - TypeScript parsing
- `tree-sitter` - Incremental parsing library
- `acorn` - JavaScript parser

**Purpose**: Code understanding and beautiful display

---

## 🔐 **SECURITY & VALIDATION** (Professional standards)

### ✅ Currently Have
- `zod` - Schema validation

### 🔄 Need to Add
- `validator` - String validation library
- `joi` - Alternative schema validation
- `ajv` - JSON schema validation
- `helmet` - Security headers (for web interfaces)
- `bcrypt` - Password hashing
- `jsonwebtoken` - JWT implementation
- `crypto-js` - Cryptographic utilities

**Purpose**: Input validation and security

---

## 📈 **MONITORING & DEBUGGING** (Professional tooling)

### 🔄 Need to Add
- `debug` - Debug utility
- `winston` - Logging library
- `pino` - Fast JSON logger
- `node-cron` - Cron job scheduler
- `p-limit` - Limit concurrency
- `p-queue` - Promise queue
- `bottleneck` - Rate limiter
- `memory-usage` - Memory usage monitoring

**Purpose**: Debugging, logging, and performance monitoring

---

## 🧪 **TESTING & QUALITY** (Development tools)

### 🔄 Need to Add
- `vitest` - Fast test runner
- `jest` - Alternative test framework
- `eslint` - Code linting
- `typescript` - TypeScript support
- `@types/node` - Node.js type definitions
- `nodemon` - Development file watcher
- `ts-node` - TypeScript execution

**Purpose**: Code quality and development experience

---

## 🚀 **IMPLEMENTATION PLAN**

### Phase 1: Fix Web Search (Priority 1)
1. Replace DuckDuckGo with `google-it` or `search-google`
2. Add `crawlee` for robust web scraping
3. Implement `node-fetch` for better HTTP handling

### Phase 2: Enhanced UI (Priority 2)  
1. Add `boxen` for beautiful terminal boxes
2. Implement `cli-table3` for data display
3. Add `figlet` for NovaCode branding

### Phase 3: Better File Handling (Priority 3)
1. Add `chokidar` for file watching
2. Implement `fs-extra` for better file operations
3. Add fuzzy search with `fuse.js`

### Phase 4: Advanced Features (Priority 4)
1. Code highlighting with `shiki`
2. Better GitHub integration
3. Enhanced MCP protocol support

---

## 💡 **Next Steps**

1. **Start with Phase 1** - Fix the web search issue first
2. **Implement one library at a time** - Add, test, commit each one
3. **Document each addition** - Explain what it does and why we need it
4. **Keep backwards compatibility** - Don't break existing functionality

Ready to implement these one by one? Let's start with fixing the web search! 🎯