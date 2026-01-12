# How to Use the Playwright Test Automation Generator

Complete guide for using the test automation framework - from setup to advanced usage.

---

## Table of Contents

1. [Installation & Setup](#installation--setup)
2. [Quick Start](#quick-start)
3. [Auto-Discovery](#auto-discovery)
4. [Writing Test Scenarios](#writing-test-scenarios)
5. [Generating Tests](#generating-tests)
6. [Running Tests](#running-tests)
7. [Configuration](#configuration)
8. [Advanced Features](#advanced-features)
9. [Troubleshooting](#troubleshooting)

---

## Installation & Setup

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Install Dependencies

```bash
# Navigate to the project
cd automation-framework

# Install dependencies
npm install

# Build the project (optional)
npm run build
```

---

## Quick Start

### 1. Start the Sample Application

```bash
# Start the sample app on http://localhost:3000
npm run dev:sample
```

###  2. Discover Your Application

```bash
# Discover elements on the sample app
npm run discover
```

This will:
- Open the application in a browser
- Scan the page for interactive elements
- Generate `config/apps.json` with element selectors
- Cache discoveries in `src/config/discovered-elements.json`

### 3. Write a Test Scenario

Create a file (e.g., `my-test.ts`):

```typescript
import { GenericTestGenerator } from './src/core/genericTestGenerator';

const generator = new GenericTestGenerator();

const scenario = `
Scenario: User login

Given the user navigates to "login page"
When the user enters "admin" into "username"
And the user enters "password123" into "password"
And the user clicks "login button"
Then the user sees "dashboard"
`;

// Parse and generate
const parsed = generator.parseScenario(scenario);
generator.generateTest(parsed);

console.log('✓ Test generated successfully!');
```

### 4. Run the Script

```bash
npx ts-node my-test.ts
```

This generates:
- `tests/generated/user-login.spec.ts` - The test file
- `tests/steps/*.ts` - Reusable step definitions

### 5. Run the Generated Test

```bash
npm test
# or
npm run test:headed  # to see browser
```

---

## Auto-Discovery

### What is Auto-Discovery?

Auto-discovery automatically scans your web application and:
- Finds all interactive elements (buttons, inputs, links, etc.)
- Generates multiple selectors for each element
- Creates a configuration file
- Enables self-healing tests

### Running Discovery

#### Option 1: Using the Discovery Script

Edit `discover-app.ts`:

```typescript
import { chromium } from '@playwright/test';
import { GenericTestGenerator } from './src/core/genericTestGenerator';

async function discoverApp() {
  const generator = new GenericTestGenerator();
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  // Discover your application
  await generator.discoverAndConfigure(
    page,
    'my-app',                        // Application name
    'http://localhost:3000/login.html' // Base URL
  );

  await browser.close();
  console.log('✓ Discovery complete! Check config/apps.json');
}

discoverApp();
```

Then run:

```bash
npm run discover
```

#### Option 2: Programmatic Discovery

```typescript
import { AppConfigManager } from './src/config/appConfig';

const configManager = new AppConfigManager();

// First visit: auto-discover
await configManager.discoverApp(page, 'my-app', 'https://my-app.com');

// Subsequent visits: elements are cached
const selector = await configManager.resolveSelector(page, 'login button');
```

### Discovery Output

**Generated Files:**

1. **`config/apps.json`**
   ```json
   {
     "currentApp": "my-app",
     "apps": {
       "my-app": {
         "name": "my-app",
         "baseUrl": "http://localhost:3000/login.html",
         "selectorStrategy": "auto",
         "pages": {},
         "elements": {
           "login username": [
             "[data-testid=\"login-username\"]",
             "#login-username",
             "[name=\"username\"]"
           ],
           "login button": [
             "[data-testid=\"login-submit-btn\"]",
             "button.btn.btn-primary"
           ]
         },
         "discoveryEnabled": true,
         "selfHealingEnabled": true
       }
     }
   }
   ```

2. **`src/config/discovered-elements.json`**
   - Cached element discoveries
   - Includes confidence scores
   - Element properties and locations

---

## Writing Test Scenarios

### Gherkin-Style Scenarios

```gherkin
Scenario: User registration

Given the user navigates to "registration page"
When the user enters "John Doe" into "full name"
And the user enters "john@example.com" into "email"
And the user enters "SecurePass123" into "password"
And the user clicks "sign up button"
Then the user sees "welcome message"
```

### Supported Actions

#### Navigation
```gherkin
Given the user navigates to "login page"
When the user goes to "https://example.com"
When the user visits "home page"
Then the user is on "dashboard page"
```

#### Input
```gherkin
When the user enters "text" into "field name"
When the user types "value" into "input"
When the user fills "field" with "data"
When the user selects "option" from "dropdown"
```

#### Interaction
```gherkin
When the user clicks "button name"
When the user double-clicks "element"
When the user hovers over "menu item"
When the user checks "checkbox"
When the user unchecks "checkbox"
When the user uploads "file.pdf" to "file input"
When the user presses "Enter" key
```

#### Assertion
```gherkin
Then the user sees "welcome message"
Then the user verifies "element" is visible
Then the user verifies "element" contains "text"
Then the user does not see "error message"
Then there are 5 "product cards"
```

#### Wait
```gherkin
When the user waits for 2 seconds
When the user waits for "spinner" to appear
When the user pauses for 1000 milliseconds
```

### Multiple Scenarios

```typescript
const scenarios = `
Feature: User Authentication

Scenario: Successful login
  Given the user navigates to "login page"
  When the user enters "admin" into "username"
  And the user enters "password" into "password"
  And the user clicks "login button"
  Then the user sees "dashboard"

Scenario: Failed login
  Given the user navigates to "login page"
  When the user enters "invalid" into "username"
  And the user enters "wrong" into "password"
  And the user clicks "login button"
  Then the user sees "error message"
`;

const parsed = generator.parseMultipleScenarios(scenarios);
const files = generator.generateMultipleTests(parsed);
```

---

## Generating Tests

### Basic Generation

```typescript
import { GenericTestGenerator } from './src/core/genericTestGenerator';

const generator = new GenericTestGenerator();

// 1. Parse scenario
const parsed = generator.parseScenario(scenarioText);

// 2. Generate test file
generator.generateTest(parsed);

// 3. Generate step definitions (one-time)
generator.generateStepDefinitions();
```

### Batch Generation

```typescript
const scenarios = generator.parseMultipleScenarios(featureFileContent);
const testFiles = generator.generateMultipleTests(scenarios);

console.log(`Generated ${testFiles.length} test files`);
```

### Custom Output Path

```typescript
generator.generateTest(parsed, './tests/custom/my-test.spec.ts');
```

---

## Running Tests

### Run All Tests

```bash
npm test
```

### Run with UI

```bash
npm run test:headed
```

### Run Specific Test

```bash
npx playwright test tests/generated/user-login.spec.ts
```

### Debug Mode

```bash
npx playwright test --debug
```

### Generate Report

```bash
npx playwright test
npx playwright show-report
```

---

## Configuration

### App Configuration (`config/apps.json`)

```json
{
  "currentApp": "my-app",
  "apps": {
    "my-app": {
      "name": "my-app",
      "baseUrl": "http://localhost:3000",
      "selectorStrategy": "auto",
      "pages": {
        "login page": "/login.html",
        "dashboard": "/dashboard.html"
      },
      "elements": {
        "username": ["#username", "[name='username']"],
        "password": ["#password", "[name='password']"]
      },
      "discoveryEnabled": true,
      "selfHealingEnabled": true
    }
  }
}
```

### Multiple Applications

```typescript
// Switch between applications
configManager.setCurrentApp('app1');
await generateTests(); // Uses app1 config

configManager.setCurrentApp('app2');
await generateTests(); // Uses app2 config
```

### Manual Element Configuration

Add elements manually if auto-discovery misses them:

```json
{
  "elements": {
    "submit button": [
      "[data-testid='submit']",
      "#submitBtn",
      "button.submit"
    ]
  }
}
```

### Playwright Configuration (`playwright.config.ts`)

```typescript
export default defineConfig({
  testDir: './tests',
  testMatch: ['**/*.spec.ts', '**/*.test.ts'],
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },
});
```

---

## Advanced Features

### Custom Actions

Register domain-specific actions:

```typescript
generator.registerCustomAction({
  name: 'addToCart',
  description: 'Add item to shopping cart',
  patterns: [
    /adds?\s+"(.+?)"\s+to\s+cart$/i,
    /adds?\s+"(.+?)"\s+to\s+shopping\s+cart$/i
  ],
  paramCount: 1,
  stepFunction: 'addItemToCart',
  stepImplementation: async (page, item) => {
    const { resolveSelector } = require('../../src/config/appConfig');
    const itemSelector = await resolveSelector(page, item);
    const addButtonSelector = await resolveSelector(page, 'add to cart button');

    await page.locator(itemSelector).click();
    await page.locator(addButtonSelector).click();
  },
  category: 'ecommerce'
});

// Use in scenarios:
// When the user adds "Product A" to cart
```

### Fuzzy Element Matching

Elements are matched intelligently:

```typescript
// Test says: "username"
// Config has: "login username"
// ✓ Matches automatically with score-based fuzzy matching

// Test says: "password"
// Config has: "login password" AND "forgot password link"
// ✓ Matches "login password" (higher score)
```

### Multi-App Support

```typescript
const config = new AppConfigManager();

// Add multiple apps
config.addApp({
  name: 'staging',
  baseUrl: 'https://staging.example.com',
  // ...
});

config.addApp({
  name: 'production',
  baseUrl: 'https://example.com',
  // ...
});

// Switch between apps
config.setCurrentApp('staging');
```

### Self-Healing Selectors

Tests automatically recover from UI changes:

1. **Config lookup** - Check cached selectors
2. **Fuzzy matching** - Match similar element names
3. **Discovery cache** - Use previously discovered elements
4. **Common patterns** - Try standard selector patterns
5. **Live discovery** - Scan the current page

### Export Configuration

```typescript
// Export discovered elements
const elements = configManager.exportDiscoveredElements();
console.log(elements);

// Generate discovery report
const report = configManager.generateDiscoveryReport();
fs.writeFileSync('discovery-report.md', report);
```

---

## Troubleshooting

### Element Not Found

**Problem**: `Could not resolve selector for element: "button name"`

**Solutions**:
1. Run discovery: `npm run discover`
2. Check element name matches what's on the page
3. Manually add to `config/apps.json`:
   ```json
   "button name": ["#buttonId", ".button-class"]
   ```

### Tests Fail After UI Changes

**Problem**: Selectors break after UI updates

**Solutions**:
- Self-healing should handle this automatically
- Re-run discovery: `npm run discover`
- Update `config/apps.json` with new selectors

### Multiple Apps Config

**Problem**: Wrong app configuration loaded

**Solution**:
```typescript
// Set the correct app
configManager.setCurrentApp('my-app');

// Or in tests
test.beforeEach(() => {
  setCurrentApp('my-app');
});
```

### Path Resolution Issues

**Problem**: Can't find config files when running from different directories

**Solution**: The framework now uses absolute paths automatically. If issues persist:
```typescript
// Use absolute path
const config = new AppConfigManager('/absolute/path/to/config/apps.json');
```

---

## Project Structure

```
automation-framework/
├── src/
│   ├── core/
│   │   ├── actionRegistry.ts        # 20+ built-in actions
│   │   └── genericTestGenerator.ts  # Main generator
│   ├── config/
│   │   ├── appConfig.ts             # Configuration manager
│   │   └── discovered-elements.json # Discovery cache
│   └── discovery/
│       └── elementDiscovery.ts      # Element discovery
├── tests/
│   ├── generated/                   # Generated test files
│   └── steps/                       # Step definitions
│       ├── navigationSteps.ts
│       ├── inputSteps.ts
│       ├── interactionSteps.ts
│       ├── assertionSteps.ts
│       └── waitSteps.ts
├── config/
│   └── apps.json                    # App configurations
├── discover-app.ts                  # Discovery script
├── playwright.config.ts             # Playwright config
└── package.json                     # Scripts and dependencies
```

---

## NPM Scripts

```bash
npm run build          # Build TypeScript
npm run discover       # Run app discovery
npm run dev:sample     # Start sample app
npm test               # Run all tests
npm run test:headed    # Run tests with browser visible
npm run test:ui        # Open Playwright UI
```

---

## Best Practices

### 1. Run Discovery First
Always run discovery before writing scenarios to ensure elements are cached.

### 2. Use Descriptive Element Names
```gherkin
# Good
When the user clicks "submit registration button"

# Less Good
When the user clicks "button1"
```

### 3. Keep Scenarios Simple
Break complex flows into multiple scenarios.

### 4. Reuse Step Definitions
Step functions are automatically reused across tests.

### 5. Version Control Config
Commit `config/apps.json` to share configurations across team.

### 6. Regular Re-Discovery
Re-run discovery after major UI changes to update selectors.

---

## Next Steps

1. ✅ Run `npm run discover` on your application
2. ✅ Write your first scenario
3. ✅ Generate and run tests
4. ✅ Add custom actions for your domain
5. ✅ Integrate into CI/CD pipeline

---

## Need Help?

- Check [APPLICATION_SUMMARY.md](APPLICATION_SUMMARY.md) for architecture details
- Review examples in the sample app
- Inspect generated code in `tests/generated/` and `tests/steps/`

---

**Happy Testing! 🚀**
