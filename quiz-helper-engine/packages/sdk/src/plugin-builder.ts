import type {
  Plugin,
  ParserPlugin,
  FillerPlugin,
  HybridPlugin,
  PluginMetadata,
  PluginCapabilities,
} from '@quiz-helper/types';

export interface SDKConfig {
  pluginId: string;
  version: string;
}

export interface PluginContext {
  config: SDKConfig;
  logger: {
    debug: (msg: string) => void;
    info: (msg: string) => void;
    warn: (msg: string) => void;
    error: (msg: string) => void;
  };
  storage: {
    get: <T>(key: string) => Promise<T | null>;
    set: <T>(key: string, value: T) => Promise<void>;
    delete: (key: string) => Promise<void>;
  };
}

export type PluginInitFunction = (context: PluginContext) => Promise<Plugin> | Plugin;

export interface PluginExport {
  name: string;
  version: string;
  create: PluginInitFunction;
}

export function definePlugin(config: PluginMetadata, capabilities: PluginCapabilities): {
  metadata: PluginMetadata;
  capabilities: PluginCapabilities;
} {
  return {
    metadata: config,
    capabilities,
  };
}

export function defineParserPlugin(
  config: PluginMetadata,
  capabilities: PluginCapabilities,
  implementation: Omit<ParserPlugin, 'metadata' | 'type' | 'capabilities' | 'initialize' | 'destroy'>
): PluginExport {
  return {
    name: config.name,
    version: config.version,
    create: async () => ({
      ...definePlugin(config, capabilities),
      type: capabilities.questionTypes.length > 0 ? 'hybrid' : 'parser',
      ...implementation,
      initialize: async () => {},
      destroy: async () => {},
    } as ParserPlugin | HybridPlugin),
  };
}

export function defineFillerPlugin(
  config: PluginMetadata,
  capabilities: PluginCapabilities,
  implementation: Omit<FillerPlugin, 'metadata' | 'type' | 'capabilities' | 'initialize' | 'destroy'>
): PluginExport {
  return {
    name: config.name,
    version: config.version,
    create: async () => ({
      ...definePlugin(config, capabilities),
      type: 'filler',
      ...implementation,
      initialize: async () => {},
      destroy: async () => {},
    } as FillerPlugin),
  };
}

export { type Plugin, type PluginMetadata, type PluginCapabilities };
