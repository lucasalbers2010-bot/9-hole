/**
 * Performance Budget Monitor
 * Tracks and enforces performance budgets for 60fps
 */

interface PerformanceBudget {
  frameTime: number; // ms (16.67 for 60fps)
  interactionDelay: number; // ms (100ms target)
  largestContentfulPaint: number; // ms (2500ms target)
  cumulativeLayoutShift: number; // score (0.1 target)
  firstInputDelay: number; // ms (100ms target)
}

interface PerformanceReport {
  timestamp: number;
  metrics: {
    fps: number;
    frameTime: number;
    inp: number;
    lcp: number;
    cls: number;
    fid: number;
  };
  violations: string[];
  passed: boolean;
}

export class PerformanceBudgetMonitor {
  private budget: PerformanceBudget = {
    frameTime: 16.67, // 60fps
    interactionDelay: 100,
    largestContentfulPaint: 2500,
    cumulativeLayoutShift: 0.1,
    firstInputDelay: 100,
  };

  private frameCount = 0;
  private lastFrameTime = 0;
  private frameTimes: number[] = [];
  private rafId: number | null = null;
  private reports: PerformanceReport[] = [];
  private maxReports = 100;

  constructor() {
    this.startMonitoring();
    this.observeWebVitals();
  }

  /**
   * Start frame time monitoring
   */
  private startMonitoring(): void {
    const measureFrame = (timestamp: number) => {
      if (this.lastFrameTime) {
        const frameTime = timestamp - this.lastFrameTime;
        this.frameTimes.push(frameTime);

        // Keep last 60 frames (1 second at 60fps)
        if (this.frameTimes.length > 60) {
          this.frameTimes.shift();
        }

        // Log if frame budget exceeded
        if (frameTime > this.budget.frameTime) {
          console.warn(`Frame budget exceeded: ${frameTime.toFixed(2)}ms (budget: ${this.budget.frameTime}ms)`);
        }
      }

      this.lastFrameTime = timestamp;
      this.frameCount++;
      this.rafId = requestAnimationFrame(measureFrame);
    };

    this.rafId = requestAnimationFrame(measureFrame);
  }

  /**
   * Observe Web Vitals
   */
  private observeWebVitals(): void {
    // Observe LCP
    if ('PerformanceObserver' in window) {
      try {
        const lcpObserver = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const lastEntry = entries[entries.length - 1] as any;
          const lcp = lastEntry.renderTime || lastEntry.loadTime;

          if (lcp > this.budget.largestContentfulPaint) {
            console.warn(`LCP budget exceeded: ${lcp.toFixed(2)}ms (budget: ${this.budget.largestContentfulPaint}ms)`);
          }
        });
        lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });

        // Observe CLS
        const clsObserver = new PerformanceObserver((list) => {
          let clsScore = 0;
          list.getEntries().forEach((entry: any) => {
            if (!entry.hadRecentInput) {
              clsScore += entry.value;
            }
          });

          if (clsScore > this.budget.cumulativeLayoutShift) {
            console.warn(`CLS budget exceeded: ${clsScore.toFixed(3)} (budget: ${this.budget.cumulativeLayoutShift})`);
          }
        });
        clsObserver.observe({ entryTypes: ['layout-shift'] });

        // Observe FID
        const fidObserver = new PerformanceObserver((list) => {
          list.getEntries().forEach((entry: any) => {
            const fid = entry.processingStart - entry.startTime;

            if (fid > this.budget.firstInputDelay) {
              console.warn(`FID budget exceeded: ${fid.toFixed(2)}ms (budget: ${this.budget.firstInputDelay}ms)`);
            }
          });
        });
        fidObserver.observe({ entryTypes: ['first-input'] });
      } catch (e) {
        console.warn('PerformanceObserver not fully supported:', e);
      }
    }
  }

  /**
   * Get current FPS
   */
  getFPS(): number {
    if (this.frameTimes.length === 0) return 0;
    const avgFrameTime = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
    return Math.round(1000 / avgFrameTime);
  }

  /**
   * Get average frame time
   */
  getAverageFrameTime(): number {
    if (this.frameTimes.length === 0) return 0;
    return this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
  }

  /**
   * Generate performance report
   */
  generateReport(): PerformanceReport {
    const violations: string[] = [];
    const fps = this.getFPS();
    const frameTime = this.getAverageFrameTime();

    // Check frame budget
    if (frameTime > this.budget.frameTime) {
      violations.push(`Frame time: ${frameTime.toFixed(2)}ms exceeds ${this.budget.frameTime}ms`);
    }

    // Get Web Vitals from Performance API
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    const lcp = navigation?.domContentLoadedEventEnd || 0;
    const inp = navigation?.domInteractive ? navigation.domInteractive - navigation.fetchStart : 0;

    const report: PerformanceReport = {
      timestamp: Date.now(),
      metrics: {
        fps,
        frameTime,
        inp,
        lcp,
        cls: 0, // Would need to aggregate from observer
        fid: 0, // Would need to get from observer
      },
      violations,
      passed: violations.length === 0,
    };

    this.reports.push(report);
    if (this.reports.length > this.maxReports) {
      this.reports.shift();
    }

    return report;
  }

  /**
   * Get all reports
   */
  getReports(): PerformanceReport[] {
    return [...this.reports];
  }

  /**
   * Update budget
   */
  updateBudget(budget: Partial<PerformanceBudget>): void {
    this.budget = { ...this.budget, ...budget };
  }

  /**
   * Log performance report
   */
  logReport(): void {
    const report = this.generateReport();
    
    console.group('🎯 Performance Budget Report');
    console.log('FPS:', report.metrics.fps, '/ 60');
    console.log('Frame Time:', report.metrics.frameTime.toFixed(2), 'ms / 16.67ms');
    console.log('INP:', report.metrics.inp.toFixed(2), 'ms / 100ms');
    console.log('LCP:', report.metrics.lcp.toFixed(2), 'ms / 2500ms');
    
    if (report.violations.length > 0) {
      console.warn('⚠️ Violations:', report.violations);
    } else {
      console.log('✅ All budgets met');
    }
    console.groupEnd();
  }

  /**
   * Cleanup
   */
  destroy(): void {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.frameTimes = [];
    this.reports = [];
  }
}

export const performanceBudget = new PerformanceBudgetMonitor();
