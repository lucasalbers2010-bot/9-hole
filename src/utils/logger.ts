/**
 * Centralized logging service with structured logging
 * Provides different log levels and contextual information
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: Record<string, any>;
  userId?: string;
  sessionId?: string;
}

class Logger {
  private static instance: Logger;
  private logs: LogEntry[] = [];
  private maxLogs = 1000;
  private isDevelopment = import.meta.env.DEV;
  private sessionId: string;

  private constructor() {
    this.sessionId = this.generateSessionId();
  }

  static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  private generateSessionId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private createEntry(
    level: LogLevel,
    message: string,
    context?: Record<string, any>
  ): LogEntry {
    return {
      timestamp: new Date().toISOString(),
      level,
      message,
      context,
      sessionId: this.sessionId,
    };
  }

  private addLog(entry: LogEntry) {
    this.logs.push(entry);
    
    // Keep only last maxLogs entries
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs);
    }

    // Console output in development
    if (this.isDevelopment) {
      const style = this.getConsoleStyle(entry.level);
      console.log(
        `%c[${entry.level.toUpperCase()}] ${entry.message}`,
        style,
        entry.context || ''
      );
    }
  }

  private getConsoleStyle(level: LogLevel): string {
    const styles = {
      debug: 'color: #6B7280',
      info: 'color: #3B82F6',
      warn: 'color: #F59E0B',
      error: 'color: #EF4444; font-weight: bold',
    };
    return styles[level];
  }

  debug(message: string, context?: Record<string, any>) {
    this.addLog(this.createEntry('debug', message, context));
  }

  info(message: string, context?: Record<string, any>) {
    this.addLog(this.createEntry('info', message, context));
  }

  warn(message: string, context?: Record<string, any>) {
    this.addLog(this.createEntry('warn', message, context));
  }

  error(message: string, context?: Record<string, any>) {
    this.addLog(this.createEntry('error', message, context));
    
    // In production, could send to error tracking service
    if (!this.isDevelopment) {
      // TODO: Send to error tracking service (e.g., Sentry)
    }
  }

  getLogs(level?: LogLevel): LogEntry[] {
    if (level) {
      return this.logs.filter(log => log.level === level);
    }
    return [...this.logs];
  }

  clearLogs() {
    this.logs = [];
  }

  getSessionId(): string {
    return this.sessionId;
  }
}

export const logger = Logger.getInstance();
