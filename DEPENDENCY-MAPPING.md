# NovaCode Dependency Mapping

This document maps the key dependencies used by Claude Code, GitHub Copilot, and our NovaCode implementation.

## Claude Code Dependencies (from ChatIDE & Anthropic extensions)

### Core AI Libraries
- `@anthropic-ai/sdk` - Official Anthropic SDK for Claude API
- `@anthropic-ai/claude-code` - Claude Code specific functionality
- `openai` - OpenAI SDK (for GPT models support)

### VS Code Integration
- `vscode` - VS Code extension API
- `@vscode/extension-telemetry` - Telemetry support
- `@vscode/l10n` - Localization support

### Development Tools
- `typescript` - TypeScript compiler
- `webpack` - Module bundler
- `ts-loader` - TypeScript loader for webpack
- `eslint` - Code linting
- `mocha` - Testing framework

### Utilities
- `marked` - Markdown parser
- `dotenv` - Environment variable loading

## GitHub Copilot Dependencies (from official package.json)

### Core AI & Language Models
- `@github/copilot` - Core Copilot functionality
- `@vscode/copilot-api` - Copilot API bindings
- `@microsoft/tiktokenizer` - Token counting for OpenAI models
- `@google/genai` - Google Gemini AI integration
- `@anthropic-ai/sdk` - Anthropic Claude integration
- `undici` - HTTP client for API calls

### VS Code Platform
- `@vscode/extension-telemetry` - Extension telemetry
- `@vscode/l10n` - Localization framework
- `@vscode/prompt-tsx` - Prompt rendering framework
- `@vscode/tree-sitter-wasm` - Code parsing
- `@vscode/lsif-language-service` - Language service support
- `vscode-languageserver-protocol` - Language server protocol
- `vscode-languageserver-textdocument` - Text document support
- `vscode-languageserver-types` - Language server types

### Search & Indexing
- `@c4312/scip` - SCIP (Source Code Intelligence Protocol)
- `@vscode/zeromq` - ZeroMQ for inter-process communication
- `lru-cache` - LRU caching
- `picomatch` - Pattern matching

### Code Processing
- `diff` - Text diffing algorithms
- `ignore` - .gitignore-style pattern matching
- `@humanwhocodes/gitignore-to-minimatch` - Convert gitignore to minimatch
- `minimatch` - File pattern matching
- `isbinaryfile` - Binary file detection
- `jsonc-parser` - JSON with comments parser

### Terminal & Process
- `@xterm/headless` - Headless terminal emulation
- `@parcel/watcher` - File system watching
- `web-tree-sitter` - Tree-sitter parsing in web workers

### UI & Rendering  
- `markdown-it` - Markdown processing
- `shiki` - Syntax highlighting
- `monaco-editor` - Monaco code editor
- `@fluentui/react-components` - Microsoft Fluent UI components
- `react` & `react-dom` - React framework

### Development & Testing
- `typescript` - TypeScript compiler
- `esbuild` - Fast JavaScript bundler
- `eslint` - Code linting
- `vitest` - Testing framework
- `playwright` - Browser automation for testing
- `mocha` - Additional testing framework
- `sinon` - Test spies/stubs/mocks

### Utilities
- `ajv` - JSON schema validation
- `js-yaml` - YAML parser
- `tar` - TAR file handling
- `glob` - File globbing
- `rimraf` - Cross-platform rm -rf
- `open` - Open URLs/files

## NovaCode Current Dependencies

### Node.js Core
- `chalk` - Terminal colors and styling
- `chokidar` - File system watching
- `commander` - CLI argument parsing
- `inquirer` - Interactive CLI prompts

### Search & Web Integration
- `axios` - HTTP client
- `cheerio` - Server-side HTML parsing
- `puppeteer` - Browser automation
- `jsdom` - DOM implementation

### AI & APIs
- Currently using Python backend (Aider)
- Need to integrate the dependencies above

## Implementation Strategy for NovaCode

### Phase 1: Core Dependencies (High Priority)
1. **AI Integration**
   - `@anthropic-ai/sdk` - For Claude API
   - `@microsoft/tiktokenizer` - Token counting
   - `undici` - HTTP client

2. **VS Code Platform**
   - `@vscode/extension-telemetry`
   - `@vscode/l10n` 
   - `vscode-languageserver-protocol`

3. **Code Processing**
   - `diff` - For file diffing
   - `ignore` - Pattern matching
   - `jsonc-parser` - JSON parsing

### Phase 2: Enhanced Features (Medium Priority)
1. **Search & Indexing**
   - `lru-cache` - Caching
   - `@c4312/scip` - Code intelligence
   - `web-tree-sitter` - Code parsing

2. **UI Components**
   - `markdown-it` - Markdown processing
   - `shiki` - Syntax highlighting
   - `monaco-editor` - Code editor integration

### Phase 3: Advanced Features (Lower Priority)
1. **Terminal Integration**
   - `@xterm/headless` - Terminal emulation

2. **Development Tools**
   - Enhanced testing with `vitest`
   - Better bundling with `esbuild`

### Key Differences to Address

1. **Claude Code** uses simpler dependencies focused on basic chat functionality
2. **GitHub Copilot** has extensive VS Code integration and advanced language services
3. **NovaCode** should combine the best of both:
   - Claude's simplicity for chat interface
   - Copilot's advanced code intelligence features
   - Our own enhanced search and automation capabilities

### Installation Priority

Install in this order to minimize conflicts:
1. Core VS Code APIs and telemetry
2. AI SDKs (Anthropic, OpenAI) 
3. Code processing utilities
4. Search and indexing libraries
5. UI and rendering components
6. Development and testing tools

This ensures we build a solid foundation before adding advanced features.