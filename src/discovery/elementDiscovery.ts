import { Page, Locator } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

export interface DiscoveredElement {
  id: string;
  name: string;
  selectors: {
    primary: string;
    alternatives: string[];
  };
  type: 'button' | 'input' | 'link' | 'select' | 'textarea' | 'checkbox' | 'radio' | 'image' | 'other';
  properties: {
    text?: string;
    placeholder?: string;
    ariaLabel?: string;
    role?: string;
    type?: string;
    href?: string;
  };
  location: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  isInteractive: boolean;
  confidence: number;
}

export interface PageMap {
  url: string;
  title: string;
  elements: DiscoveredElement[];
  discoveredAt: number;
}

export class ElementDiscovery {
  private discoveredPages: Map<string, PageMap> = new Map();
  private outputPath: string;

  constructor(outputPath: string = './src/config/discovered-elements.json') {
    // Convert to absolute path to handle execution from different directories
    this.outputPath = path.isAbsolute(outputPath)
      ? outputPath
      : path.resolve(process.cwd(), outputPath);
    // console.log(`📁 ElementDiscovery loading from: ${this.outputPath}`);
    this.loadDiscoveredElements();
  }

  private loadDiscoveredElements(): void {
    if (fs.existsSync(this.outputPath)) {
      const content = fs.readFileSync(this.outputPath, 'utf-8');
      const data = JSON.parse(content);
      this.discoveredPages = new Map(Object.entries(data));
    }
  }

