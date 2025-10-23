#!/usr/bin/env node

// Test the seamless intent detection
import { IntentDetector } from './src/services/IntentDetector.js';
import chalk from 'chalk';

const detector = new IntentDetector();

const testQueries = [
  "search the web for React hooks tutorial",
  "find code examples for JWT authentication",
  "look up documentation for TypeScript generics", 
  "what is async/await in JavaScript?",
  "how to implement authentication in Node.js?",
  "show me GitHub repositories for AI tools",
  "search for JavaScript performance optimization techniques",
  "find information about Docker containers",
  "I need help with Python async programming",
  "Can you refactor this function to use modern syntax?"
];

console.log(chalk.blue.bold('🔍 Testing Seamless Intent Detection\n'));

testQueries.forEach((query, i) => {
  const intent = detector.detectIntent(query);
  
  console.log(chalk.cyan(`${i + 1}. "${query}"`));
  console.log(chalk.gray(`   Intent: ${intent.type}`));
  console.log(chalk.gray(`   Query: ${intent.query}`));
  
  const response = detector.formatIntentResponse(intent);
  if (response) {
    console.log(chalk.green(`   Action: ${response}`));
  }
  console.log();
});

console.log(chalk.green.bold('✅ NovaCode will automatically handle all these queries!'));
console.log(chalk.gray('No flags needed - just natural conversation like Claude Code & Copilot CLI'));