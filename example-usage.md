# 🚀 NovaCode Enhanced Usage Examples

NovaCode now includes **Web Search** and **MCP (Model Context Protocol)** support, making it a complete Claude Code / GitHub Copilot experience!

## 🌐 Web Search Features

### Basic Web Search
```bash
# Search the web directly from NovaCode
nova web-search "React hooks tutorial"
nova web-search "Python async programming best practices"

# Search for code examples
nova web-search --code "JWT authentication Node.js"
nova web-search --code "async/await error handling"

# Search for documentation
nova web-search --docs "TypeScript generics"
nova web-search --docs "Docker compose examples"
```

### GitHub Integration
```bash
# Search GitHub repositories
nova github repos "AI pair programming"
nova github repos --query "language:javascript AI"

# List your repositories
nova github repos

# Check pull requests
nova github prs owner/repo-name

# List issues
nova github issues owner/repo-name
```

## 🔧 MCP (Model Context Protocol) Features

### Start as MCP Server
```bash
# Run NovaCode as an MCP server
nova mcp-server

# This allows other applications to use NovaCode's capabilities
# via the standardized MCP protocol
```

### Interactive Commands (within NovaCode chat)
```
nova> /help
🔧 NovaCode Commands:
  /help          - Show this help
  /files         - Show current files in context
  /search        - Interactive file search
  /add <file>    - Add file to context
  /remove <file> - Remove file from context

🌐 Web & Search Commands:
  /web <query>   - Search the web
  /code <query>  - Search for code examples
  /docs <query>  - Search documentation

🐙 GitHub Commands:
  /github repos <query>     - Search repositories
  /github prs <owner/repo>  - List pull requests
  /github issues <owner/repo> - List issues

⚙️  System Commands:
  /exit          - Exit NovaCode
```

### Example Interactive Session
```
$ nova
🚀 NovaCode CLI
Working directory: /my/project

🔍 Auto-detecting project files...
✓ Added src/main.js
✓ Added package.json
✓ Added README.md

💬 Ready to chat! (Type "exit" to quit, "/help" for commands)

nova> I need to implement JWT authentication in my Express app

✓ Auto-added src/auth.js
✓ Auto-added src/middleware/auth.js

📝 Response:
I'll help you implement JWT authentication...

nova> /code JWT Express.js middleware examples

🔍 Searching code: "JWT Express.js middleware examples"

💻 Code Results:
1. **JWT Authentication Middleware for Express.js**
   URL: https://github.com/example/jwt-express
   Code example showing JWT verification middleware...

2. **Secure JWT Implementation with Express**
   URL: https://stackoverflow.com/questions/...
   Complete JWT auth flow with refresh tokens...

nova> /docs "JWT best practices security"

📚 Documentation Results:
1. **JWT Security Best Practices - Auth0**
   URL: https://auth0.com/blog/jwt-security-best-practices
   Summary: Comprehensive guide covering token storage, validation, 
   expiration, and common security pitfalls to avoid...

nova> /github repos "JWT Express middleware"

📦 GitHub Repositories:
1. auth0/express-jwt
   Express middleware that validates JsonWebTokens and sets req.user
   https://github.com/auth0/express-jwt
   ⭐ 2,847 stars, 🍴 394 forks • JavaScript

2. expressjs/express-jwt-permissions
   Middleware for JWT-based permissions in Express
   https://github.com/expressjs/express-jwt-permissions
   ⭐ 156 stars, 🍴 23 forks • JavaScript
```

## 🎯 MCP Integration with Claude Desktop

NovaCode can be used as an MCP server with Claude Desktop:

### 1. Configure Claude Desktop
Add to your `claude_desktop_config.json`:
```json
{
  "mcpServers": {
    "novacode": {
      "command": "nova",
      "args": ["mcp-server"],
      "cwd": "/path/to/your/project"
    }
  }
}
```

### 2. Available MCP Tools

NovaCode provides these tools via MCP:

- **`web_search`** - Search the web for information
- **`search_code`** - Find code examples and repositories  
- **`search_docs`** - Search documentation and guides
- **`github_search`** - Search GitHub repositories, code, issues
- **`github_pr`** - Create and manage pull requests
- **`github_issues`** - Create and manage GitHub issues
- **`run_command`** - Execute shell commands safely
- **`analyze_file`** - Analyze code structure and dependencies
- **`project_structure`** - Get project overview and key files

### 3. Claude Desktop Usage
Once configured, you can ask Claude:

```
"Search for React performance optimization techniques"
→ Uses web_search tool

"Find GitHub repositories about AI pair programming"  
→ Uses github_search tool

"Show me the structure of this project"
→ Uses project_structure tool

"Run the tests and show me the results"
→ Uses run_command tool
```

## 🔑 Environment Setup

### Required Environment Variables
```bash
# Optional: For enhanced web search
export SERP_API_KEY="your_serpapi_key"
export BING_SEARCH_API_KEY="your_bing_key"

# For GitHub integration
export GITHUB_TOKEN="your_github_token"

# For AI models
export ANTHROPIC_API_KEY="your_claude_key"
export OPENAI_API_KEY="your_openai_key"
```

### GitHub Token Permissions
Your GitHub token should have these permissions:
- `repo` - Access to repositories
- `read:user` - Read user profile
- `read:org` - Read organization data

## 🎨 Advanced Features

### Custom Search Providers
NovaCode supports multiple search providers:
- **DuckDuckGo** (default, no API key needed)
- **SerpAPI** (Google search with API key)
- **Bing Search API** (Microsoft search with API key)

### Smart Context Management
- **Auto-file detection** - Mentions files → automatically added
- **Priority scoring** - Important files (main.js, index.py) get higher priority
- **Ignore patterns** - Respects .gitignore and .aiderignore
- **Smart filtering** - Excludes node_modules, build artifacts, etc.

### Project Initialization
```bash
nova init
🚀 Initializing NovaCode in your project
Detected project type: Node.js
? Select default AI model: Claude 3.5 Sonnet (Recommended)
? Enable automatic file addition (Claude/Copilot style)? Yes
? Include test files in context by default? No
? Maximum files to include in context automatically: 10
✅ NovaCode initialization complete!
```

## 🚀 The Complete Experience

NovaCode now provides:

✅ **Auto-file access** - No more `/add` commands  
✅ **Web search integration** - Real-time information access  
✅ **GitHub deep integration** - Repository, PR, and issue management  
✅ **MCP protocol support** - Integrate with Claude Desktop and other MCP clients  
✅ **Modern terminal UI** - Beautiful, responsive interface  
✅ **Smart context management** - Intelligent file prioritization  
✅ **Professional workflows** - Git operations, project initialization  

**NovaCode is now the complete Claude Code / GitHub Copilot CLI experience! 🎯**