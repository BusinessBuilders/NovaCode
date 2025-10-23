import boxen from 'boxen';
import Table from 'cli-table3';
import figlet from 'figlet';
import chalk from 'chalk';

export class TerminalUIService {
  constructor() {
    this.theme = {
      primary: chalk.blue,
      secondary: chalk.cyan,
      success: chalk.green,
      warning: chalk.yellow,
      error: chalk.red,
      muted: chalk.gray,
      accent: chalk.magenta
    };
  }

  // Create beautiful welcome banner
  async createWelcomeBanner() {
    try {
      const title = await new Promise((resolve, reject) => {
        figlet('NovaCode', {
          font: 'ANSI Shadow',
          horizontalLayout: 'fitted',
          verticalLayout: 'fitted'
        }, (err, data) => {
          if (err) reject(err);
          else resolve(data);
        });
      });

      const subtitle = 'AI Pair Programming • Claude Code & Copilot CLI Experience';
      const version = 'v2.0.0 • Free & Open Source';

      return boxen(
        this.theme.primary(title) + '\n\n' +
        this.theme.secondary(subtitle) + '\n' +
        this.theme.muted(version),
        {
          padding: 1,
          margin: 1,
          borderStyle: 'double',
          borderColor: 'blue',
          backgroundColor: '#000011',
          align: 'center'
        }
      );
    } catch (error) {
      // Fallback if figlet fails
      return boxen(
        this.theme.primary.bold('🚀 NovaCode') + '\n' +
        this.theme.secondary('AI Pair Programming • Claude Code & Copilot CLI Experience') + '\n' +
        this.theme.muted('v2.0.0 • Free & Open Source'),
        {
          padding: 1,
          margin: 1,
          borderStyle: 'round',
          borderColor: 'blue',
          align: 'center'
        }
      );
    }
  }

  // Create info boxes for different types of content
  createInfoBox(title, content, type = 'info') {
    const styles = {
      info: { borderColor: 'blue', backgroundColor: '#000033' },
      success: { borderColor: 'green', backgroundColor: '#003300' },
      warning: { borderColor: 'yellow', backgroundColor: '#333300' },
      error: { borderColor: 'red', backgroundColor: '#330000' },
      feature: { borderColor: 'magenta', backgroundColor: '#330033' }
    };

    return boxen(
      this.theme.primary.bold(title) + '\n\n' + content,
      {
        padding: 1,
        margin: { top: 1, bottom: 1, left: 2, right: 2 },
        borderStyle: 'round',
        ...styles[type]
      }
    );
  }

  // Create beautiful tables for search results
  createSearchResultsTable(results) {
    if (!results || results.length === 0) {
      return this.theme.warning('No search results found.');
    }

    const table = new Table({
      head: [
        this.theme.primary.bold('Title'),
        this.theme.primary.bold('URL'),
        this.theme.primary.bold('Source')
      ],
      colWidths: [40, 50, 15],
      wordWrap: true,
      style: {
        head: [],
        border: ['blue'],
        compact: false
      }
    });

    results.forEach((result, index) => {
      table.push([
        this.theme.secondary(result.title || 'No Title'),
        this.theme.muted(this.truncateUrl(result.url, 45)),
        this.theme.accent(result.source || 'Unknown')
      ]);

      // Add snippet row if available
      if (result.snippet) {
        table.push([
          { colSpan: 3, content: this.theme.gray(`📄 ${result.snippet.slice(0, 150)}...`) }
        ]);
      }
    });

    return '\n' + table.toString() + '\n';
  }

  // Create file management table
  createFileTable(files) {
    const table = new Table({
      head: [
        this.theme.primary.bold('File'),
        this.theme.primary.bold('Status'),
        this.theme.primary.bold('Priority'),
        this.theme.primary.bold('Size')
      ],
      style: {
        head: [],
        border: ['cyan']
      }
    });

    files.forEach(file => {
      const status = file.added ? this.theme.success('✓ Added') : this.theme.muted('○ Available');
      const priority = this.getPriorityDisplay(file.priority);
      const size = file.size ? this.formatFileSize(file.size) : '-';

      table.push([
        this.theme.secondary(file.path),
        status,
        priority,
        this.theme.muted(size)
      ]);
    });

    return '\n' + table.toString() + '\n';
  }

