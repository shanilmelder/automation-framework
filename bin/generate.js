#!/usr/bin/env node

const path = require('path');
const fs = require('fs');

async function generate() {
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
    const scenarioFile = args[0];

    if (!scenarioFile) {
      console.error('❌ No scenario file provided');
      console.log('\nUsage: npx playwright-generate <scenario-file>');
      console.log('Example: npx playwright-generate my-scenario.txt\n');
      process.exit(1);
    }

    const scenarioPath = path.resolve(cwd, scenarioFile);

    if (!fs.existsSync(scenarioPath)) {
      console.error(`❌ Scenario file not found: ${scenarioPath}`);
      process.exit(1);
    }

    console.log(`\n📝 Reading scenario from: ${scenarioFile}`);

    const scenarioText = fs.readFileSync(scenarioPath, 'utf-8');
    const generator = new GenericTestGenerator();

    // Check if it's a single scenario or multiple
    const hasMultipleScenarios = (scenarioText.match(/Scenario:/gi) || []).length > 1;

    if (hasMultipleScenarios) {
      console.log('📚 Multiple scenarios detected\n');
      const scenarios = generator.parseMultipleScenarios(scenarioText);

      console.log(`✅ Parsed ${scenarios.length} scenarios`);

      const testFiles = generator.generateMultipleTests(scenarios);

      console.log(`\n✅ Generated ${testFiles.length} test files:`);
      testFiles.forEach(file => console.log(`   - ${file}`));

    } else {
      console.log('📄 Single scenario detected\n');
      const scenario = generator.parseScenario(scenarioText);

      console.log(`✅ Parsed scenario: ${scenario.title}`);
      console.log(`   Steps: ${scenario.steps.length}`);

      const testFile = generator.generateTest(scenario);

      console.log(`\n✅ Generated test file: ${testFile}`);
    }

    // Generate step definitions
    console.log('\n📦 Generating step definitions...');
    generator.generateStepDefinitions();

    console.log('\n✅ Generation complete!');
    console.log('\n💡 Next steps:');
    console.log('   1. Review generated tests in tests/generated/');
    console.log('   2. Review step definitions in tests/steps/');
    console.log('   3. Run tests with: npm test\n');

  } catch (error) {
    console.error('❌ Generation failed:', error.message);
    if (error.stack) {
      console.error('\nStack trace:');
      console.error(error.stack);
    }
    process.exit(1);
  }
}

// Show help
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`
Playwright Natural Test Generator - Test Generation Tool

Usage:
  npx playwright-generate <scenario-file>

Arguments:
  scenario-file   Path to file containing test scenarios

Example scenario file (my-test.txt):
  Scenario: User login

  Given the user navigates to "login page"
  When the user enters "admin" into "username"
  And the user enters "password123" into "password"
  And the user clicks "login button"
  Then the user sees "dashboard"

Examples:
  npx playwright-generate my-test.txt
  npx playwright-generate scenarios/login.feature

Options:
  -h, --help    Show this help message
  `);
  process.exit(0);
}

generate();
