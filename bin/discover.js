#!/usr/bin/env node

const { chromium } = require('@playwright/test');
const path = require('path');
const fs = require('fs');

async function discover() {
  try {
    // Check if we're in a project with the framework installed
    const cwd = process.cwd();

    // Try to load from installed package or local source
    let GenericTestGenerator;
    try {
      GenericTestGenerator = require(path.join(cwd, 'node_modules', 'playwright-natural-test-generator', 'dist', 'src', 'core', 'genericTestGenerator')).GenericTestGenerator;
    } catch {
      try {
        GenericTestGenerator = require('../dist/src/core/genericTestGenerator').GenericTestGenerator;
      } catch {
        console.error('❌ Could not load test generator. Make sure you have built the project with: npm run build');
        process.exit(1);
      }
    }

    // Parse command line arguments
    const args = process.argv.slice(2);
    const appName = args[0] || 'my-app';
    const baseUrl = args[1] || 'http://localhost:3000';

    console.log(`\n🔍 Discovering application: ${appName}`);
    console.log(`📍 Base URL: ${baseUrl}\n`);

    const generator = new GenericTestGenerator();
    const browser = await chromium.launch({ headless: false });
    const page = await browser.newPage();

    await generator.discoverAndConfigure(page, appName, baseUrl);

    await browser.close();

    console.log('\n✅ Discovery complete!');
    console.log(`📄 Configuration saved to: config/apps.json`);
    console.log(`📦 Element cache saved to: src/config/discovered-elements.json`);
    console.log('\n💡 Next steps:');
    console.log('   1. Review the discovered elements in config/apps.json');
    console.log('   2. Write your test scenarios');
    console.log('   3. Generate tests with: npx playwright-generate\n');

  } catch (error) {
    console.error('❌ Discovery failed:', error.message);
    process.exit(1);
  }
}

// Show help
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`
Playwright Natural Test Generator - Discovery Tool

Usage:
  npx playwright-discover [appName] [baseUrl]

Arguments:
  appName   Name of your application (default: "my-app")
  baseUrl   URL to discover (default: "http://localhost:3000")

Examples:
  npx playwright-discover
  npx playwright-discover my-app http://localhost:3000
  npx playwright-discover staging https://staging.example.com

Options:
  -h, --help    Show this help message
  `);
  process.exit(0);
}

discover();