  // Create GitHub repositories table
  createGitHubReposTable(repos) {
    const table = new Table({
      head: [
        this.theme.primary.bold('Repository'),
        this.theme.primary.bold('Stars'),
        this.theme.primary.bold('Language'),
        this.theme.primary.bold('Updated')
      ],
      colWidths: [40, 8, 12, 12],
      style: {
        head: [],
        border: ['green']
      }
    });

    repos.forEach(repo => {
      table.push([
        this.theme.secondary(repo.full_name),
        this.theme.accent(`⭐ ${repo.stargazers_count}`),
        this.theme.muted(repo.language || 'N/A'),
        this.theme.gray(this.formatDate(repo.updated_at))
      ]);

      // Add description row
      if (repo.description) {
        table.push([
          { colSpan: 4, content: this.theme.gray(`📝 ${repo.description.slice(0, 100)}...`) }
        ]);
      }
    });

    return '\n' + table.toString() + '\n';
  }

  // Create command help table
  createHelpTable(commands) {
    const table = new Table({
      head: [
        this.theme.primary.bold('Command'),
        this.theme.primary.bold('Description'),
        this.theme.primary.bold('Example')
      ],
      colWidths: [25, 40, 35],
      wordWrap: true,
      style: {
        head: [],
        border: ['yellow']
      }
    });

    commands.forEach(cmd => {
      table.push([
        this.theme.accent(cmd.command),
        this.theme.secondary(cmd.description),
        this.theme.muted(cmd.example)
      ]);
    });

    return '\n' + table.toString() + '\n';
  }

  // Create status dashboard
  createStatusDashboard(stats) {
    const table = new Table({
      head: [this.theme.primary.bold('NovaCode Status Dashboard')],
      colWidths: [80],
      style: {
        head: [],
        border: ['magenta']
      }
    });

    const sections = [
      `${this.theme.success('✓')} Files Auto-Added: ${this.theme.accent(stats.filesAdded || 0)}`,
      `${this.theme.success('✓')} Web Searches: ${this.theme.accent(stats.webSearches || 0)}`,
      `${this.theme.success('✓')} GitHub Queries: ${this.theme.accent(stats.githubQueries || 0)}`,
      `${this.theme.success('✓')} Content Read: ${this.theme.accent(stats.contentRead || 0)} pages`,
      `${this.theme.muted('○')} Session Time: ${this.theme.muted(stats.sessionTime || '0m')}`
    ];

    sections.forEach(section => {
      table.push([section]);
    });

    return '\n' + table.toString() + '\n';
  }

  // Create progress indicator
  createProgressBox(message, step, total) {
    const percentage = Math.round((step / total) * 100);
    const progressBar = this.createProgressBar(percentage);
    
    const content = `${message}\n\n${progressBar}\n${this.theme.muted(`Step ${step} of ${total} (${percentage}%)`)}`;
    
    return boxen(content, {
      padding: 1,
      borderStyle: 'round',
      borderColor: 'cyan',
      align: 'center'
    });
  }

  createProgressBar(percentage, width = 30) {
    const filled = Math.round((percentage / 100) * width);
    const empty = width - filled;
    
    const bar = this.theme.success('█'.repeat(filled)) + 
                this.theme.muted('░'.repeat(empty));
    
    return `[${bar}] ${percentage}%`;
  }

  // Utility methods
  truncateUrl(url, maxLength) {
    if (url.length <= maxLength) return url;
    return url.slice(0, maxLength - 3) + '...';
  }

  getPriorityDisplay(priority) {
    if (priority >= 0.8) return this.theme.error('🔥 High');
    if (priority >= 0.5) return this.theme.warning('⚡ Medium');
    return this.theme.muted('📄 Low');
  }

  formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)}mo ago`;
    return `${Math.floor(diffDays / 365)}y ago`;
  }

  // Create animated typing effect for responses
  async typeWriter(text, delay = 50) {
    for (let i = 0; i < text.length; i++) {
      process.stdout.write(text[i]);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
    console.log(); // New line at end
  }

  // Create loading animation
  createLoadingBox(message) {
    return boxen(
      `${this.theme.primary('🔄')} ${message}\n\n${this.theme.muted('Please wait...')}`,
      {
        padding: 1,
        borderStyle: 'round',
        borderColor: 'yellow'
      }
    );
  }

  // Success notification
  createSuccessBox(message) {
    return boxen(
      `${this.theme.success('✅')} ${message}`,
      {
        padding: 1,
        borderStyle: 'round',
        borderColor: 'green',
        backgroundColor: '#003300'
      }
    );
  }

  // Error notification  
  createErrorBox(message) {
    return boxen(
      `${this.theme.error('❌')} ${message}`,
      {
        padding: 1,
        borderStyle: 'round',
        borderColor: 'red',
        backgroundColor: '#330000'
      }
    );
  }
}