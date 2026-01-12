import { test, expect } from '@playwright/test';
import { navigateTo } from '../steps/navigationSteps';
import { fillInput } from '../steps/inputSteps';
import { clickElement } from '../steps/interactionSteps';
import { assertElementVisible } from '../steps/assertionSteps';

test.describe('Successful login', () => {
  test('should complete the scenario', async ({ page }) => {
    // Given the user navigates to "login page"
    await navigateTo(page, 'login page');

    // When the user enters "admin" into "username"
    await fillInput(page, 'admin', 'username');

    // And the user enters "password123" into "password"
    await fillInput(page, 'password123', 'password');

    // And the user clicks "login button"
    await clickElement(page, 'login button');

    // Then the user sees "dashboard"
    await assertElementVisible(page, 'dashboard');

  });
});
