import { chromium } from '@playwright/test';
import { GenericTestGenerator } from './src/core/genericTestGenerator';

async function discoverApp() {
  const generator = new GenericTestGenerator();
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  // Discover your application
  await generator.discoverAndConfigure(
    page,
    'my-app',                      // Application name
    'http://localhost:3000/login.html'        // Base URL
  );

  await browser.close();
  console.log('✓ Discovery complete! Check config/apps.json');
}

discoverApp();