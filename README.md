# Playwright Natural Test Generator

> Generate Playwright tests from plain English - Application-agnostic test automation with auto-discovery and self-healing selectors

[![npm version](https://badge.fury.io/js/playwright-natural-test-generator.svg)](https://www.npmjs.com/package/playwright-natural-test-generator)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## 🚀 What is this?

Write test scenarios in **plain English**, and this framework automatically generates **complete Playwright tests** with:

- ✅ **Auto-discovery** of elements (no manual selector writing)
- ✅ **Self-healing selectors** with fuzzy matching
- ✅ **Application-agnostic** (works with any web app)
- ✅ **20+ built-in actions** (navigation, input, interaction, assertions)
- ✅ **Multi-app support** (test multiple applications)
- ✅ **Zero configuration** required

## 📝 Example

**Input** (Plain English):
```gherkin
Scenario: User login

Given the user navigates to "login page"
When the user enters "admin" into "username"
And the user enters "password123" into "password"
And the user clicks "login button"
Then the user sees "dashboard"
```

**Output** (Generated Playwright Test):
```typescript
test.describe('User login', () => {
  test('should complete the scenario', async ({ page }) => {
    await navigateTo(page, 'login page');
    await fillInput(page, 'admin', 'username');
    await fillInput(page, 'password123', 'password');
    await clickElement(page, 'login button');
    await assertElementVisible(page, 'dashboard');
  });
});
```

## 🎯 Key Features

- **No Manual Selectors** - Auto-discovers all elements on your pages
- **Plain English Tests** - Write scenarios like you talk
- **Self-Healing** - Tests adapt when UI changes
- **Fuzzy Matching** - "username" matches "login username field" automatically
- **Works Anywhere** - No app-specific configuration needed
- **TypeScript Support** - Full type safety and IntelliSense
- **Fast Setup** - Start testing in 2 minutes

## 📦 Installation

### Global Installation (Recommended)

```bash
npm install -g playwright-natural-test-generator
```

### Local Installation

```bash
npm install --save-dev playwright-natural-test-generator @playwright/test
```

## 🏃 Quick Start

### 1. Initialize Your Project

```bash
# Create a new directory
mkdir my-test-project
cd my-test-project

# Initialize npm and install dependencies
npm init -y
npm install --save-dev playwright-natural-test-generator @playwright/test
npx playwright install
```

### 2. Discover Your Application

```bash
# Discover elements on your application
npx playwright-discover my-app http://localhost:3000
```

This will:
- Open your application in a browser
- Scan for all interactive elements
- Generate `config/apps.json` with selectors
- Cache discoveries for future use

### 3. Write a Test Scenario

Create `my-test.txt`:

```gherkin
Scenario: User login

Given the user navigates to "login page"
When the user enters "admin" into "username"
And the user enters "password123" into "password"
And the user clicks "login button"
Then the user sees "dashboard"
```

### 4. Generate Tests

```bash
npx playwright-generate my-test.txt
```

This generates:
- `tests/generated/user-login.spec.ts` - The test file
- `tests/steps/*.ts` - Reusable step definitions

### 5. Run Tests

```bash
npx playwright test
```

## 📖 Usage

### CLI Commands

#### Discovery Command

```bash
npx playwright-discover [appName] [baseUrl]

# Examples:
npx playwright-discover
npx playwright-discover my-app http://localhost:3000
npx playwright-discover staging https://staging.example.com
```

#### Generation Command

```bash
npx playwright-generate <scenario-file>

# Examples:
npx playwright-generate my-test.txt
npx playwright-generate scenarios/login.feature
```

### Programmatic API

```typescript
import { GenericTestGenerator } from 'playwright-natural-test-generator';

const generator = new GenericTestGenerator();

// Parse and generate from scenario text
const scenario = `
Scenario: User login
...
`;

const parsed = generator.parseScenario(scenario);
generator.generateTest(parsed);
generator.generateStepDefinitions();
```

### Configuration

After discovery, edit `config/apps.json`:

```json
{
  "currentApp": "my-app",
  "apps": {
    "my-app": {
      "name": "my-app",
      "baseUrl": "http://localhost:3000",
      "elements": {
        "username": ["#username", "[name='username']"],
        "login button": ["#login-btn", "button[type='submit']"]
      },
      "discoveryEnabled": true,
      "selfHealingEnabled": true
    }
  }
}
```

## 🎨 Supported Actions

### Navigation
```gherkin
Given the user navigates to "login page"
When the user goes to "https://example.com"
When the user visits "home page"
```

### Input
```gherkin
When the user enters "text" into "field name"
When the user types "value" into "input"
When the user selects "option" from "dropdown"
```

### Interaction
```gherkin
When the user clicks "button name"
When the user double-clicks "element"
When the user hovers over "menu item"
When the user checks "checkbox"
When the user uploads "file.pdf" to "file input"
```

### Assertion
```gherkin
Then the user sees "welcome message"
Then the user verifies "element" is visible
Then the user verifies "element" contains "text"
Then there are 5 "product cards"
```

### Wait
```gherkin
When the user waits for 2 seconds
When the user waits for "spinner" to appear
```

## 🔧 Advanced Features

### Custom Actions

```typescript
generator.registerCustomAction({
  name: 'addToCart',
  description: 'Add item to shopping cart',
  patterns: [/adds?\s+"(.+?)"\s+to\s+cart$/i],
  paramCount: 1,
  stepFunction: 'addItemToCart',
  stepImplementation: async (page, item) => {
    // Your custom logic
  },
  category: 'ecommerce'
});
```

### Multi-App Support

```typescript
import { AppConfigManager } from 'playwright-natural-test-generator';

const config = new AppConfigManager();
config.setCurrentApp('staging'); // Switch between apps
```

### Fuzzy Element Matching

Tests automatically match similar element names:
- Test says "username" → Matches "login username field"
- Test says "password" → Matches "login password" (not "forgot password link")

## 📁 Project Structure

After setup, your project will have:

```
my-test-project/
├── config/
│   └── apps.json                   # App configurations
├── tests/
│   ├── generated/                  # Generated test files
│   └── steps/                      # Reusable step definitions
├── node_modules/
│   └── playwright-natural-test-generator/
│       └── src/config/
│           └── discovered-elements.json  # Discovery cache
└── package.json
```

## 🔍 How It Works

1. **Discovery Phase**: Scans your application and finds all interactive elements
2. **Caching**: Stores element selectors with multiple fallback strategies
3. **Generation**: Converts plain English to Playwright test code
4. **Self-Healing**: Automatically recovers when UI changes using:
   - Exact match in config
   - Fuzzy matching with scoring
   - Discovery cache lookup
   - Common pattern matching
   - Live page scanning

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details

## 📚 Documentation

- [Application Summary](APPLICATION_SUMMARY.md) - Detailed architecture and features
- [How To Use](HOW_TO_USE.md) - Complete user guide

## 🐛 Issues

Found a bug? [Create an issue](https://github.com/yourusername/playwright-natural-test-generator/issues)

## ⭐ Show Your Support

Give a ⭐️ if this project helped you!

---

**Built with ❤️ for modern QA teams**
