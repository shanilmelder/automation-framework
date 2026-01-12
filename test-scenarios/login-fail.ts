import { GenericTestGenerator } from '../src/core/genericTestGenerator';

const generator = new GenericTestGenerator();

const scenario = `
Scenario: Failed login with invalid credentials
  Given the user navigates to "login page"
  When the user enters "invalid_user" into "username"
  And the user enters "wrong_password" into "password"
  And the user clicks "login button"
  Then the user sees "error alert"
  And "error alert" should say "Login failed! Invalid username or password."
`;

// Parse the scenario
const parsed = generator.parseScenario(scenario);

// Generate step definitions (one-time)
generator.generateStepDefinitions();

// Generate the test file
generator.generateTest(parsed);

console.log('✓ Test generated successfully!');
