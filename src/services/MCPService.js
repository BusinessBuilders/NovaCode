import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import { WebSearchService } from './WebSearchService.js';
import { GitHubService } from './GitHubService.js';
import { FileManager } from './FileManager.js';
import chalk from 'chalk';
import { execa } from 'execa';

export class MCPService {
  constructor(options = {}) {
    this.options = options;
    this.server = new Server(
      {
        name: 'novacode-mcp-server',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
          resources: {},
          prompts: {},
        },
      }
    );
    
    this.webSearch = new WebSearchService();
    this.githubService = new GitHubService();
    this.fileManager = new FileManager(options.rootDir || process.cwd());
    
    this.setupTools();
    this.setupResources();
    this.setupPrompts();
  }

  setupTools() {
    // Web Search Tool
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;
      
      switch (name) {
        case 'web_search':
          return await this.handleWebSearch(args);
        case 'search_code':
          return await this.handleCodeSearch(args);
        case 'search_docs':
          return await this.handleDocsSearch(args);
        case 'github_search':
          return await this.handleGitHubSearch(args);
        case 'github_pr':
          return await this.handleGitHubPR(args);
        case 'github_issues':
          return await this.handleGitHubIssues(args);
        case 'run_command':
          return await this.handleRunCommand(args);
        case 'analyze_file':
          return await this.handleAnalyzeFile(args);
        case 'project_structure':
          return await this.handleProjectStructure(args);
        default:
          throw new Error(`Unknown tool: ${name}`);
      }
    });

    // Register tool schemas
    this.registerTools();
  }

  registerTools() {
    const tools = [
      {
        name: 'web_search',
        description: 'Search the web for information on any topic',
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Search query' },
            maxResults: { type: 'number', description: 'Maximum number of results', default: 5 },
            includeSummary: { type: 'boolean', description: 'Include page content summary', default: true }
          },
          required: ['query']
        }
      },
      {
        name: 'search_code',
        description: 'Search for code examples and repositories',
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Code search query' },
            language: { type: 'string', description: 'Programming language filter' },
            maxResults: { type: 'number', description: 'Maximum results', default: 5 }
          },
          required: ['query']
        }
      },
      {
        name: 'search_docs',
        description: 'Search for documentation and guides',
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Documentation search query' },
            framework: { type: 'string', description: 'Framework or technology name' },
            maxResults: { type: 'number', description: 'Maximum results', default: 5 }
          },
          required: ['query']
        }
      },
      {
        name: 'github_search',
        description: 'Search GitHub repositories, issues, and code',
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'GitHub search query' },
            type: { 
              type: 'string', 
              enum: ['repositories', 'code', 'issues', 'users'],
              description: 'Type of GitHub content to search'
            },
            language: { type: 'string', description: 'Programming language filter' },
            maxResults: { type: 'number', description: 'Maximum results', default: 10 }
          },
          required: ['query', 'type']
        }
      },
      {
        name: 'github_pr',
        description: 'Create, list, or manage GitHub pull requests',
        inputSchema: {
          type: 'object',
          properties: {
            action: { 
              type: 'string', 
              enum: ['list', 'create', 'get', 'merge'],
              description: 'Action to perform'
            },
            owner: { type: 'string', description: 'Repository owner' },
            repo: { type: 'string', description: 'Repository name' },
            title: { type: 'string', description: 'PR title (for create)' },
            body: { type: 'string', description: 'PR body (for create)' },
            head: { type: 'string', description: 'Head branch (for create)' },
            base: { type: 'string', description: 'Base branch (for create)' },
            prNumber: { type: 'number', description: 'PR number (for get/merge)' }
          },
          required: ['action']
        }
      },
      {
        name: 'github_issues',
        description: 'List, create, or manage GitHub issues',
        inputSchema: {
          type: 'object',
          properties: {
            action: { 
              type: 'string', 
              enum: ['list', 'create', 'get', 'update', 'close'],
              description: 'Action to perform'
            },
            owner: { type: 'string', description: 'Repository owner' },
            repo: { type: 'string', description: 'Repository name' },
            title: { type: 'string', description: 'Issue title' },
            body: { type: 'string', description: 'Issue body' },
            labels: { type: 'array', items: { type: 'string' }, description: 'Issue labels' },
            issueNumber: { type: 'number', description: 'Issue number' }
          },
          required: ['action']
        }
      },
      {
        name: 'run_command',
        description: 'Execute a shell command in the project directory',
        inputSchema: {
          type: 'object',
          properties: {
            command: { type: 'string', description: 'Command to execute' },
            cwd: { type: 'string', description: 'Working directory' },
            timeout: { type: 'number', description: 'Timeout in milliseconds', default: 30000 }
          },
          required: ['command']
        }
      },
      {
        name: 'analyze_file',
        description: 'Analyze a file for structure, dependencies, and metrics',
        inputSchema: {
          type: 'object',
          properties: {
            filePath: { type: 'string', description: 'Path to the file to analyze' },
            analysisType: { 
              type: 'string', 
              enum: ['structure', 'dependencies', 'metrics', 'all'],
              description: 'Type of analysis to perform'
            }
          },
          required: ['filePath']
        }
      },
      {
        name: 'project_structure',
        description: 'Get an overview of the project structure and key files',
        inputSchema: {
          type: 'object',
          properties: {
            maxDepth: { type: 'number', description: 'Maximum directory depth', default: 3 },
            includeHidden: { type: 'boolean', description: 'Include hidden files', default: false }
          }
        }
      }
    ];

    // Register each tool
    tools.forEach(tool => {
      console.log(chalk.blue(`🔧 Registered MCP tool: ${tool.name}`));
    });
  }

  setupResources() {
    // Resources provide access to external data
    // We'll add project files, git info, etc.
  }

  setupPrompts() {
    // Prompts provide reusable prompt templates
    // We'll add coding, debugging, review prompts, etc.
  }

  // Tool Handlers

  async handleWebSearch(args) {
    const { query, maxResults = 5, includeSummary = true } = args;
    
    try {
      const results = await this.webSearch.search(query, { maxResults, includeSummary });
      
      return {
        content: [
          {
            type: 'text',
            text: `Found ${results.length} search results for "${query}":\n\n` +
                  results.map((result, i) => 
                    `${i + 1}. **${result.title}**\n` +
                    `   URL: ${result.url}\n` +
                    `   ${result.snippet}\n` +
                    (result.summary ? `   Summary: ${result.summary}\n` : '') +
                    `   Source: ${result.source}\n`
                  ).join('\n')
          }
        ]
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Error performing web search: ${error.message}`
          }
        ],
        isError: true
      };
    }
  }

  async handleCodeSearch(args) {
    const { query, language, maxResults = 5 } = args;
    
    try {
      const results = await this.webSearch.searchCode(query, language, { maxResults });
      
      return {
        content: [
          {
            type: 'text',
            text: `Found ${results.length} code examples for "${query}"${language ? ` in ${language}` : ''}:\n\n` +
                  results.map((result, i) => 
                    `${i + 1}. **${result.title}**\n` +
                    `   URL: ${result.url}\n` +
                    `   ${result.snippet}\n`
                  ).join('\n')
          }
        ]
      };
    } catch (error) {
      return {
        content: [{ type: 'text', text: `Error searching code: ${error.message}` }],
        isError: true
      };
    }
  }

  async handleDocsSearch(args) {
    const { query, framework, maxResults = 5 } = args;
    
    try {
      const results = await this.webSearch.searchDocs(query, framework, { maxResults });
      
      return {
        content: [
          {
            type: 'text',
            text: `Found ${results.length} documentation results for "${query}"${framework ? ` (${framework})` : ''}:\n\n` +
                  results.map((result, i) => 
                    `${i + 1}. **${result.title}**\n` +
                    `   URL: ${result.url}\n` +
                    `   ${result.snippet}\n` +
                    (result.summary ? `   Summary: ${result.summary}\n` : '')
                  ).join('\n')
          }
        ]
      };
    } catch (error) {
      return {
        content: [{ type: 'text', text: `Error searching documentation: ${error.message}` }],
        isError: true
      };
    }
  }

  async handleGitHubSearch(args) {
    // Implement GitHub search using Octokit
    return { content: [{ type: 'text', text: 'GitHub search not yet implemented' }] };
  }

  async handleGitHubPR(args) {
    // Implement GitHub PR operations
    return { content: [{ type: 'text', text: 'GitHub PR operations not yet implemented' }] };
  }

  async handleGitHubIssues(args) {
    // Implement GitHub Issues operations
    return { content: [{ type: 'text', text: 'GitHub Issues operations not yet implemented' }] };
  }

  async handleRunCommand(args) {
    const { command, cwd = process.cwd(), timeout = 30000 } = args;
    
    try {
      console.log(chalk.yellow(`🔧 Running: ${command}`));
      
      const result = await execa('sh', ['-c', command], {
        cwd,
        timeout,
        stdio: 'pipe'
      });
      
      return {
        content: [
          {
            type: 'text',
            text: `Command executed successfully:\n\n` +
                  `$ ${command}\n\n` +
                  `Exit code: ${result.exitCode}\n\n` +
                  `Output:\n${result.stdout}\n\n` +
                  (result.stderr ? `Stderr:\n${result.stderr}\n` : '')
          }
        ]
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Command failed:\n\n` +
                  `$ ${command}\n\n` +
                  `Exit code: ${error.exitCode}\n\n` +
                  `Error: ${error.message}\n\n` +
                  (error.stdout ? `Output:\n${error.stdout}\n\n` : '') +
                  (error.stderr ? `Stderr:\n${error.stderr}\n` : '')
          }
        ],
        isError: true
      };
    }
  }

  async handleAnalyzeFile(args) {
    const { filePath, analysisType = 'all' } = args;
    
    try {
      const content = await this.fileManager.getFileContent(filePath);
      const analysis = this.analyzeFileContent(content, filePath, analysisType);
      
      return {
        content: [
          {
            type: 'text',
            text: `Analysis of ${filePath}:\n\n${analysis}`
          }
        ]
      };
    } catch (error) {
      return {
        content: [{ type: 'text', text: `Error analyzing file: ${error.message}` }],
        isError: true
      };
    }
  }

  async handleProjectStructure(args) {
    const { maxDepth = 3, includeHidden = false } = args;
    
    try {
      const files = await this.fileManager.getAllFiles();
      const structure = this.generateProjectStructure(files, maxDepth, includeHidden);
      
      return {
        content: [
          {
            type: 'text',
            text: `Project Structure:\n\n${structure}`
          }
        ]
      };
    } catch (error) {
      return {
        content: [{ type: 'text', text: `Error analyzing project structure: ${error.message}` }],
        isError: true
      };
    }
  }

  analyzeFileContent(content, filePath, analysisType) {
    // Simple file analysis - can be enhanced with AST parsing
    const lines = content.split('\n');
    const ext = filePath.split('.').pop();
    
    let analysis = `File: ${filePath}\n`;
    analysis += `Type: ${ext}\n`;
    analysis += `Lines: ${lines.length}\n`;
    analysis += `Size: ${content.length} characters\n\n`;
    
    if (analysisType === 'structure' || analysisType === 'all') {
      // Analyze structure (functions, classes, etc.)
      const functions = content.match(/function\s+\w+|def\s+\w+|class\s+\w+/g) || [];
      analysis += `Functions/Classes: ${functions.length}\n`;
      if (functions.length > 0) {
        analysis += `- ${functions.slice(0, 10).join('\n- ')}\n`;
      }
      analysis += '\n';
    }
    
    if (analysisType === 'dependencies' || analysisType === 'all') {
      // Analyze imports/dependencies
      const imports = content.match(/import\s+.*|require\s*\(.*?\)|#include\s+.*|using\s+.*/g) || [];
      analysis += `Dependencies: ${imports.length}\n`;
      if (imports.length > 0) {
        analysis += `- ${imports.slice(0, 10).join('\n- ')}\n`;
      }
      analysis += '\n';
    }
    
    return analysis;
  }

  generateProjectStructure(files, maxDepth, includeHidden) {
    const tree = {};
    
    for (const file of files) {
      if (!includeHidden && file.startsWith('.')) continue;
      
      const parts = file.split('/');
      if (parts.length > maxDepth) continue;
      
      let current = tree;
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        if (!current[part]) {
          current[part] = i === parts.length - 1 ? null : {};
        }
        current = current[part];
      }
    }
    
    return this.formatTree(tree, '', 0);
  }

  formatTree(node, prefix, depth) {
    let result = '';
    const entries = Object.entries(node).sort(([a], [b]) => {
      const aIsFile = node[a] === null;
      const bIsFile = node[b] === null;
      if (aIsFile !== bIsFile) return aIsFile ? 1 : -1;
      return a.localeCompare(b);
    });
    
    for (let i = 0; i < entries.length; i++) {
      const [name, children] = entries[i];
      const isLast = i === entries.length - 1;
      const connector = isLast ? '└── ' : '├── ';
      
      result += prefix + connector + name + '\n';
      
      if (children) {
        const nextPrefix = prefix + (isLast ? '    ' : '│   ');
        result += this.formatTree(children, nextPrefix, depth + 1);
      }
    }
    
    return result;
  }

  async start() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.log(chalk.green('🚀 MCP Server started'));
  }
}