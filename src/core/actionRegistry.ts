import { Page } from '@playwright/test';

export interface ActionDefinition {
  name: string;
  description: string;
  patterns: RegExp[];
  paramCount: number;
  stepFunction: string; // Name of the function
  stepImplementation: (page: Page, ...args: any[]) => Promise<void>;
  category: 'navigation' | 'input' | 'interaction' | 'assertion' | 'wait' | 'custom';
}

export interface ActionMatch {
  action: ActionDefinition;
  params: string[];
  confidence: number;
}

export class ActionRegistry {
  private actions: Map<string, ActionDefinition> = new Map();

  constructor() {
    this.registerBuiltInActions();
  }

  registerAction(action: ActionDefinition): void {
    this.actions.set(action.name, action);
    console.log(`✓ Registered action: ${action.name}`);
  }

  getAction(name: string): ActionDefinition | undefined {
    return this.actions.get(name);
  }

  getAllActions(): ActionDefinition[] {
    return Array.from(this.actions.values());
  }

  getActionsByCategory(category: ActionDefinition['category']): ActionDefinition[] {
    return Array.from(this.actions.values()).filter(a => a.category === category);
  }

  matchAction(text: string): ActionMatch | null {
    const normalizedText = text.toLowerCase().trim();
    let bestMatch: ActionMatch | null = null;

    for (const action of this.actions.values()) {
      for (const pattern of action.patterns) {
        const match = normalizedText.match(pattern);
        if (match) {
          const params = match.slice(1).filter(p => p !== undefined);
          const confidence = this.calculateMatchConfidence(match, action);

          if (!bestMatch || confidence > bestMatch.confidence) {
            bestMatch = {
              action,
              params,
              confidence
            };
          }
        }
      }
    }

    return bestMatch;
  }

  private calculateMatchConfidence(match: RegExpMatchArray, action: ActionDefinition): number {
    let confidence = 0.7; // Base confidence

    // Exact parameter count match
    const paramCount = match.slice(1).filter(p => p !== undefined).length;
    if (paramCount === action.paramCount) {
      confidence += 0.2;
    }

    // Full match (not partial)
    if (match[0].length > 10) {
      confidence += 0.1;
    }

    return Math.min(confidence, 1.0);
  }

