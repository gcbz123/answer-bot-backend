import { LogLevel, LogEntry, LogHandler, LoggerOptions } from './types.js';

export class Logger {
  private level: LogLevel;
  private prefix: string;
  private timestamp: boolean;
  private handlers: LogHandler[] = [];

  constructor(options: LoggerOptions = {}) {
    this.level = options.level ?? LogLevel.INFO;
    this.prefix = options.prefix ?? '';
    this.timestamp = options.timestamp ?? true;
  }

  addHandler(handler: LogHandler): void {
    this.handlers.push(handler);
  }

  setLevel(level: LogLevel): void {
    this.level = level;
  }

  debug(message: string, data?: unknown): void {
    this.log(LogLevel.DEBUG, message, data);
  }

  info(message: string, data?: unknown): void {
    this.log(LogLevel.INFO, message, data);
  }

  warn(message: string, data?: unknown): void {
    this.log(LogLevel.WARN, message, data);
  }

  error(message: string, data?: unknown): void {
    this.log(LogLevel.ERROR, message, data);
  }

  private log(level: LogLevel, message: string, data?: unknown): void {
    if (level < this.level) return;

    const entry: LogEntry = {
      level,
      message,
      timestamp: new Date(),
      data,
    };

    const prefix = this.prefix ? `[${this.prefix}] ` : '';
    const levelName = LogLevel[level];
    const timestamp = this.timestamp ? `[${entry.timestamp.toISOString()}] ` : '';
    
    const formatted = `${timestamp}${prefix}${levelName}: ${message}`;
    
    if (level === LogLevel.ERROR) {
      console.error(formatted, data ?? '');
    } else if (level === LogLevel.WARN) {
      console.warn(formatted, data ?? '');
    } else {
      console.log(formatted, data ?? '');
    }

    for (const handler of this.handlers) {
      try {
        handler(entry);
      } catch (err) {
        console.error('Log handler error:', err);
      }
    }
  }
}

export const createLogger = (options?: LoggerOptions): Logger => {
  return new Logger(options);
};
