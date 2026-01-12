// Core exports
export { GenericTestGenerator } from './core/genericTestGenerator';
export { ActionRegistry } from './core/actionRegistry';
export { AppConfigManager, getConfigManager, resolveUrl, resolveSelector, setCurrentApp, getCurrentApp } from './config/appConfig';
export { ElementDiscovery } from './discovery/elementDiscovery';

// Type exports
export type { TestScenario, TestStep } from './core/genericTestGenerator';
export type { AppConfig } from './config/appConfig';
export type { DiscoveredElement, PageMap } from './discovery/elementDiscovery';
