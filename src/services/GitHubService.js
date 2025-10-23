import { Octokit } from '@octokit/rest';
import chalk from 'chalk';
import { execa } from 'execa';

export class GitHubService {
  constructor(options = {}) {
    this.token = options.token || process.env.GITHUB_TOKEN;
    this.octokit = this.token ? new Octokit({ auth: this.token }) : null;
    
    if (!this.octokit) {
      console.warn(chalk.yellow('⚠️  GitHub token not found. Some features will be limited.'));
      console.warn(chalk.gray('   Set GITHUB_TOKEN environment variable for full functionality.'));
    }
  }

  async getRepoInfo(cwd = process.cwd()) {
    try {
      // Get remote URL from git
      const { stdout: remoteUrl } = await execa('git', ['config', '--get', 'remote.origin.url'], { cwd });
      
      // Parse GitHub repo from URL
      const match = remoteUrl.match(/github\.com[:/]([^/]+)\/([^/.]+)/);
      if (!match) return null;
      
      const [, owner, repo] = match;
      
      // Get current branch
      const { stdout: branch } = await execa('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd });
      
      return { owner, repo: repo.replace('.git', ''), branch };
    } catch (error) {
      return null;
    }
  }

  async searchRepositories(query, options = {}) {
    if (!this.octokit) {
      throw new Error('GitHub token required for repository search');
    }

    const { 
      sort = 'stars',
      order = 'desc',
      per_page = 10,
      language = null,
      created = null
    } = options;

    let searchQuery = query;
    if (language) searchQuery += ` language:${language}`;
    if (created) searchQuery += ` created:${created}`;

    try {
      const response = await this.octokit.rest.search.repos({
        q: searchQuery,
        sort,
        order,
        per_page
      });

      return response.data.items.map(repo => ({
        name: repo.name,
        fullName: repo.full_name,
        description: repo.description,
        url: repo.html_url,
        language: repo.language,
        stars: repo.stargazers_count,
        forks: repo.forks_count,
        updatedAt: repo.updated_at,
        topics: repo.topics || []
      }));
    } catch (error) {
      console.error(chalk.red(`GitHub search error: ${error.message}`));
      return [];
    }
  }

  async searchCode(query, options = {}) {
    if (!this.octokit) {
      throw new Error('GitHub token required for code search');
    }

    const { 
      sort = 'indexed',
      order = 'desc',
      per_page = 10,
      language = null,
      repo = null,
      user = null
    } = options;

    let searchQuery = query;
    if (language) searchQuery += ` language:${language}`;
    if (repo) searchQuery += ` repo:${repo}`;
    if (user) searchQuery += ` user:${user}`;

    try {
      const response = await this.octokit.rest.search.code({
        q: searchQuery,
        sort,
        order,
        per_page
      });

      return response.data.items.map(item => ({
        name: item.name,
        path: item.path,
        repository: item.repository.full_name,
        url: item.html_url,
        score: item.score,
        language: item.repository.language
      }));
    } catch (error) {
      console.error(chalk.red(`GitHub code search error: ${error.message}`));
      return [];
    }
  }

  async listPullRequests(owner, repo, options = {}) {
    if (!this.octokit) {
      throw new Error('GitHub token required');
    }

    const { 
      state = 'open',
      sort = 'created',
      direction = 'desc',
      per_page = 10
    } = options;

    try {
      const response = await this.octokit.rest.pulls.list({
        owner,
        repo,
        state,
        sort,
        direction,
        per_page
      });

      return response.data.map(pr => ({
        number: pr.number,
        title: pr.title,
        body: pr.body,
        state: pr.state,
        user: pr.user.login,
        createdAt: pr.created_at,
        updatedAt: pr.updated_at,
        head: pr.head.ref,
        base: pr.base.ref,
        url: pr.html_url,
        mergeable: pr.mergeable,
        draft: pr.draft
      }));
    } catch (error) {
      console.error(chalk.red(`Error listing PRs: ${error.message}`));
      return [];
    }
  }

  async createPullRequest(owner, repo, options) {
    if (!this.octokit) {
      throw new Error('GitHub token required');
    }

    const { title, body, head, base } = options;

    try {
      const response = await this.octokit.rest.pulls.create({
        owner,
        repo,
        title,
        body,
        head,
        base
      });

      console.log(chalk.green(`✓ Created PR #${response.data.number}: ${title}`));
      
      return {
        number: response.data.number,
        title: response.data.title,
        url: response.data.html_url,
        state: response.data.state
      };
    } catch (error) {
      console.error(chalk.red(`Error creating PR: ${error.message}`));
      throw error;
    }
  }

  async listIssues(owner, repo, options = {}) {
    if (!this.octokit) {
      throw new Error('GitHub token required');
    }

    const { 
      state = 'open',
      labels = null,
      sort = 'created',
      direction = 'desc',
      per_page = 10
    } = options;

    try {
      const params = {
        owner,
        repo,
        state,
        sort,
        direction,
        per_page
      };
      
      if (labels) {
        params.labels = labels;
      }

      const response = await this.octokit.rest.issues.list(params);

      return response.data
        .filter(issue => !issue.pull_request) // Exclude PRs
        .map(issue => ({
          number: issue.number,
          title: issue.title,
          body: issue.body,
          state: issue.state,
          user: issue.user.login,
          labels: issue.labels.map(l => l.name),
          createdAt: issue.created_at,
          updatedAt: issue.updated_at,
          url: issue.html_url
        }));
    } catch (error) {
      console.error(chalk.red(`Error listing issues: ${error.message}`));
      return [];
    }
  }

  async createIssue(owner, repo, options) {
    if (!this.octokit) {
      throw new Error('GitHub token required');
    }

    const { title, body, labels = [], assignees = [] } = options;

    try {
      const response = await this.octokit.rest.issues.create({
        owner,
        repo,
        title,
        body,
        labels,
        assignees
      });

      console.log(chalk.green(`✓ Created issue #${response.data.number}: ${title}`));
      
      return {
        number: response.data.number,
        title: response.data.title,
        url: response.data.html_url,
        state: response.data.state
      };
    } catch (error) {
      console.error(chalk.red(`Error creating issue: ${error.message}`));
      throw error;
    }
  }

  async getCommits(owner, repo, options = {}) {
    if (!this.octokit) {
      throw new Error('GitHub token required');
    }

    const { 
      sha = null,
      path = null,
      author = null,
      since = null,
      until = null,
      per_page = 10
    } = options;

    try {
      const params = {
        owner,
        repo,
        per_page
      };
      
      if (sha) params.sha = sha;
      if (path) params.path = path;
      if (author) params.author = author;
      if (since) params.since = since;
      if (until) params.until = until;

      const response = await this.octokit.rest.repos.listCommits(params);

      return response.data.map(commit => ({
        sha: commit.sha,
        message: commit.commit.message,
        author: commit.commit.author.name,
        date: commit.commit.author.date,
        url: commit.html_url
      }));
    } catch (error) {
      console.error(chalk.red(`Error getting commits: ${error.message}`));
      return [];
    }
  }

  async getCurrentUserRepos(options = {}) {
    if (!this.octokit) {
      throw new Error('GitHub token required');
    }

    const { 
      visibility = 'all',
      sort = 'updated',
      direction = 'desc',
      per_page = 30
    } = options;

    try {
      const response = await this.octokit.rest.repos.listForAuthenticatedUser({
        visibility,
        sort,
        direction,
        per_page
      });

      return response.data.map(repo => ({
        name: repo.name,
        fullName: repo.full_name,
        description: repo.description,
        private: repo.private,
        url: repo.html_url,
        language: repo.language,
        stars: repo.stargazers_count,
        forks: repo.forks_count,
        updatedAt: repo.updated_at
      }));
    } catch (error) {
      console.error(chalk.red(`Error getting user repos: ${error.message}`));
      return [];
    }
  }

  async getRepoContents(owner, repo, path = '', options = {}) {
    if (!this.octokit) {
      throw new Error('GitHub token required');
    }

    const { ref = null } = options;

    try {
      const params = { owner, repo, path };
      if (ref) params.ref = ref;

      const response = await this.octokit.rest.repos.getContent(params);

      if (Array.isArray(response.data)) {
        return response.data.map(item => ({
          name: item.name,
          path: item.path,
          type: item.type,
          size: item.size,
          downloadUrl: item.download_url
        }));
      } else {
        return [{
          name: response.data.name,
          path: response.data.path,
          type: response.data.type,
          size: response.data.size,
          content: response.data.content ? 
            Buffer.from(response.data.content, 'base64').toString() : null,
          downloadUrl: response.data.download_url
        }];
      }
    } catch (error) {
      console.error(chalk.red(`Error getting repo contents: ${error.message}`));
      return [];
    }
  }

  async validateToken() {
    if (!this.octokit) return false;

    try {
      await this.octokit.rest.users.getAuthenticated();
      return true;
    } catch (error) {
      return false;
    }
  }

  formatRepositories(repos) {
    if (repos.length === 0) {
      return chalk.yellow('No repositories found.');
    }

    let output = chalk.blue.bold('\n📦 GitHub Repositories:\n');
    
    repos.forEach((repo, index) => {
      output += chalk.cyan(`\n${index + 1}. ${repo.fullName}\n`);
      if (repo.description) {
        output += chalk.gray(`   ${repo.description}\n`);
      }
      output += chalk.blue(`   ${repo.url}\n`);
      output += chalk.yellow(`   ⭐ ${repo.stars} stars, 🍴 ${repo.forks} forks`);
      if (repo.language) {
        output += chalk.green(` • ${repo.language}`);
      }
      output += '\n';
    });
    
    return output;
  }

  formatPullRequests(prs) {
    if (prs.length === 0) {
      return chalk.yellow('No pull requests found.');
    }

    let output = chalk.blue.bold('\n🔀 Pull Requests:\n');
    
    prs.forEach((pr, index) => {
      const stateColor = pr.state === 'open' ? chalk.green : 
                        pr.state === 'merged' ? chalk.magenta : chalk.red;
      
      output += chalk.cyan(`\n${index + 1}. #${pr.number} ${pr.title}\n`);
      output += chalk.blue(`   ${pr.url}\n`);
      output += `   ${stateColor(pr.state.toUpperCase())} • ${pr.head} → ${pr.base}\n`;
      output += chalk.gray(`   by ${pr.user} • ${new Date(pr.createdAt).toLocaleDateString()}\n`);
    });
    
    return output;
  }

  formatIssues(issues) {
    if (issues.length === 0) {
      return chalk.yellow('No issues found.');
    }

    let output = chalk.blue.bold('\n🐛 Issues:\n');
    
    issues.forEach((issue, index) => {
      const stateColor = issue.state === 'open' ? chalk.green : chalk.red;
      
      output += chalk.cyan(`\n${index + 1}. #${issue.number} ${issue.title}\n`);
      output += chalk.blue(`   ${issue.url}\n`);
      output += `   ${stateColor(issue.state.toUpperCase())}`;
      if (issue.labels.length > 0) {
        output += ` • Labels: ${issue.labels.join(', ')}`;
      }
      output += '\n';
      output += chalk.gray(`   by ${issue.user} • ${new Date(issue.createdAt).toLocaleDateString()}\n`);
    });
    
    return output;
  }
}