  private saveDiscoveredElements(): void {
    const dir = path.dirname(this.outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const data = Object.fromEntries(this.discoveredPages);
    fs.writeFileSync(this.outputPath, JSON.stringify(data, null, 2));
  }

  async discoverPage(page: Page): Promise<PageMap> {
    const url = page.url();
    const title = await page.title();

    console.log(`Discovering elements on page: ${url}`);

    const elements = await this.discoverElements(page);

    const pageMap: PageMap = {
      url,
      title,
      elements,
      discoveredAt: Date.now()
    };

    this.discoveredPages.set(this.normalizeUrl(url), pageMap);
    this.saveDiscoveredElements();

    console.log(`Discovered ${elements.length} elements on ${title}`);

    return pageMap;
  }

  private async discoverElements(page: Page): Promise<DiscoveredElement[]> {
    const elements: DiscoveredElement[] = [];

    // Discover all interactive elements and elements with IDs or test attributes
    const interactiveSelectors = [
      'button',
      'a[href]',
      'input',
      'select',
      'textarea',
      '[role="button"]',
      '[role="link"]',
      '[role="textbox"]',
      '[onclick]',
      '[type="submit"]',
      '[id]',
      '[data-testid]',
    ];

    for (const selector of interactiveSelectors) {
      const locators = await page.locator(selector).all();

      for (let i = 0; i < locators.length; i++) {
        try {
          const element = await this.analyzeElement(locators[i], selector, i);
          if (element) {
            elements.push(element);
          }
        } catch (error) {
          // Skip elements that can't be analyzed
          continue;
        }
      }
    }

    // Remove duplicates (same element detected by multiple selectors)
    return this.deduplicateElements(elements);
  }

  private async analyzeElement(locator: Locator, baseSelector: string, index: number): Promise<DiscoveredElement | null> {
    try {
      const isVisible = await locator.isVisible();
      if (!isVisible) {
        return null;
      }

      const elementData = await locator.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        return {
          tagName: el.tagName.toLowerCase(),
          id: el.id,
          className: el.className,
          textContent: el.textContent?.trim().substring(0, 100),
          dataTestId: el.getAttribute('data-testid'),
          dataTest: el.getAttribute('data-test'),
          ariaLabel: el.getAttribute('aria-label'),
          role: el.getAttribute('role'),
          type: el.getAttribute('type'),
          placeholder: (el as HTMLInputElement).placeholder,
          href: (el as HTMLAnchorElement).href,
          name: el.getAttribute('name'),
          value: (el as HTMLInputElement).value,
          location: {
            x: rect.x,
            y: rect.y,
            width: rect.width,
            height: rect.height
          }
        };
      });

      // Generate selectors
      const selectors = this.generateSelectors(elementData, baseSelector, index);

      // Determine element type
      const type = this.determineElementType(elementData);

      // Generate friendly name
      const name = this.generateElementName(elementData);

      // Calculate confidence score
      const confidence = this.calculateConfidence(elementData);

      const element: DiscoveredElement = {
        id: this.generateElementId(elementData, index),
        name,
        selectors,
        type,
        properties: {
          text: elementData.textContent,
          placeholder: elementData.placeholder,
          ariaLabel: elementData.ariaLabel || undefined,
          role: elementData.role || undefined,
          type: elementData.type || undefined,
          href: elementData.href || undefined
        },
        location: elementData.location,
        isInteractive: true,
        confidence
      };

      return element;
    } catch (error) {
      return null;
    }
  }

  private generateSelectors(elementData: any, baseSelector: string, index: number): { primary: string; alternatives: string[] } {
    const alternatives: string[] = [];

    // Priority 1: data-testid
    if (elementData.dataTestId) {
      return {
        primary: `[data-testid="${elementData.dataTestId}"]`,
        alternatives: this.buildAlternativeSelectors(elementData, baseSelector)
      };
    }

    // Priority 2: data-test
    if (elementData.dataTest) {
      return {
        primary: `[data-test="${elementData.dataTest}"]`,
        alternatives: this.buildAlternativeSelectors(elementData, baseSelector)
      };
    }

    // Priority 3: ID
    if (elementData.id) {
      return {
        primary: `#${elementData.id}`,
        alternatives: this.buildAlternativeSelectors(elementData, baseSelector)
      };
    }

    // Priority 4: name attribute
    if (elementData.name) {
      return {
        primary: `${elementData.tagName}[name="${elementData.name}"]`,
        alternatives: this.buildAlternativeSelectors(elementData, baseSelector)
      };
    }

    // Priority 5: text content (for buttons, links)
    if (elementData.textContent && ['button', 'a'].includes(elementData.tagName)) {
      return {
        primary: `text=${elementData.textContent}`,
        alternatives: this.buildAlternativeSelectors(elementData, baseSelector)
      };
    }

    // Priority 6: aria-label
    if (elementData.ariaLabel) {
      return {
        primary: `[aria-label="${elementData.ariaLabel}"]`,
        alternatives: this.buildAlternativeSelectors(elementData, baseSelector)
      };
    }

    // Priority 7: placeholder (for inputs)
    if (elementData.placeholder) {
      return {
        primary: `[placeholder="${elementData.placeholder}"]`,
        alternatives: this.buildAlternativeSelectors(elementData, baseSelector)
      };
    }

    // Fallback: CSS selector with nth-child
    const primary = `${baseSelector}:nth-of-type(${index + 1})`;

    return {
      primary,
      alternatives: this.buildAlternativeSelectors(elementData, baseSelector)
    };
  }

  private buildAlternativeSelectors(elementData: any, baseSelector: string): string[] {
    const alternatives: string[] = [];

    if (elementData.id) {
      alternatives.push(`#${elementData.id}`);
    }

    if (elementData.dataTestId) {
      alternatives.push(`[data-testid="${elementData.dataTestId}"]`);
    }

    if (elementData.name) {
      alternatives.push(`[name="${elementData.name}"]`);
    }

    if (elementData.ariaLabel) {
      alternatives.push(`[aria-label="${elementData.ariaLabel}"]`);
    }

    if (elementData.role) {
      alternatives.push(`[role="${elementData.role}"]`);
    }

    if (elementData.className && typeof elementData.className === 'string') {
      const classes = elementData.className.trim().split(/\s+/).slice(0, 2).join('.');
      if (classes) {
        alternatives.push(`${elementData.tagName}.${classes}`);
      }
    }

    return alternatives;
  }

  private determineElementType(elementData: any): DiscoveredElement['type'] {
    const tagName = elementData.tagName;
    const type = elementData.type;

    if (tagName === 'button' || type === 'submit' || type === 'button') {
      return 'button';
    } else if (tagName === 'input') {
      if (type === 'checkbox') return 'checkbox';
      if (type === 'radio') return 'radio';
      return 'input';
    } else if (tagName === 'a') {
      return 'link';
    } else if (tagName === 'select') {
      return 'select';
    } else if (tagName === 'textarea') {
      return 'textarea';
    } else if (tagName === 'img') {
      return 'image';
    }

    return 'other';
  }

  private generateElementName(elementData: any): string {
    // Priority order for naming
    if (elementData.ariaLabel) {
      return this.toFriendlyName(elementData.ariaLabel);
    }

    if (elementData.dataTestId) {
      return this.toFriendlyName(elementData.dataTestId);
    }

    if (elementData.textContent) {
      return this.toFriendlyName(elementData.textContent);
    }

    if (elementData.placeholder) {
      return this.toFriendlyName(elementData.placeholder);
    }

    if (elementData.name) {
      return this.toFriendlyName(elementData.name);
    }

    if (elementData.id) {
      return this.toFriendlyName(elementData.id);
    }

    return `${elementData.tagName}_element`;
  }

  private toFriendlyName(text: string): string {
    return text
      .replace(/[_-]/g, ' ')
      .replace(/([A-Z])/g, ' $1')
      .toLowerCase()
      .trim()
      .substring(0, 50);
  }

  private generateElementId(elementData: any, index: number): string {
    const base = elementData.id || elementData.dataTestId || elementData.name || `${elementData.tagName}_${index}`;
    return base.replace(/[^a-zA-Z0-9_-]/g, '_');
  }

  private calculateConfidence(elementData: any): number {
    let confidence = 0.5;

    if (elementData.dataTestId || elementData.dataTest) confidence += 0.3;
    if (elementData.id) confidence += 0.2;
    if (elementData.ariaLabel) confidence += 0.1;
    if (elementData.name) confidence += 0.1;
    if (elementData.textContent) confidence += 0.05;

    return Math.min(confidence, 1.0);
  }

  private deduplicateElements(elements: DiscoveredElement[]): DiscoveredElement[] {
    const uniqueElements = new Map<string, DiscoveredElement>();

    for (const element of elements) {
      const key = `${element.location.x}_${element.location.y}_${element.name}`;

      if (!uniqueElements.has(key) || element.confidence > uniqueElements.get(key)!.confidence) {
        uniqueElements.set(key, element);
      }
    }

    return Array.from(uniqueElements.values());
  }

  private normalizeUrl(url: string): string {
    // Remove query params and hash for storage key
    try {
      const urlObj = new URL(url);
      return `${urlObj.origin}${urlObj.pathname}`;
    } catch {
      return url;
    }
  }

  findElementByDescription(description: string, pageUrl?: string): DiscoveredElement | null {
    const normalizedDesc = description.toLowerCase();

    let searchPages = Array.from(this.discoveredPages.values());

    if (pageUrl) {
      const normalizedUrl = this.normalizeUrl(pageUrl);
      const page = this.discoveredPages.get(normalizedUrl);
      if (page) {
        searchPages = [page];
      }
    }

    for (const page of searchPages) {
      for (const element of page.elements) {
        // Check name match
        if (element.name.toLowerCase().includes(normalizedDesc)) {
          return element;
        }

        // Check text content match
        if (element.properties.text?.toLowerCase().includes(normalizedDesc)) {
          return element;
        }

        // Check placeholder match
        if (element.properties.placeholder?.toLowerCase().includes(normalizedDesc)) {
          return element;
        }

        // Check aria-label match
        if (element.properties.ariaLabel?.toLowerCase().includes(normalizedDesc)) {
          return element;
        }
      }
    }

    return null;
  }

  getDiscoveredPages(): PageMap[] {
    return Array.from(this.discoveredPages.values());
  }

  exportToSelectorConfig(): { [key: string]: string } {
    const config: { [key: string]: string } = {};

    for (const page of this.discoveredPages.values()) {
      for (const element of page.elements) {
        config[element.name] = element.selectors.primary;
      }
    }

    return config;
  }

  generateReport(): string {
    let report = '# Auto-Discovered Elements Report\n\n';

    for (const [url, page] of this.discoveredPages.entries()) {
      report += `## Page: ${page.title}\n`;
      report += `**URL**: ${url}\n`;
      report += `**Discovered**: ${new Date(page.discoveredAt).toLocaleString()}\n`;
      report += `**Elements Found**: ${page.elements.length}\n\n`;

      report += '### Interactive Elements\n\n';
      report += '| Name | Type | Selector | Confidence |\n';
      report += '|------|------|----------|------------|\n';

      for (const element of page.elements) {
        report += `| ${element.name} | ${element.type} | \`${element.selectors.primary}\` | ${(element.confidence * 100).toFixed(0)}% |\n`;
      }

      report += '\n';
    }

    return report;
  }
}