  private registerBuiltInActions(): void {
    // Navigation Actions
    this.registerAction({
      name: 'navigate',
      description: 'Navigate to a URL or page',
      patterns: [
        /(?:navigates? to|goes? to|visits?|opens?)\s+(?:the\s+)?['""]?(.+?)['""]?$/i,
        /(?:is|are)\s+on\s+(?:the\s+)?['""]?(.+?)['""]?(?:\s+page)?$/i
      ],
      paramCount: 1,
      stepFunction: 'navigateTo',
      stepImplementation: async (page: Page, target: string) => {
        // Implementation will be generated
      },
      category: 'navigation'
    });

    // Input Actions
    this.registerAction({
      name: 'fill',
      description: 'Fill an input field with text',
      patterns: [
        /(?:enters?|types?|fills?|inputs?)\s+['""]?(.+?)['""]?\s+(?:in(?:to)?|to)\s+['""]?(.+?)['""]?$/i,
        /(?:fills?|enters?)\s+(?:the\s+)?['""]?(.+?)['""]?\s+(?:field|input|box)\s+with\s+['""]?(.+?)['""]?$/i,
        /(?:sets?|enters?)\s+['""]?(.+?)['""]?\s+(?:as|to)\s+['""]?(.+?)['""]?$/i
      ],
      paramCount: 2,
      stepFunction: 'fillInput',
      stepImplementation: async (page: Page, value: string, field: string) => {
        // Implementation will be generated
      },
      category: 'input'
    });

    // Click Actions
    this.registerAction({
      name: 'click',
      description: 'Click an element',
      patterns: [
        /(?:clicks?|taps?|presses?)\s+(?:on\s+)?(?:the\s+)?['""]?(.+?)['""]?$/i,
        /(?:selects?|chooses?)\s+(?:the\s+)?['""]?(.+?)['""]?\s+(?:button|link|option)?$/i
      ],
      paramCount: 1,
      stepFunction: 'clickElement',
      stepImplementation: async (page: Page, element: string) => {
        // Implementation will be generated
      },
      category: 'interaction'
    });

    // Double Click
    this.registerAction({
      name: 'doubleClick',
      description: 'Double click an element',
      patterns: [
        /(?:double[\s-]?clicks?)\s+(?:on\s+)?(?:the\s+)?['""]?(.+?)['""]?$/i
      ],
      paramCount: 1,
      stepFunction: 'doubleClickElement',
      stepImplementation: async (page: Page, element: string) => {
        // Implementation will be generated
      },
      category: 'interaction'
    });

    // Hover
    this.registerAction({
      name: 'hover',
      description: 'Hover over an element',
      patterns: [
        /(?:hovers?\s+over|moves?\s+to)\s+(?:the\s+)?['""]?(.+?)['""]?$/i
      ],
      paramCount: 1,
      stepFunction: 'hoverElement',
      stepImplementation: async (page: Page, element: string) => {
        // Implementation will be generated
      },
      category: 'interaction'
    });

    // Select Dropdown
    this.registerAction({
      name: 'select',
      description: 'Select an option from a dropdown',
      patterns: [
        /(?:selects?|chooses?)\s+['""]?(.+?)['""]?\s+from\s+(?:the\s+)?['""]?(.+?)['""]?(?:\s+dropdown)?$/i,
        /(?:sets?)\s+(?:the\s+)?['""]?(.+?)['""]?\s+(?:dropdown|select)\s+to\s+['""]?(.+?)['""]?$/i
      ],
      paramCount: 2,
      stepFunction: 'selectOption',
      stepImplementation: async (page: Page, option: string, dropdown: string) => {
        // Implementation will be generated
      },
      category: 'input'
    });

    // Check Checkbox
    this.registerAction({
      name: 'check',
      description: 'Check a checkbox',
      patterns: [
        /(?:checks?|ticks?|enables?)\s+(?:the\s+)?['""]?(.+?)['""]?\s+(?:checkbox)?$/i
      ],
      paramCount: 1,
      stepFunction: 'checkCheckbox',
      stepImplementation: async (page: Page, checkbox: string) => {
        // Implementation will be generated
      },
      category: 'interaction'
    });

    // Uncheck Checkbox
    this.registerAction({
      name: 'uncheck',
      description: 'Uncheck a checkbox',
      patterns: [
        /(?:unchecks?|unticks?|disables?)\s+(?:the\s+)?['""]?(.+?)['""]?\s+(?:checkbox)?$/i
      ],
      paramCount: 1,
      stepFunction: 'uncheckCheckbox',
      stepImplementation: async (page: Page, checkbox: string) => {
        // Implementation will be generated
      },
      category: 'interaction'
    });

    // Upload File
    this.registerAction({
      name: 'uploadFile',
      description: 'Upload a file',
      patterns: [
        /(?:uploads?)\s+['""]?(.+?)['""]?\s+to\s+(?:the\s+)?['""]?(.+?)['""]?$/i,
        /(?:attaches?)\s+file\s+['""]?(.+?)['""]?\s+to\s+['""]?(.+?)['""]?$/i
      ],
      paramCount: 2,
      stepFunction: 'uploadFile',
      stepImplementation: async (page: Page, element: string, filePath: string) => {
        // Implementation will be generated
      },
      category: 'interaction'
    });

    // Press Key
    this.registerAction({
      name: 'pressKey',
      description: 'Press a keyboard key',
      patterns: [
        /(?:presses?)\s+(?:the\s+)?['""]?(.+?)['""]?\s+key$/i,
        /(?:hits?)\s+['""]?(.+?)['""]?$/i
      ],
      paramCount: 1,
      stepFunction: 'pressKey',
      stepImplementation: async (page: Page, key: string) => {
        // Implementation will be generated
      },
      category: 'interaction'
    });

    // Wait Actions
    this.registerAction({
      name: 'wait',
      description: 'Wait for a duration',
      patterns: [
        /(?:waits?)\s+(?:for\s+)?(\d+)\s+(seconds?|milliseconds?|ms)$/i,
        /(?:pauses?)\s+(?:for\s+)?(\d+)\s+(seconds?|milliseconds?|ms)$/i
      ],
      paramCount: 2,
      stepFunction: 'waitForDuration',
      stepImplementation: async (page: Page, amount: string, unit: string) => {
        // Implementation will be generated
      },
      category: 'wait'
    });

    this.registerAction({
      name: 'waitForElement',
      description: 'Wait for an element to appear',
      patterns: [
        /(?:waits?)\s+for\s+(?:the\s+)?['""]?(.+?)['""]?\s+to\s+(?:appear|be\s+visible|show)$/i
      ],
      paramCount: 1,
      stepFunction: 'waitForElement',
      stepImplementation: async (page: Page, element: string) => {
        // Implementation will be generated
      },
      category: 'wait'
    });

    // Assertion Actions
    this.registerAction({
      name: 'assertVisible',
      description: 'Assert an element is visible',
      patterns: [
        /(?:sees?|views?)\s+(?:the\s+)?['""]?(.+?)['""]?$/i,
        /['""]?(.+?)['""]?\s+(?:is|should\s+be)\s+visible$/i,
        /(?:verif(?:y|ies))\s+(?:that\s+)?(?:the\s+)?['""]?(.+?)['""]?\s+is\s+visible$/i
      ],
      paramCount: 1,
      stepFunction: 'assertElementVisible',
      stepImplementation: async (page: Page, element: string) => {
        // Implementation will be generated
      },
      category: 'assertion'
    });

    this.registerAction({
      name: 'assertText',
      description: 'Assert an element contains text',
      patterns: [
        /(?:sees?|verif(?:y|ies))\s+['""]?(.+?)['""]?\s+contains?\s+['""](.+?)['""]$/i,
        /['""]?(.+?)['""]?\s+(?:contains?|has)\s+(?:text\s+)?['""](.+?)['""]$/i,
        /['""]?(.+?)['""]?\s+(?:should\s+)?(?:say|says?|display|displays?|show|shows?)\s+['""](.+?)['""]$/i,
        /(?:the\s+)?['""]?(.+?)['""]?\s+(?:text|message|content)\s+(?:is|should\s+be)\s+['""](.+?)['""]$/i
      ],
      paramCount: 2,
      stepFunction: 'assertElementText',
      stepImplementation: async (page: Page, element: string, text: string) => {
        // Implementation will be generated
      },
      category: 'assertion'
    });

    this.registerAction({
      name: 'assertNotVisible',
      description: 'Assert an element is not visible',
      patterns: [
        /(?:does\s+not\s+see|cannot\s+see)\s+(?:the\s+)?['""]?(.+?)['""]?$/i,
        /['""]?(.+?)['""]?\s+(?:is|should\s+be)\s+(?:not\s+visible|hidden)$/i
      ],
      paramCount: 1,
      stepFunction: 'assertElementNotVisible',
      stepImplementation: async (page: Page, element: string) => {
        // Implementation will be generated
      },
      category: 'assertion'
    });

    this.registerAction({
      name: 'assertUrl',
      description: 'Assert the current URL',
      patterns: [
        /(?:is|should\s+be)\s+on\s+(?:the\s+)?['""]?(.+?)['""]?\s+(?:page|url)$/i,
        /(?:url|page)\s+(?:is|should\s+be)\s+['""]?(.+?)['""]?$/i
      ],
      paramCount: 1,
      stepFunction: 'assertUrl',
      stepImplementation: async (page: Page, url: string) => {
        // Implementation will be generated
      },
      category: 'assertion'
    });

    this.registerAction({
      name: 'assertCount',
      description: 'Assert element count',
      patterns: [
        /(?:there\s+(?:is|are))\s+(\d+)\s+['""]?(.+?)['""]?(?:\s+elements?)?$/i,
        /(?:sees?|finds?)\s+(\d+)\s+['""]?(.+?)['""]?$/i
      ],
      paramCount: 2,
      stepFunction: 'assertElementCount',
      stepImplementation: async (page: Page, count: string, element: string) => {
        // Implementation will be generated
      },
      category: 'assertion'
    });

    this.registerAction({
      name: 'assertExactText',
      description: 'Assert an element has exact text',
      patterns: [
        /['""]?(.+?)['""]?\s+(?:should\s+)?(?:exactly\s+)?(?:equal|equals?|match|matches?)\s+['""](.+?)['""]$/i,
        /['""]?(.+?)['""]?\s+(?:text|value)\s+(?:should\s+)?(?:be|equal|equals?)\s+['""](.+?)['""]$/i
      ],
      paramCount: 2,
      stepFunction: 'assertElementExactText',
      stepImplementation: async (page: Page, element: string, text: string) => {
        // Implementation will be generated
      },
      category: 'assertion'
    });

    this.registerAction({
      name: 'assertValue',
      description: 'Assert an input element has a specific value',
      patterns: [
        /['""]?(.+?)['""]?\s+(?:value|input)\s+(?:should\s+)?(?:be|is|equals?)\s+['""](.+?)['""]$/i,
        /(?:the\s+)?(?:value|content)\s+of\s+['""]?(.+?)['""]?\s+(?:should\s+)?(?:be|is)\s+['""](.+?)['""]$/i
      ],
      paramCount: 2,
      stepFunction: 'assertElementValue',
      stepImplementation: async (page: Page, element: string, value: string) => {
        // Implementation will be generated
      },
      category: 'assertion'
    });
  }

