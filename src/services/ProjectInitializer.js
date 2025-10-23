import fs from 'fs/promises';
import path from 'path';
import chalk from 'chalk';
import { input, select, confirm } from '@inquirer/prompts';

export class ProjectInitializer {
  constructor(rootDir = process.cwd()) {
    this.rootDir = rootDir;
  }

  async init() {
    console.log(chalk.blue('🚀 Initializing NovaCode in your project'));
    
    // Check if already initialized
    const configPath = path.join(this.rootDir, '.novacode.json');
    const exists = await this.fileExists(configPath);
    
    if (exists) {
      const overwrite = await confirm({
        message: 'NovaCode is already initialized. Overwrite configuration?',
        default: false
      });
      
      if (!overwrite) {
        console.log(chalk.yellow('Initialization cancelled.'));
        return;
      }
    }

    // Detect project type
    const projectType = await this.detectProjectType();
    console.log(chalk.green(`Detected project type: ${projectType}`));

    // Get user preferences
    const config = await this.gatherConfiguration(projectType);
    
    // Create configuration file
    await this.createConfig(config);
    
    // Create .aiderignore if it doesn't exist
    await this.createAiderIgnore(projectType);
    
    // Setup git hooks (optional)
    const setupHooks = await confirm({
      message: 'Setup git hooks for automatic code review?',
      default: true
    });
    
    if (setupHooks) {
      await this.setupGitHooks();
    }

    console.log(chalk.green('✅ NovaCode initialization complete!'));
    console.log(chalk.cyan('Run "nova" to start using NovaCode.'));
  }

  async detectProjectType() {
    const indicators = [
      { file: 'package.json', type: 'Node.js' },
      { file: 'requirements.txt', type: 'Python' },
      { file: 'pyproject.toml', type: 'Python' },
      { file: 'pom.xml', type: 'Java' },
      { file: 'Cargo.toml', type: 'Rust' },
      { file: 'go.mod', type: 'Go' },
      { file: '.sln', type: 'C#/.NET' },
      { file: 'composer.json', type: 'PHP' },
      { file: 'Gemfile', type: 'Ruby' },
    ];

    for (const { file, type } of indicators) {
      if (await this.fileExists(path.join(this.rootDir, file))) {
        return type;
      }
    }

    return 'Generic';
  }

  async gatherConfiguration(projectType) {
    const defaultModel = await select({
      message: 'Select default AI model:',
      choices: [
        { name: 'Claude 3.5 Sonnet (Recommended)', value: 'claude-3-5-sonnet-20241022' },
        { name: 'GPT-4o', value: 'gpt-4o' },
        { name: 'GPT-4 Turbo', value: 'gpt-4-turbo-preview' },
        { name: 'DeepSeek Coder V2', value: 'deepseek/deepseek-coder' },
        { name: 'Local Ollama', value: 'ollama/codellama' },
      ],
    });

    const autoAdd = await confirm({
      message: 'Enable automatic file addition (Claude/Copilot style)?',
      default: true
    });

    const includeTests = await confirm({
      message: 'Include test files in context by default?',
      default: false
    });

    const maxContextFiles = await input({
      message: 'Maximum files to include in context automatically:',
      default: '10',
      validate: (value) => {
        const num = parseInt(value);
        return !isNaN(num) && num > 0 ? true : 'Please enter a positive number';
      }
    });

    return {
      projectType,
      defaultModel,
      autoAdd,
      includeTests,
      maxContextFiles: parseInt(maxContextFiles),
      createdAt: new Date().toISOString(),
      version: '1.0.0'
    };
  }

  async createConfig(config) {
    const configPath = path.join(this.rootDir, '.novacode.json');
    await fs.writeFile(configPath, JSON.stringify(config, null, 2), 'utf8');
    console.log(chalk.green(`✓ Created ${configPath}`));
  }

  async createAiderIgnore(projectType) {
    const ignorePath = path.join(this.rootDir, '.aiderignore');
    
    if (await this.fileExists(ignorePath)) {
      console.log(chalk.gray('✓ .aiderignore already exists'));
      return;
    }

    const ignorePatterns = this.getIgnorePatternsForProjectType(projectType);
    await fs.writeFile(ignorePath, ignorePatterns.join('\n') + '\n', 'utf8');
    console.log(chalk.green(`✓ Created ${ignorePath}`));
  }

  getIgnorePatternsForProjectType(projectType) {
    const basePatterns = [
      '# Dependencies and build artifacts',
      'node_modules/',
      'dist/',
      'build/',
      '*.log',
      '',
      '# IDE and editor files',
      '.vscode/',
      '.idea/',
      '*.swp',
      '*.swo',
      '.DS_Store',
      '',
      '# Environment and secrets',
      '.env',
      '.env.*',
      '!.env.example',
      '',
      '# Large binary files',
      '*.png',
      '*.jpg',
      '*.jpeg',
      '*.gif',
      '*.pdf',
      '*.zip',
      '*.tar.gz',
      '',
    ];

    const projectSpecificPatterns = {
      'Node.js': [
        '# Node.js specific',
        'npm-debug.log*',
        'yarn-debug.log*',
        'yarn-error.log*',
        '.npm',
        '.yarn/',
        'coverage/',
        '.next/',
        ''
      ],
      'Python': [
        '# Python specific',
        '__pycache__/',
        '*.pyc',
        '*.pyo',
        '.pytest_cache/',
        '.coverage',
        'htmlcov/',
        '.tox/',
        'venv/',
        'env/',
        '.venv/',
        ''
      ],
      'Java': [
        '# Java specific',
        'target/',
        '*.class',
        '*.jar',
        '*.war',
        '.gradle/',
        'build/',
        ''
      ],
      'Rust': [
        '# Rust specific',
        'target/',
        'Cargo.lock',
        ''
      ],
      'Go': [
        '# Go specific',
        'vendor/',
        '*.exe',
        '*.test',
        ''
      ]
    };

    const specific = projectSpecificPatterns[projectType] || [];
    return [...basePatterns, ...specific];
  }

  async setupGitHooks() {
    const hooksDir = path.join(this.rootDir, '.git', 'hooks');
    
    try {
      await fs.access(hooksDir);
    } catch {
      console.log(chalk.yellow('⚠️  No .git directory found. Skipping git hooks setup.'));
      return;
    }

    // Pre-commit hook for linting
    const preCommitHook = `#!/bin/bash
# NovaCode pre-commit hook
# Auto-format and lint code before commit

echo "🔍 Running NovaCode pre-commit checks..."

# Add your pre-commit checks here
# nova --check-format
# nova --lint

exit 0
`;

    const preCommitPath = path.join(hooksDir, 'pre-commit');
    await fs.writeFile(preCommitPath, preCommitHook, 'utf8');
    await fs.chmod(preCommitPath, 0o755);
    
    console.log(chalk.green('✓ Created git pre-commit hook'));
  }

  async fileExists(filePath) {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }
}