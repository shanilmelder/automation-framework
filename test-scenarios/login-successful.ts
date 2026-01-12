import { GenericTestGenerator } from '../src/core/genericTestGenerator';

const generator = new GenericTestGenerator();

const scenario = `
Scenario: Successful login
  Given the user navigates to "login page"
  When the user enters "admin" into "username"
  And the user enters "password123" into "password"
  And the user clicks "login button"
  Then the user sees "dashboard"
`;

// Parse the scenario
const parsed = generator.parseScenario(scenario);

// Generate step definitions (one-time)
generator.generateStepDefinitions();

// Generate the test file
generator.generateTest(parsed);

console.log('✓ Test generated successfully!');
