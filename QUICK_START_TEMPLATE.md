# Quick Start Template

Copy this template to quickly set up the test generator in a new project.

## Installation Script

Save as `setup-tests.sh` (Linux/Mac) or `setup-tests.bat` (Windows):

```bash
#!/bin/bash
# setup-tests.sh

echo "🚀 Setting up Playwright Natural Test Generator..."

# Create directory structure
mkdir -p tests/generated
mkdir -p tests/steps
mkdir -p config

# Install dependencies
echo "📦 Installing dependencies..."
npm install --save-dev playwright-natural-test-generator @playwright/test

# Install Playwright browsers
echo "🌐 Installing browsers..."
npx playwright install

# Create initial config
echo '{
  "currentApp": "my-app",
  "apps": {
    "my-app": {
      "name": "my-app",
      "baseUrl": "http://localhost:3000",
      "selectorStrategy": "auto",
      "pages": {},
      "elements": {},
      "discoveryEnabled": true,
      "selfHealingEnabled": true
    }
  }
}' > config/apps.json

# Create playwright config
echo 'import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  testMatch: ["**/*.spec.ts", "**/*.test.ts"],
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
});' > playwright.config.ts

# Create example scenario
echo 'Scenario: Example test

Given the user navigates to "home page"
When the user clicks "get started button"
Then the user sees "welcome message"
' > example-scenario.txt

echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "1. Run discovery: npx playwright-discover my-app http://localhost:3000"
echo "2. Edit example-scenario.txt with your test steps"
echo "3. Generate test: npx playwright-generate example-scenario.txt"
echo "4. Run tests: npx playwright test"
```

## Package.json Template

```json
{
  "name": "my-test-project",
  "version": "1.0.0",
  "description": "Automated tests using Playwright Natural Test Generator",
  "scripts": {
    "discover": "playwright-discover my-app http://localhost:3000",
    "generate": "playwright-generate",
    "test": "playwright test",
    "test:headed": "playwright test --headed",
    "test:ui": "playwright test --ui",
    "test:debug": "playwright test --debug"
  },
  "devDependencies": {
    "@playwright/test": "^1.41.0",
    "playwright-natural-test-generator": "^1.0.0"
  }
}
```

## Example Scenario Files

### login.txt
```gherkin
Scenario: User login

Given the user navigates to "login page"
When the user enters "admin@example.com" into "email field"
And the user enters "SecurePass123" into "password field"
And the user clicks "login button"
Then the user sees "dashboard"
And the user sees "welcome message"
```

### search.txt
```gherkin
Scenario: Product search

Given the user navigates to "home page"
When the user enters "laptop" into "search box"
And the user presses "Enter" key
Then the user sees "search results"
And there are 10 "product cards"
```

### form-submission.txt
```gherkin
Scenario: Contact form submission

Given the user navigates to "contact page"
When the user enters "John Doe" into "name field"
And the user enters "john@example.com" into "email field"
And the user enters "Hello World" into "message field"
And the user clicks "submit button"
Then the user sees "success message"
```

## Playwright Config Template

```typescript
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: ['**/*.spec.ts', '**/*.test.ts'],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',

  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    // Uncomment for multi-browser testing
    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },
    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },
  ],
});
```

## CI/CD Integration

### GitHub Actions

```yaml
# .github/workflows/tests.yml
name: Playwright Tests

on:
  push:
    branches: [ main, master ]
  pull_request:
    branches: [ main, master ]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'

      - name: Install dependencies
        run: npm ci

      - name: Install Playwright browsers
        run: npx playwright install --with-deps

      - name: Run tests
        run: npm test

      - name: Upload test results
        if: always()
        uses: actions/upload-artifact@v3
        with:
          name: playwright-report
          path: playwright-report/
```

### GitLab CI

```yaml
# .gitlab-ci.yml
stages:
  - test

playwright-tests:
  stage: test
  image: mcr.microsoft.com/playwright:v1.41.0-focal
  script:
    - npm ci
    - npx playwright test
  artifacts:
    when: always
    paths:
      - playwright-report/
    expire_in: 30 days
```

## Makefile (Optional)

```makefile
# Makefile
.PHONY: install discover generate test

install:
	npm install
	npx playwright install

discover:
	npx playwright-discover my-app http://localhost:3000

generate:
	npx playwright-generate scenarios/*.txt

test:
	npx playwright test

test-headed:
	npx playwright test --headed

test-debug:
	npx playwright test --debug

clean:
	rm -rf tests/generated/*
	rm -rf playwright-report/
```

## Docker Support

```dockerfile
# Dockerfile
FROM mcr.microsoft.com/playwright:v1.41.0-focal

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

CMD ["npm", "test"]
```

```yaml
# docker-compose.yml
version: '3.8'

services:
  tests:
    build: .
    volumes:
      - ./tests:/app/tests
      - ./config:/app/config
    environment:
      - CI=true
```

---

## Usage Examples

### 1. Simple Setup
```bash
npm init -y
npm install --save-dev playwright-natural-test-generator @playwright/test
npx playwright install
npx playwright-discover my-app http://localhost:3000
```

### 2. Generate from Multiple Scenarios
```bash
# Place all scenarios in scenarios/ directory
npx playwright-generate scenarios/login.txt
npx playwright-generate scenarios/search.txt
npx playwright-generate scenarios/checkout.txt
```

### 3. Run Specific Tests
```bash
npx playwright test tests/generated/login.spec.ts
npx playwright test --grep "User login"
```

### 4. Programmatic Usage
```javascript
// generate-all.js
const { GenericTestGenerator } = require('playwright-natural-test-generator');
const fs = require('fs');
const path = require('path');

const generator = new GenericTestGenerator();
const scenariosDir = './scenarios';

// Read all scenario files
const files = fs.readdirSync(scenariosDir);

files.forEach(file => {
  if (file.endsWith('.txt')) {
    const content = fs.readFileSync(path.join(scenariosDir, file), 'utf-8');
    const scenario = generator.parseScenario(content);
    generator.generateTest(scenario);
  }
});

generator.generateStepDefinitions();
console.log('✅ All tests generated!');
```

---

Use these templates to quickly bootstrap your test automation project!
