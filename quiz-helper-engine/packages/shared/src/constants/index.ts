export const APP_NAME = 'quiz-helper-engine';
export const APP_VERSION = '0.0.0';

export const DEFAULT_CDP_PORT = 9222;
export const DEFAULT_CDP_HOST = 'localhost';

export const DEFAULT_SERVER_PORT = 3000;
export const DEFAULT_SERVER_HOST = '0.0.0.0';

export const DEFAULT_FUSE_THRESHOLD = 0.35;
export const MIN_FUSE_THRESHOLD = 0;
export const MAX_FUSE_THRESHOLD = 1;

export const DEFAULT_CACHE_SIZE = 1000;
export const MAX_HTML_LENGTH = 1024 * 500;

export const SUPPORTED_QUESTION_TYPES = [
  'single',    // 单选题
  'multiple',  // 多选题
  'judge',     // 判断题
  'fill',      // 填空题
  'essay',     // 问答题
] as const;

export const ANSWER_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

export const MATCH_STRATEGIES = {
  HASH: 'hash',
  FUZZY: 'fuzzy',
  VECTOR: 'vector',
  AI: 'ai',
} as const;

export const PIPELINE_STAGES = {
  CAPTURE: 'capture',
  PARSE: 'parse',
  MATCH: 'match',
  FILL: 'fill',
} as const;

export const EVENT_TYPES = {
  QUESTION_DETECTED: 'question:detected',
  QUESTION_MATCHED: 'question:matched',
  QUESTION_FILLED: 'question:filled',
  QUESTION_FAILED: 'question:failed',
  PIPELINE_START: 'pipeline:start',
  PIPELINE_COMPLETE: 'pipeline:complete',
  PIPELINE_ERROR: 'pipeline:error',
} as const;
