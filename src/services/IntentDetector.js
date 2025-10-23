import chalk from 'chalk';

export class IntentDetector {
  constructor() {
    // Patterns for detecting different intents
    this.searchPatterns = [
      /search\s+(?:the\s+web\s+for\s+|for\s+)?(.+)/i,
      /look\s+up\s+(.+)/i,
      /find\s+(?:information\s+about\s+)?(.+)/i,
      /what\s+is\s+(.+)/i,
      /how\s+to\s+(.+)/i,
      /tell\s+me\s+about\s+(.+)/i,
      /research\s+(.+)/i,
      /^(.+)\?$/,  // Questions ending with ?
    ];

    this.codeSearchPatterns = [
      /(?:find|search|look\s+for|show\s+me)\s+(?:code|examples?|implementations?)\s+(?:for\s+|of\s+)?(.+)/i,
      /how\s+(?:do\s+I|to)\s+(?:implement|code|write|create)\s+(.+)/i,
      /(?:give\s+me\s+)?(?:code\s+)?examples?\s+(?:of\s+|for\s+)?(.+)/i,
      /show\s+me\s+how\s+to\s+(?:code|implement|write)\s+(.+)/i,
    ];

    this.docsPatterns = [
      /(?:find|search|look\s+for)\s+(?:documentation|docs|reference|guide|tutorial)\s+(?:for\s+|on\s+|about\s+)?(.+)/i,
      /(?:how\s+to\s+use|documentation\s+for|docs\s+for|reference\s+for)\s+(.+)/i,
      /(?:official\s+)?(?:documentation|docs|guide|tutorial|reference)\s+(?:for\s+|on\s+|about\s+)?(.+)/i,
    ];

    this.githubPatterns = [
      /(?:find|search|look\s+for|show\s+me)\s+(?:github\s+)?(?:repositories|repos?|projects?)\s+(?:for\s+|about\s+|on\s+)?(.+)/i,
      /(?:show\s+me\s+)?(?:github\s+)?repos?\s+(?:for\s+|about\s+|on\s+)?(.+)/i,
      /(?:list|show)\s+(?:my\s+)?(?:repositories|repos?|pull\s+requests?|prs?|issues?)/i,
      /(?:create|open)\s+(?:a\s+)?(?:pull\s+request|pr|issue)/i,
    ];

    this.filePatterns = [
      /(?:show|display|open|read|view|analyze)\s+(?:the\s+)?(?:file\s+)?(.+\.(?:js|py|json|md|txt|css|html|ts|jsx|tsx))/i,
      /(?:what\s+is\s+in|contents?\s+of)\s+(.+\.(?:js|py|json|md|txt|css|html|ts|jsx|tsx))/i,
      /(?:analyze|examine|inspect)\s+(.+\.(?:js|py|json|md|txt|css|html|ts|jsx|tsx))/i,
    ];

    this.commandPatterns = [
      /(?:run|execute)\s+(.+)/i,
      /(?:install|npm\s+install|pip\s+install)\s+(.+)/i,
      /(?:test|tests?|testing)/i,
      /(?:build|compile)/i,
      /(?:deploy|deployment)/i,
    ];
  }

  detectIntent(input) {
    const normalizedInput = input.trim();
    
    // Check for explicit commands first (highest priority)
    if (normalizedInput.startsWith('/')) {
      return { type: 'command', query: normalizedInput };
    }

    // Check for file operations
    for (const pattern of this.filePatterns) {
      const match = normalizedInput.match(pattern);
      if (match) {
        return { 
          type: 'file', 
          action: 'analyze',
          target: match[1] || match[2] || match[0],
          query: normalizedInput
        };
      }
    }

    // Check for command execution
    for (const pattern of this.commandPatterns) {
      const match = normalizedInput.match(pattern);
      if (match) {
        return { 
          type: 'command_execution', 
          command: match[1] || normalizedInput,
          query: normalizedInput
        };
      }
    }

    // Check for GitHub operations
    for (const pattern of this.githubPatterns) {
      const match = normalizedInput.match(pattern);
      if (match) {
        return { 
          type: 'github', 
          action: this.determineGitHubAction(normalizedInput),
          query: match[1] || normalizedInput,
          originalQuery: normalizedInput
        };
      }
    }

    // Check for code search
    for (const pattern of this.codeSearchPatterns) {
      const match = normalizedInput.match(pattern);
      if (match) {
        return { 
          type: 'code_search', 
          query: match[1] || normalizedInput,
          originalQuery: normalizedInput
        };
      }
    }

    // Check for documentation search
    for (const pattern of this.docsPatterns) {
      const match = normalizedInput.match(pattern);
      if (match) {
        return { 
          type: 'docs_search', 
          query: match[1] || normalizedInput,
          originalQuery: normalizedInput
        };
      }
    }

    // Check for general web search
    for (const pattern of this.searchPatterns) {
      const match = normalizedInput.match(pattern);
      if (match) {
        return { 
          type: 'web_search', 
          query: match[2] || match[1] || normalizedInput,
          originalQuery: normalizedInput
        };
      }
    }

    // Default: treat as conversation with potential auto-add
    return { 
      type: 'conversation', 
      query: normalizedInput,
      needsFileDetection: true
    };
  }

  determineGitHubAction(input) {
    if (/repositories|repos?|projects?/.test(input)) return 'search_repos';
    if (/pull\s+requests?|prs?/.test(input)) return 'list_prs';
    if (/issues?/.test(input)) return 'list_issues';
    if (/create|open.*pull\s+request|pr/.test(input)) return 'create_pr';
    if (/create|open.*issue/.test(input)) return 'create_issue';
    return 'search_repos'; // Default
  }

  isSearchQuery(input) {
    const intent = this.detectIntent(input);
    return ['web_search', 'code_search', 'docs_search', 'github'].includes(intent.type);
  }

  shouldAutoSearch(input) {
    // Auto-search for questions and explicit search requests
    return /\?$/.test(input.trim()) || 
           /^(?:search|find|look|what|how|tell\s+me)/i.test(input.trim()) ||
           /(?:documentation|examples?|tutorial|reference)/i.test(input);
  }

  extractSearchTerms(input) {
    // Remove common stop words and extract key terms
    const stopWords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'how', 'what', 'where', 'when', 'why', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should'];
    
    return input
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 2 && !stopWords.includes(word))
      .join(' ');
  }

  formatIntentResponse(intent) {
    switch (intent.type) {
      case 'web_search':
        return `🔍 I'll search the web for: "${intent.query}"`;
      case 'code_search':
        return `💻 I'll find code examples for: "${intent.query}"`;
      case 'docs_search':
        return `📚 I'll search documentation for: "${intent.query}"`;
      case 'github':
        return `🐙 I'll search GitHub for: "${intent.query}"`;
      case 'file':
        return `📁 I'll analyze the file: ${intent.target}`;
      case 'command_execution':
        return `⚡ I'll execute: ${intent.command}`;
      default:
        return null;
    }
  }
}