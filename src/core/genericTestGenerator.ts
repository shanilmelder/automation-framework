import * as fs from 'fs';
import * as path from 'path';
import { ActionRegistry, ActionMatch } from './actionRegistry';
import { AppConfigManager } from '../config/appConfig';

export interface TestScenario {
  title: string;
  steps: TestStep[];
}

export interface TestStep {
  text: string;
  action: ActionMatch;
}

export class GenericTestGenerator {
  private actionRegistry: ActionRegistry;
  private configManager: AppConfigManager;

  constructor(configManager?: AppConfigManager) {
    this.actionRegistry = new ActionRegistry();
    this.configManager = configManager || new AppConfigManager();
  }

  registerCustomAction(action: any): void {
    this.actionRegistry.registerAction(action);
  }

  parseScenario(scenarioText: string): TestScenario {
    const lines = scenarioText.split('\n').map(l => l.trim()).filter(l => l);

    if (lines.length === 0) {
      throw new Error('Empty scenario provided');
    }

    let title = 'Generated Test';
    let stepLines: string[] = [];

    // Check for Gherkin-style scenario
    if (lines[0].toLowerCase().startsWith('scenario:')) {
      title = lines[0].substring(9).trim();
      stepLines = lines.slice(1);
    } else if (lines[0].toLowerCase().startsWith('feature:')) {
      // Handle feature files
      const scenarioIndex = lines.findIndex(l => l.toLowerCase().startsWith('scenario:'));
      if (scenarioIndex >= 0) {
        title = lines[scenarioIndex].substring(9).trim();
        stepLines = lines.slice(scenarioIndex + 1);
      } else {
        stepLines = lines.slice(1);
      }
    } else {
      // Plain text steps
      stepLines = lines;
    }

    const steps: TestStep[] = [];

    for (const line of stepLines) {
      // Remove Gherkin keywords (Given, When, Then, And, But)
      const cleanLine = line.replace(/^(Given|When|Then|And|But)\s+/i, '').trim();

      if (!cleanLine) continue;

      const actionMatch = this.actionRegistry.matchAction(cleanLine);

      if (actionMatch) {
        steps.push({
          text: line,
          action: actionMatch
        });
      } else {
        console.warn(`⚠ Could not match action for step: "${cleanLine}"`);
        console.warn('  Skipping this step...');
      }
    }

    if (steps.length === 0) {
      throw new Error('No valid steps found in scenario');
    }

    return { title, steps };
  }