  generateStepImplementation(action: ActionDefinition): string {
    let implementation = '';

    switch (action.category) {
      case 'navigation':
        implementation = this.generateNavigationStep(action);
        break;
      case 'input':
        implementation = this.generateInputStep(action);
        break;
      case 'interaction':
        implementation = this.generateInteractionStep(action);
        break;
      case 'assertion':
        implementation = this.generateAssertionStep(action);
        break;
      case 'wait':
        implementation = this.generateWaitStep(action);
        break;
      default:
        implementation = this.generateCustomStep(action);
    }

    return implementation;
  }

  private generateNavigationStep(action: ActionDefinition): string {
    return `export async function ${action.stepFunction}(page: Page, target: string): Promise<void> {
  // Resolve target to URL using app config
  const { resolveUrl } = require('../../src/config/appConfig');
  const url = await resolveUrl(target);

  console.log(\`Navigating to: \${url}\`);
  await page.goto(url);
  await page.waitForLoadState('networkidle');
}`;
  }

  private generateInputStep(action: ActionDefinition): string {
    if (action.name === 'select') {
      return `export async function ${action.stepFunction}(page: Page, option: string, dropdown: string): Promise<void> {
  const { resolveSelector } = require('../../src/config/appConfig');
  const selector = await resolveSelector(page, dropdown);

  console.log(\`Selecting "\${option}" from "\${dropdown}"\`);
  await page.selectOption(selector, option);
}`;
    }

    return `export async function ${action.stepFunction}(page: Page, value: string, field: string): Promise<void> {
  const { resolveSelector } = require('../../src/config/appConfig');
  const selector = await resolveSelector(page, field);

  console.log(\`Filling "\${field}" with "\${value}"\`);
  await page.fill(selector, value);
}`;
  }

