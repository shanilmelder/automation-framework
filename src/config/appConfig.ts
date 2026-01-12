import { Page } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { ElementDiscovery, DiscoveredElement } from '../discovery/elementDiscovery';

export interface AppConfig {
  name: string;
  baseUrl: string;
  selectorStrategy: 'auto' | 'testid' | 'id' | 'css' | 'xpath';
  pages: { [key: string]: string };
  elements: { [key: string]: string[] }; // Multiple selector strategies per element
  discoveryEnabled: boolean;
  selfHealingEnabled: boolean;
}

export class AppConfigManager {
  private configs: Map<string, AppConfig> = new Map();
  private currentApp: string | null = null;
  private elementDiscovery: ElementDiscovery;
  private configPath: string;

  constructor(configPath: string = './config/apps.json') {
    // Convert to absolute path to handle execution from different directories
    this.configPath = path.isAbsolute(configPath)
      ? configPath
      : path.resolve(process.cwd(), configPath);
    // console.log(`📁 AppConfigManager loading from: ${this.configPath}`);
    this.elementDiscovery = new ElementDiscovery();
    this.loadConfigs();
  }

  private loadConfigs(): void {
    if (fs.existsSync(this.configPath)) {
      try {
        const content = fs.readFileSync(this.configPath, 'utf-8');
        const data = JSON.parse(content);

        if (data.apps) {
          for (const [name, config] of Object.entries(data.apps)) {
            this.configs.set(name, config as AppConfig);
          }
        }

        if (data.currentApp) {
          this.currentApp = data.currentApp;
        }

        console.log(`✓ Loaded ${this.configs.size} app configuration(s)`);
      } catch (error) {
        console.warn('Could not load app configs, using defaults');
        this.createDefaultConfig();
      }
    } else {
      this.createDefaultConfig();
    }
  }

  private createDefaultConfig(): void {
    const defaultConfig: AppConfig = {
      name: 'default',
      baseUrl: 'http://localhost:3000',
      selectorStrategy: 'auto',
      pages: {},
      elements: {},
      discoveryEnabled: true,
      selfHealingEnabled: true
    };

    this.configs.set('default', defaultConfig);
    this.currentApp = 'default';
    this.saveConfigs();
  }