  generateTest(scenario: TestScenario, outputPath?: string): string {
    const fileName = this.toFileName(scenario.title);
    const testPath = outputPath || `./tests/generated/${fileName}.spec.ts`;

    // Collect unique actions used
    const usedActions = new Map<string, any>();
    for (const step of scenario.steps) {
      usedActions.set(step.action.action.name, step.action.action);
    }

    // Generate imports
    const imports = this.generateImports(usedActions);

    // Generate test body
    const testBody = this.generateTestBody(scenario);

    // Combine
    const testCode = `${imports}\n\n${testBody}`;

    // Write file
    const dir = path.dirname(testPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(testPath, testCode);

    console.log(`\n✓ Generated test file: ${testPath}`);
    console.log(`  - ${scenario.steps.length} steps`);
    console.log(`  - ${usedActions.size} unique actions`);

    return testPath;
  }

  generateStepDefinitions(outputPath?: string): void {
    const stepsPath = outputPath || './tests/steps';

    if (!fs.existsSync(stepsPath)) {
      fs.mkdirSync(stepsPath, { recursive: true });
    }

    const actionsByCategory = new Map<string, any[]>();

    for (const action of this.actionRegistry.getAllActions()) {
      const category = action.category;
      if (!actionsByCategory.has(category)) {
        actionsByCategory.set(category, []);
      }
      actionsByCategory.get(category)!.push(action);
    }

    // Generate one file per category
    for (const [category, actions] of actionsByCategory.entries()) {
      const fileName = `${category}Steps.ts`;
      const filePath = path.join(stepsPath, fileName);

      let content = `import { Page, expect } from '@playwright/test';\n\n`;

      for (const action of actions) {
        const stepImpl = this.actionRegistry.generateStepImplementation(action);
        content += stepImpl + '\n\n';
      }

      fs.writeFileSync(filePath, content);
      console.log(`✓ Generated: ${filePath} (${actions.length} actions)`);
    }
  }

  private generateImports(usedActions: Map<string, any>): string {
    const imports = [`import { test, expect } from '@playwright/test';`];

    // Group actions by category
    const byCategory = new Map<string, string[]>();

    for (const action of usedActions.values()) {
      const category = action.category;
      if (!byCategory.has(category)) {
        byCategory.set(category, []);
      }
      byCategory.get(category)!.push(action.stepFunction);
    }

    // Generate import statements
    for (const [category, functions] of byCategory.entries()) {
      const fileName = `${category}Steps`;
      imports.push(`import { ${functions.join(', ')} } from '../steps/${fileName}';`);
    }

    return imports.join('\n');
  }

  private generateTestBody(scenario: TestScenario): string {
    const testName = scenario.title;

    let body = `test.describe('${testName}', () => {\n`;
    body += `  test('should complete the scenario', async ({ page }) => {\n`;

    for (const step of scenario.steps) {
      const action = step.action.action;
      const params = step.action.params;

      // Add comment for the step
      body += `    // ${step.text}\n`;

      // Generate function call
      const paramsList = ['page', ...params.map(p => `'${p}'`)].join(', ');
      body += `    await ${action.stepFunction}(${paramsList});\n\n`;
    }

    body += `  });\n`;
    body += `});\n`;

    return body;
  }

  private toFileName(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  generateMultipleTests(scenarios: TestScenario[], outputDir?: string): string[] {
    const dir = outputDir || './tests/generated';

    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const generatedFiles: string[] = [];

    for (const scenario of scenarios) {
      const filePath = this.generateTest(scenario, path.join(dir, `${this.toFileName(scenario.title)}.spec.ts`));
      generatedFiles.push(filePath);
    }

    return generatedFiles;
  }

  parseMultipleScenarios(text: string): TestScenario[] {
    // Split by "Scenario:" keyword
    const scenarios: TestScenario[] = [];
    const parts = text.split(/(?=Scenario:|Feature:)/i);

    for (const part of parts) {
      if (part.trim()) {
        try {
          const scenario = this.parseScenario(part);
          scenarios.push(scenario);
        } catch (error) {
          console.warn(`Skipping invalid scenario: ${error}`);
        }
      }
    }

    return scenarios;
  }

  async discoverAndConfigure(page: any, appName: string, baseUrl: string): Promise<void> {
    await this.configManager.discoverApp(page, appName, baseUrl);
  }

  setApp(appName: string): void {
    this.configManager.setCurrentApp(appName);
  }

  exportConfig(): string {
    const configPath = './config/apps.json';
    return fs.existsSync(configPath) ? fs.readFileSync(configPath, 'utf-8') : '{}';
  }

  generateDocumentation(): string {
    const actions = this.actionRegistry.getAllActions();

    let doc = '# Supported Test Actions\n\n';
    doc += `This framework supports ${actions.length} built-in actions across multiple categories.\n\n`;

    const byCategory = new Map<string, any[]>();

    for (const action of actions) {
      if (!byCategory.has(action.category)) {
        byCategory.set(action.category, []);
      }
      byCategory.get(action.category)!.push(action);
    }

    for (const [category, categoryActions] of byCategory.entries()) {
      doc += `## ${category.charAt(0).toUpperCase() + category.slice(1)} Actions\n\n`;

      for (const action of categoryActions) {
        doc += `### ${action.name}\n\n`;
        doc += `**Description**: ${action.description}\n\n`;
        doc += `**Example patterns**:\n`;

        for (const pattern of action.patterns) {
          doc += `- "${pattern.source.replace(/\(\?:/g, '(').replace(/\\s\+/g, ' ')}"\n`;
        }

        doc += '\n';
      }
    }

    doc += '\n## Adding Custom Actions\n\n';
    doc += '```typescript\n';
    doc += 'const customAction = {\n';
    doc += '  name: "myAction",\n';
    doc += '  description: "Does something custom",\n';
    doc += '  patterns: [/pattern here/i],\n';
    doc += '  paramCount: 1,\n';
    doc += '  stepFunction: "myActionStep",\n';
    doc += '  stepImplementation: async (page, param) => { /* implementation */ },\n';
    doc += '  category: "custom"\n';
    doc += '};\n\n';
    doc += 'generator.registerCustomAction(customAction);\n';
    doc += '```\n';

    return doc;
  }
}
