export type QuestionType = 'single' | 'multiple' | 'judge' | 'fill' | 'essay';

export interface QuestionOption {
  letter: string;
  content: string;
}

export interface Question {
  id: string;
  type: QuestionType;
  stem: string;
  options?: QuestionOption[];
  answer: string | string[];
  score?: number;
  difficulty?: number;
  tags?: string[];
  hash?: string;
  source?: string;
  metadata?: Record<string, unknown>;
}

export interface QuestionWithContext extends Question {
  pageUrl?: string;
  detectedAt: Date;
  matchedAnswer?: string;
  matchStrategy?: string;
  confidence?: number;
}

export type AnswerFormat = 'letter' | 'text' | 'number' | 'mixed';

export interface AnswerLetter {
  letter: string;
  content: string;
}

export interface ParsedAnswer {
  format: AnswerFormat;
  letters: AnswerLetter[];
  raw: string;
}

export interface AnswerResult {
  questionId: string;
  answer: string;
  parsed: ParsedAnswer;
  confidence: number;
  strategy: string;
}

export interface FillResult {
  success: boolean;
  questionId: string;
  filledValue?: string;
  error?: string;
}

export interface AnswerCandidate {
  questionId: string;
  answer: string;
  score: number;
  source: 'hash' | 'fuzzy' | 'vector' | 'ai';
  metadata?: Record<string, unknown>;
}

export type PluginType = 'parser' | 'filler' | 'hybrid';

export interface PluginMetadata {
  name: string;
  version: string;
  description?: string;
  author?: string;
  homepage?: string;
  supportedPlatforms?: string[];
}

export interface PluginCapabilities {
  questionTypes: string[];
  captureMethods: ('dom' | 'network' | 'iframe')[];
  fillMethods: ('click' | 'input' | 'synthetic')[];
}

export interface ParserResult {
  questions: Question[];
  pageUrl: string;
  capturedAt: Date;
  captureMethod: 'dom' | 'network' | 'iframe';
  rawContent?: string;
}

export interface BasePlugin {
  metadata: PluginMetadata;
  type: PluginType;
  capabilities: PluginCapabilities;
  initialize(): Promise<void>;
  destroy(): Promise<void>;
}

export interface ParserPlugin extends BasePlugin {
  type: 'parser' | 'hybrid';
  parse(html: string, pageUrl: string): Promise<ParserResult>;
  canParse(pageUrl: string, html?: string): Promise<boolean>;
}

export interface FillerPlugin extends BasePlugin {
  type: 'filler' | 'hybrid';
  fill(question: Question, answer: ParsedAnswer): Promise<boolean>;
  canFill(question: Question): Promise<boolean>;
}

export interface HybridPlugin extends BasePlugin {
  type: 'hybrid';
  parse(html: string, pageUrl: string): Promise<ParserResult>;
  canParse(pageUrl: string, html?: string): Promise<boolean>;
  fill(question: Question, answer: ParsedAnswer): Promise<boolean>;
  canFill(question: Question): Promise<boolean>;
}

export type Plugin = ParserPlugin | FillerPlugin | HybridPlugin;

export type PipelineStage = 'capture' | 'parse' | 'match' | 'fill';

export interface CaptureContext {
  pageUrl: string;
  html?: string;
  frameId?: number;
  capturedAt: Date;
  method: 'dom' | 'network' | 'iframe';
}

export interface PipelineContext {
  stage: PipelineStage;
  capture?: CaptureContext;
  parse?: ParserResult;
  questions?: Question[];
  matched?: QuestionWithContext[];
  filled?: FillResult[];
  startTime: Date;
  endTime?: Date;
  errors: PipelineError[];
}

export interface PipelineError {
  stage: PipelineStage;
  message: string;
  details?: unknown;
  timestamp: Date;
}

export interface PipelineOptions {
  enableCache?: boolean;
  enableHooks?: boolean;
  enableEvents?: boolean;
  matchStrategy?: 'hash' | 'fuzzy' | 'vector' | 'ai' | 'cascade';
  timeout?: number;
}

export interface PipelineResult {
  success: boolean;
  context: PipelineContext;
  matched: QuestionWithContext[];
  filled: FillResult[];
  totalTime: number;
  errors: PipelineError[];
}

export interface HookContext {
  stage: PipelineStage;
  data: unknown;
  plugin?: Plugin;
}

export type HookFunction = (context: HookContext) => Promise<void> | void;

export interface Hooks {
  beforeCapture?: HookFunction;
  afterCapture?: HookFunction;
  beforeParse?: HookFunction;
  afterParse?: HookFunction;
  beforeMatch?: HookFunction;
  afterMatch?: HookFunction;
  beforeFill?: HookFunction;
  afterFill?: HookFunction;
  onError?: (error: PipelineError) => Promise<void> | void;
}