  saveConfigs(): void {
    const dir = path.dirname(this.configPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const data = {
      currentApp: this.currentApp,
      apps: Object.fromEntries(this.configs)
    };

    fs.writeFileSync(this.configPath, JSON.stringify(data, null, 2));
    console.log(`✓ Saved app configurations to ${this.configPath}`);
  }

  addApp(config: AppConfig): void {
    this.configs.set(config.name, config);
    if (!this.currentApp) {
      this.currentApp = config.name;
    }
    this.saveConfigs();
  }

  setCurrentApp(appName: string): void {
    if (!this.configs.has(appName)) {
      throw new Error(`App "${appName}" not found in configuration`);
    }
    this.currentApp = appName;
    this.saveConfigs();
  }

  getCurrentApp(): AppConfig {
    if (!this.currentApp) {
      throw new Error('No current app set');
    }

    const config = this.configs.get(this.currentApp);
    if (!config) {
      throw new Error(`Current app "${this.currentApp}" not found`);
    }

    return config;
  }

  getApp(appName: string): AppConfig | undefined {
    return this.configs.get(appName);
  }

  getAllApps(): AppConfig[] {
    return Array.from(this.configs.values());
  }

  async resolveUrl(pageName: string): Promise<string> {
    const config = this.getCurrentApp();

    // Check if it's already a full URL
    if (pageName.startsWith('http://') || pageName.startsWith('https://')) {
      return pageName;
    }

    // Check if it's in the page map
    if (config.pages[pageName]) {
      const path = config.pages[pageName];
      return path.startsWith('http') ? path : `${config.baseUrl}${path}`;
    }

    // Check if pageName looks like a descriptive name (contains spaces or is not a valid path)
    // In this case, check if baseUrl already points to a specific page
    if (pageName.includes(' ') || !pageName.startsWith('/')) {
      // If baseUrl already contains a full path to a page, just return it
      if (config.baseUrl.includes('.html') || config.baseUrl.includes('.htm') ||
          config.baseUrl.endsWith('/') || config.pages[pageName] === undefined) {
        console.log(`⚠ Page "${pageName}" not found in config, using baseUrl: ${config.baseUrl}`);
        return config.baseUrl;
      }
    }

    // Treat as a path
    return `${config.baseUrl}${pageName.startsWith('/') ? pageName : '/' + pageName}`;
  }

  async resolveSelector(page: Page, elementDescription: string): Promise<string> {
    const config = this.getCurrentApp();

    // Strategy 1: Check if exact match in config
    if (config.elements[elementDescription]) {
      const selectors = config.elements[elementDescription];

      // Try each selector until one works
      for (const selector of selectors) {
        try {
          const count = await page.locator(selector).count();
          if (count > 0) {
            return selector;
          }
        } catch {
          continue;
        }
      }
    }

    // Strategy 1.5: Check for partial/fuzzy match in config elements
    const normalizedDesc = elementDescription.toLowerCase().trim();
    const matches: Array<{ name: string; selectors: string[]; score: number }> = [];

    for (const [configName, selectors] of Object.entries(config.elements)) {
      const normalizedConfigName = configName.toLowerCase().trim();

      // Calculate match score (higher is better)
      let score = 0;

      // Exact substring match
      if (normalizedConfigName === normalizedDesc) {
        score = 100; // Exact match (should have been caught earlier, but just in case)
      } else if (normalizedConfigName.includes(normalizedDesc)) {
        // Description is contained in config name (e.g., "password" in "login password")
        score = 50 + (normalizedDesc.length / normalizedConfigName.length) * 50;
      } else if (normalizedDesc.includes(normalizedConfigName)) {
        // Config name is contained in description
        score = 30 + (normalizedConfigName.length / normalizedDesc.length) * 20;
      }

      // Boost score if words match in the right context (e.g., both contain "login")
      const descWords = normalizedDesc.split(/\s+/);
      const configWords = normalizedConfigName.split(/\s+/);
      const matchingWords = descWords.filter(word => configWords.includes(word));

      if (matchingWords.length > 0) {
        score += matchingWords.length * 10;
      }

      if (score > 0) {
        matches.push({ name: configName, selectors, score });
      }
    }

    // Sort by score (highest first)
    matches.sort((a, b) => b.score - a.score);

    // Try the best matches first
    for (const match of matches) {
      for (const selector of match.selectors) {
        try {
          const count = await page.locator(selector).count();
          if (count > 0) {
            console.log(`✓ Resolved "${elementDescription}" using fuzzy match to "${match.name}"`);
            // Cache this match for future use
            this.addElementToConfig(elementDescription, selector);
            return selector;
          }
        } catch {
          continue;
        }
      }
    }

    // Strategy 2: Use auto-discovery if enabled
    if (config.discoveryEnabled) {
      const discovered = this.elementDiscovery.findElementByDescription(
        elementDescription,
        page.url()
      );

      if (discovered) {
        // Try primary selector first
        try {
          const count = await page.locator(discovered.selectors.primary).count();
          if (count > 0) {
            // Cache it for future use
            this.addElementToConfig(elementDescription, discovered.selectors.primary);
            return discovered.selectors.primary;
          }
        } catch {
          // Try alternatives
          for (const alt of discovered.selectors.alternatives) {
            try {
              const count = await page.locator(alt).count();
              if (count > 0) {
                this.addElementToConfig(elementDescription, alt);
                return alt;
              }
            } catch {
              continue;
            }
          }
        }
      }
    }

    // Strategy 3: Try common selector patterns based on description
    const commonSelectors = this.generateCommonSelectors(elementDescription);
    for (const selector of commonSelectors) {
      try {
        const count = await page.locator(selector).count();
        if (count > 0) {
          this.addElementToConfig(elementDescription, selector);
          return selector;
        }
      } catch {
        continue;
      }
    }

    // Strategy 4: Fallback - trigger live discovery
    if (config.discoveryEnabled) {
      console.log(`⚠ Element "${elementDescription}" not found, triggering page discovery...`);
      await this.elementDiscovery.discoverPage(page);

      // Try one more time after discovery
      const discovered = this.elementDiscovery.findElementByDescription(
        elementDescription,
        page.url()
      );

      if (discovered) {
        this.addElementToConfig(elementDescription, discovered.selectors.primary);
        return discovered.selectors.primary;
      }
    }

    throw new Error(
      `Could not resolve selector for element: "${elementDescription}"\n` +
      `Tried: config lookup, auto-discovery, common patterns, live discovery\n` +
      `Please add this element to your app configuration or use a more specific description.`
    );
  }

  private generateCommonSelectors(description: string): string[] {
    const normalized = description.toLowerCase().replace(/\s+/g, '-');
    const selectors: string[] = [];

    // Test ID variations
    selectors.push(`[data-testid="${normalized}"]`);
    selectors.push(`[data-testid="${description}"]`);
    selectors.push(`[data-test="${normalized}"]`);

    // ID variations
    selectors.push(`#${normalized}`);
    selectors.push(`#${description.replace(/\s+/g, '')}`);

    // Name attribute
    selectors.push(`[name="${normalized}"]`);
    selectors.push(`[name="${description}"]`);

    // Aria label
    selectors.push(`[aria-label="${description}"]`);

    // Placeholder
    selectors.push(`[placeholder="${description}"]`);

    // Text content
    selectors.push(`text=${description}`);
    selectors.push(`text="${description}"`);

    // Common button/link patterns
    if (description.toLowerCase().includes('button')) {
      selectors.push(`button:has-text("${description.replace(/\s*button\s*/i, '').trim()}")`);
    }
    if (description.toLowerCase().includes('link')) {
      selectors.push(`a:has-text("${description.replace(/\s*link\s*/i, '').trim()}")`);
    }

    return selectors;
  }

  private addElementToConfig(description: string, selector: string): void {
    const config = this.getCurrentApp();

    if (!config.elements[description]) {
      config.elements[description] = [selector];
    } else if (!config.elements[description].includes(selector)) {
      config.elements[description].unshift(selector); // Add to front as it's working
    }

    this.saveConfigs();
  }

  addPageToConfig(pageName: string, urlPath: string): void {
    const config = this.getCurrentApp();
    config.pages[pageName] = urlPath;
    this.saveConfigs();
  }

  async discoverApp(page: Page, appName: string, baseUrl: string): Promise<void> {
    console.log(`\n🔍 Discovering application: ${appName}`);
    console.log(`Base URL: ${baseUrl}\n`);

    // Create new app config
    const appConfig: AppConfig = {
      name: appName,
      baseUrl,
      selectorStrategy: 'auto',
      pages: {},
      elements: {},
      discoveryEnabled: true,
      selfHealingEnabled: true
    };

    // Discover current page
    await page.goto(baseUrl);
    const pageMap = await this.elementDiscovery.discoverPage(page);

    // Add discovered elements to config
    for (const element of pageMap.elements) {
      appConfig.elements[element.name] = [
        element.selectors.primary,
        ...element.selectors.alternatives
      ];
    }

    // Add to configs
    this.addApp(appConfig);
    this.setCurrentApp(appName);

    console.log(`\n✓ Application "${appName}" discovered and configured`);
    console.log(`  - ${pageMap.elements.length} elements found`);
    console.log(`  - Configuration saved to ${this.configPath}`);
  }

  exportDiscoveredElements(): { [key: string]: string } {
    return this.elementDiscovery.exportToSelectorConfig();
  }

  generateDiscoveryReport(): string {
    return this.elementDiscovery.generateReport();
  }

  resetDiscovery(): void {
    this.elementDiscovery = new ElementDiscovery();
  }

  importLegacySelectors(selectors: { [key: string]: string }): void {
    const config = this.getCurrentApp();

    for (const [name, selector] of Object.entries(selectors)) {
      if (!config.elements[name]) {
        config.elements[name] = [selector];
      }
    }

    this.saveConfigs();
    console.log(`✓ Imported ${Object.keys(selectors).length} legacy selectors`);
  }

  importLegacyUrls(urls: { [key: string]: string }): void {
    const config = this.getCurrentApp();

    for (const [name, url] of Object.entries(urls)) {
      if (!config.pages[name]) {
        config.pages[name] = url;
      }
    }

    this.saveConfigs();
    console.log(`✓ Imported ${Object.keys(urls).length} legacy URLs`);
  }
}

// Singleton instance for easy access
let configManager: AppConfigManager | null = null;

export function getConfigManager(): AppConfigManager {
  if (!configManager) {
    configManager = new AppConfigManager();
  }
  return configManager;
}

export async function resolveUrl(pageName: string): Promise<string> {
  return getConfigManager().resolveUrl(pageName);
}

export async function resolveSelector(page: Page, elementDescription: string): Promise<string> {
  return getConfigManager().resolveSelector(page, elementDescription);
}

export function setCurrentApp(appName: string): void {
  getConfigManager().setCurrentApp(appName);
}

export function getCurrentApp(): AppConfig {
  return getConfigManager().getCurrentApp();
}