  private generateInteractionStep(action: ActionDefinition): string {
    const actionMap: { [key: string]: string } = {
      clickElement: 'click',
      doubleClickElement: 'dblclick',
      hoverElement: 'hover',
      checkCheckbox: 'check',
      uncheckCheckbox: 'uncheck'
    };

    const playwrightAction = actionMap[action.stepFunction] || 'click';

    if (action.name === 'uploadFile') {
      return `export async function ${action.stepFunction}(page: Page, element: string, filePath: string): Promise<void> {
  const { resolveSelector } = require('../../src/config/appConfig');
  const selector = await resolveSelector(page, element);

  console.log(\`Uploading file "\${filePath}" to "\${element}"\`);
  await page.setInputFiles(selector, filePath);
}`;
    }

    if (action.name === 'pressKey') {
      return `export async function ${action.stepFunction}(page: Page, key: string): Promise<void> {
  console.log(\`Pressing key: \${key}\`);
  await page.keyboard.press(key);
}`;
    }

    return `export async function ${action.stepFunction}(page: Page, element: string): Promise<void> {
  const { resolveSelector } = require('../../src/config/appConfig');
  const selector = await resolveSelector(page, element);

  console.log(\`${action.description}: "\${element}"\`);
  await page.${playwrightAction}(selector);
}`;
  }

