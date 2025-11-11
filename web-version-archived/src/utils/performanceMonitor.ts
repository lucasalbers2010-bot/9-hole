/**
 * Performance monitoring utilities for tracking app performance
 */

export interface PerformanceMetric {
  name: string;
  duration: number;
  timestamp: number;
}

class PerformanceMonitor {
  private metrics: PerformanceMetric[] = [];
  private marks: Map<string, number> = new Map();

  /**
   * Start a performance measurement
   */
  startMeasure(name: string): void {
    this.marks.set(name, performance.now());
    performance.mark(`${name}-start`);
  }

  /**
   * End a performance measurement and record it
   */
  endMeasure(name: string): number | null {
    const startTime = this.marks.get(name);
    if (!startTime) {
      console.warn(`No start mark found for: ${name}`);
      return null;
    }

    const endTime = performance.now();
    const duration = endTime - startTime;
    
    performance.mark(`${name}-end`);
    performance.measure(name, `${name}-start`, `${name}-end`);
    
    this.metrics.push({
      name,
      duration,
      timestamp: endTime,
    });
    
    this.marks.delete(name);
    return duration;
  }

  /**
   * Get all recorded metrics
   */
  getMetrics(): PerformanceMetric[] {
    return [...this.metrics];
  }

  /**
   * Clear all metrics
   */
  clearMetrics(): void {
    this.metrics = [];
    this.marks.clear();
    performance.clearMarks();
    performance.clearMeasures();
  }

  /**
   * Get memory usage if available
   */
  getMemoryUsage(): { usedJSHeapSize: number; totalJSHeapSize: number } | null {
    if ('memory' in performance) {
      const memory = (performance as any).memory;
      return {
        usedJSHeapSize: memory.usedJSHeapSize,
        totalJSHeapSize: memory.totalJSHeapSize,
      };
    }
    return null;
  }

  /**
   * Log performance report to console
   */
  logReport(): void {
    const metrics = this.getMetrics();
    const memory = this.getMemoryUsage();
    
    console.group('📊 Performance Report');
    console.table(metrics.map(m => ({
      Operation: m.name,
      Duration: `${m.duration.toFixed(2)}ms`,
      Timestamp: new Date(m.timestamp).toLocaleTimeString(),
    })));
    
    if (memory) {
      console.log('Memory Usage:', {
        used: `${(memory.usedJSHeapSize / 1024 / 1024).toFixed(2)} MB`,
        total: `${(memory.totalJSHeapSize / 1024 / 1024).toFixed(2)} MB`,
      });
    }
    console.groupEnd();
  }
}

export const performanceMonitor = new PerformanceMonitor();
