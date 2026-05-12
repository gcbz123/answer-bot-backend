export interface PackageManifest {
  name: string;
  version: string;
  description?: string;
  type?: 'commonjs' | 'module';
  main?: string;
  types?: string;
  exports?: Record<string, string>;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  quizHelper?: {
    pluginType: 'parser' | 'filler' | 'hybrid';
    supportedPlatforms?: string[];
    supportedQuestionTypes?: string[];
  };
}

export function createPackageManifest(params: {
  name: string;
  version: string;
  description?: string;
  main?: string;
  types?: string;
  exports?: Record<string, string>;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  quizHelper?: {
    pluginType: 'parser' | 'filler' | 'hybrid';
    supportedPlatforms?: string[];
    supportedQuestionTypes?: string[];
  };
}): PackageManifest {
  const { quizHelper, ...rest } = params;
  
  return {
    ...rest,
    type: 'module',
    quizHelper,
  };
}
