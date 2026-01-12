import { test, expect } from '@playwright/test';
import { navigateTo } from '../steps/navigationSteps';
import { fillInput } from '../steps/inputSteps';
import { clickElement } from '../steps/interactionSteps';
import { assertElementVisible, assertElementText } from '../steps/assertionSteps';

test.describe('Failed login with invalid credentials', () => {
  test('should complete the scenario', async ({ page }) => {
    // Given the user navigates to "login page"
    await navigateTo(page, 'login page');

    // When the user enters "invalid_user" into "username"
    await fillInput(page, 'invalid_user', 'username');

    // And the user enters "wrong_password" into "password"
    await fillInput(page, 'wrong_password', 'password');

    // And the user clicks "login button"
    await clickElement(page, 'login button');

    // Then the user sees "error alert"
    await assertElementVisible(page, 'error alert');

    // And "error alert" should say "Login failed! Invalid username or password."
    await assertElementText(page, 'error alert', 'login failed! invalid username or password.');

  });
});