  private generateAssertionStep(action: ActionDefinition): string {
    switch (action.name) {
      case 'assertVisible':
        return `export async function ${action.stepFunction}(page: Page, element: string): Promise<void> {
  const { resolveSelector } = require('../../src/config/appConfig');
  const selector = await resolveSelector(page, element);

  console.log(\`Asserting "\${element}" is visible\`);
  await expect(page.locator(selector)).toBeVisible();
}`;

      case 'assertNotVisible':
        return `export async function ${action.stepFunction}(page: Page, element: string): Promise<void> {
  const { resolveSelector } = require('../../src/config/appConfig');
  const selector = await resolveSelector(page, element);

  console.log(\`Asserting "\${element}" is not visible\`);
  await expect(page.locator(selector)).not.toBeVisible();
}`;

      case 'assertText':
        return `export async function ${action.stepFunction}(page: Page, element: string, text: string): Promise<void> {
  const { resolveSelector } = require('../../src/config/appConfig');
  const selector = await resolveSelector(page, element);

  console.log(\`Asserting "\${element}" contains "\${text}"\`);
  await expect(page.locator(selector)).toContainText(text);
}`;

      case 'assertUrl':
        return `export async function ${action.stepFunction}(page: Page, urlPattern: string): Promise<void> {
  const { resolveUrl } = require('../../src/config/appConfig');
  const expectedUrl = await resolveUrl(urlPattern);

  console.log(\`Asserting URL is: \${expectedUrl}\`);
  await expect(page).toHaveURL(new RegExp(expectedUrl));
}`;

      case 'assertCount':
        return `export async function ${action.stepFunction}(page: Page, count: string, element: string): Promise<void> {
  const { resolveSelector } = require('../../src/config/appConfig');
  const selector = await resolveSelector(page, element);

  const expectedCount = parseInt(count);
  console.log(\`Asserting there are \${expectedCount} "\${element}" elements\`);
  await expect(page.locator(selector)).toHaveCount(expectedCount);
}`;

      case 'assertExactText':
        return `export async function ${action.stepFunction}(page: Page, element: string, text: string): Promise<void> {
  const { resolveSelector } = require('../../src/config/appConfig');
  const selector = await resolveSelector(page, element);

  console.log(\`Asserting "\${element}" has exact text "\${text}"\`);
  await expect(page.locator(selector)).toHaveText(text);
}`;

      case 'assertValue':
        return `export async function ${action.stepFunction}(page: Page, element: string, value: string): Promise<void> {
  const { resolveSelector } = require('../../src/config/appConfig');
  const selector = await resolveSelector(page, element);

  console.log(\`Asserting "\${element}" has value "\${value}"\`);
  await expect(page.locator(selector)).toHaveValue(value);
}`;

      default:
        return `export async function ${action.stepFunction}(page: Page, ...args: any[]): Promise<void> {
  console.log('Assertion:', args);
}`;
    }
  }

  private generateWaitStep(action: ActionDefinition): string {
    if (action.name === 'wait') {
      return `export async function ${action.stepFunction}(page: Page, amount: string, unit: string): Promise<void> {
  const duration = parseInt(amount);
  const ms = unit.startsWith('s') ? duration * 1000 : duration;

  console.log(\`Waiting for \${ms}ms\`);
  await page.waitForTimeout(ms);
}`;
    }

    return `export async function ${action.stepFunction}(page: Page, element: string): Promise<void> {
  const { resolveSelector } = require('../../src/config/appConfig');
  const selector = await resolveSelector(page, element);

  console.log(\`Waiting for "\${element}" to be visible\`);
  await page.waitForSelector(selector, { state: 'visible' });
}`;
  }

  private generateCustomStep(action: ActionDefinition): string {
    return `export async function ${action.stepFunction}(page: Page, ...args: any[]): Promise<void> {
  console.log('Custom action:', '${action.name}', args);
  // Custom implementation here
}`;
  }
}
