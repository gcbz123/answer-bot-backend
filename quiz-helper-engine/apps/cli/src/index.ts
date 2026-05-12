#!/usr/bin/env node

import { createLogger, LogLevel } from '@quiz-helper/shared';
import { APP_NAME, APP_VERSION } from '@quiz-helper/shared';

const logger = createLogger({ level: LogLevel.INFO, prefix: 'CLI' });

async function main() {
  logger.info(`${APP_NAME} v${APP_VERSION}`);
  logger.info('Quiz Helper CLI is ready');
  logger.info('Run "quiz-helper --help" for usage information');
}

main().catch((err) => {
  logger.error('Fatal error:', err);
  process.exit(1);
});
