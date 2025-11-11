/**
 * Web Vitals Performance Monitoring
 * 
 * Tracks Core Web Vitals metrics:
 * - LCP (Largest Contentful Paint): Loading performance
 * - FID (First Input Delay): Interactivity
 * - CLS (Cumulative Layout Shift): Visual stability
 * - FCP (First Contentful Paint): Initial rendering
 * - TTFB (Time to First Byte): Server response time
 */

export interface WebVitalsMetric {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  delta: number;
  id: string;
  navigationType: string;
}

type ReportHandler = (metric: WebVitalsMetric) => void;

const vitalsUrl = 'https://vitals.vercel-analytics.com/v1/vitals';

function getConnectionSpeed(): string {
  const connection = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
  return connection?.effectiveType || 'unknown';
}

export function sendToAnalytics(metric: WebVitalsMetric, options?: { debug?: boolean }) {
  const body = {
    dsn: import.meta.env.VITE_VERCEL_ANALYTICS_ID || 'development',
    id: metric.id,
    page: window.location.pathname,
    href: window.location.href,
    event_name: metric.name,
    value: metric.value.toString(),
    speed: getConnectionSpeed(),
  };

  if (options?.debug) {
    console.log('[Web Vitals]', metric.name, {
      value: `${metric.value.toFixed(2)}ms`,
      rating: metric.rating,
      ...body,
    });
  }

  // Send to analytics endpoint (optional - only if you have analytics setup)
  if (navigator.sendBeacon) {
    navigator.sendBeacon(vitalsUrl, JSON.stringify(body));
  } else {
    fetch(vitalsUrl, {
      body: JSON.stringify(body),
      method: 'POST',
      keepalive: true,
    }).catch((err) => {
      if (options?.debug) {
        console.error('[Web Vitals] Failed to send:', err);
      }
    });
  }
}

export function getCLS(onReport: ReportHandler, reportAllChanges = false) {
  const metric: WebVitalsMetric = {
    name: 'CLS',
    value: 0,
    delta: 0,
    id: generateUniqueID(),
    rating: 'good',
    navigationType: getNavigationType(),
  };

  let sessionValue = 0;
  let sessionEntries: PerformanceEntry[] = [];

  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries() as any[]) {
      if (!entry.hadRecentInput) {
        const firstSessionEntry = sessionEntries[0];
        const lastSessionEntry = sessionEntries[sessionEntries.length - 1];

        if (
          sessionValue &&
          entry.startTime - lastSessionEntry.startTime < 1000 &&
          entry.startTime - firstSessionEntry.startTime < 5000
        ) {
          sessionValue += entry.value;
          sessionEntries.push(entry);
        } else {
          sessionValue = entry.value;
          sessionEntries = [entry];
        }

        if (sessionValue > metric.value) {
          metric.value = sessionValue;
          metric.delta = sessionValue;
          metric.rating = getRating('CLS', sessionValue);
          onReport(metric);
        }
      }
    }
  });

  observer.observe({ type: 'layout-shift', buffered: true });
}

export function getFID(onReport: ReportHandler) {
  const metric: WebVitalsMetric = {
    name: 'FID',
    value: 0,
    delta: 0,
    id: generateUniqueID(),
    rating: 'good',
    navigationType: getNavigationType(),
  };

  const observer = new PerformanceObserver((list) => {
    const firstInput = list.getEntries()[0] as any;
    metric.value = firstInput.processingStart - firstInput.startTime;
    metric.delta = metric.value;
    metric.rating = getRating('FID', metric.value);
    onReport(metric);
    observer.disconnect();
  });

  observer.observe({ type: 'first-input', buffered: true });
}

export function getLCP(onReport: ReportHandler, reportAllChanges = false) {
  const metric: WebVitalsMetric = {
    name: 'LCP',
    value: 0,
    delta: 0,
    id: generateUniqueID(),
    rating: 'good',
    navigationType: getNavigationType(),
  };

  const observer = new PerformanceObserver((list) => {
    const entries = list.getEntries();
    const lastEntry = entries[entries.length - 1] as any;

    metric.value = lastEntry.renderTime || lastEntry.loadTime;
    metric.delta = metric.value;
    metric.rating = getRating('LCP', metric.value);
    onReport(metric);
  });

  observer.observe({ type: 'largest-contentful-paint', buffered: true });

  // Stop observing after input
  ['keydown', 'click'].forEach((type) => {
    addEventListener(type, () => observer.disconnect(), { once: true, capture: true });
  });
}

export function getFCP(onReport: ReportHandler) {
  const metric: WebVitalsMetric = {
    name: 'FCP',
    value: 0,
    delta: 0,
    id: generateUniqueID(),
    rating: 'good',
    navigationType: getNavigationType(),
  };

  const observer = new PerformanceObserver((list) => {
    const entries = list.getEntries();
    const fcpEntry = entries.find((entry) => entry.name === 'first-contentful-paint') as any;

    if (fcpEntry) {
      metric.value = fcpEntry.startTime;
      metric.delta = metric.value;
      metric.rating = getRating('FCP', metric.value);
      onReport(metric);
      observer.disconnect();
    }
  });

  observer.observe({ type: 'paint', buffered: true });
}

export function getTTFB(onReport: ReportHandler) {
  const metric: WebVitalsMetric = {
    name: 'TTFB',
    value: 0,
    delta: 0,
    id: generateUniqueID(),
    rating: 'good',
    navigationType: getNavigationType(),
  };

  const navigationEntry = performance.getEntriesByType('navigation')[0] as any;

  if (navigationEntry) {
    metric.value = navigationEntry.responseStart;
    metric.delta = metric.value;
    metric.rating = getRating('TTFB', metric.value);
    onReport(metric);
  }
}

// Helper functions
function generateUniqueID(): string {
  return `v3-${Date.now()}-${Math.floor(Math.random() * (9e12 - 1)) + 1e12}`;
}

function getNavigationType(): string {
  if (typeof performance === 'undefined') return 'unknown';
  const navEntry = performance.getEntriesByType('navigation')[0] as any;
  return navEntry?.type || 'unknown';
}

function getRating(metric: string, value: number): 'good' | 'needs-improvement' | 'poor' {
  const thresholds: Record<string, [number, number]> = {
    LCP: [2500, 4000],
    FID: [100, 300],
    CLS: [0.1, 0.25],
    FCP: [1800, 3000],
    TTFB: [800, 1800],
  };

  const [good, poor] = thresholds[metric] || [0, 0];

  if (value <= good) return 'good';
  if (value <= poor) return 'needs-improvement';
  return 'poor';
}

// Convenience function to report all metrics
export function reportWebVitals(onPerfEntry?: ReportHandler) {
  if (!onPerfEntry || typeof onPerfEntry !== 'function') {
    return;
  }

  if ('PerformanceObserver' in window) {
    getCLS(onPerfEntry);
    getFID(onPerfEntry);
    getLCP(onPerfEntry);
    getFCP(onPerfEntry);
    getTTFB(onPerfEntry);
  }
}
