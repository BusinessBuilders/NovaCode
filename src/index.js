#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { NovaCodeCLI } from './cli.js';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const program = new Command();

program
  .name('nova')
  .description(chalk.blue('NovaCode - Claude & Copilot inspired AI pair programming'))
  .version('1.0.0');

program
  .option('-d, --dir <directory>', 'Working directory', process.cwd())
  .option('--auto-add', 'Automatically add files mentioned in chat (default: true)', true)
  .option('--no-auto-add', 'Disable automatic file adding')
  .option('-m, --model <model>', 'AI model to use', 'claude-3-5-sonnet-20241022')
  .option('-v, --verbose', 'Verbose output', false)
  .option('--search', 'Interactive file search mode', false)
  .action(async (options) => {
    try {
      console.log(chalk.blue.bold('🚀 NovaCode CLI'));
      console.log(chalk.gray(`Working directory: ${options.dir}`));
      
      const cli = new NovaCodeCLI(options);
      await cli.start();
    } catch (error) {
      console.error(chalk.red('Error:'), error.message);
      process.exit(1);
    }
  });

program
  .command('search')
  .description('Interactive file search and selection')
  .action(async () => {
    const { FileSearcher } = await import('./services/FileSearcher.js');
    const searcher = new FileSearcher(process.cwd());
    await searcher.interactive();
  });

program
  .command('init')
  .description('Initialize NovaCode in current directory')
  .action(async () => {
    const { ProjectInitializer } = await import('./services/ProjectInitializer.js');
    const initializer = new ProjectInitializer(process.cwd());
    await initializer.init();
  });

// Handle unknown commands
program.on('command:*', () => {
  console.error(chalk.red(`Unknown command: ${program.args.join(' ')}`));
  console.log(chalk.yellow('Run "nova --help" for available commands'));
  process.exit(1);
});

program.parse();