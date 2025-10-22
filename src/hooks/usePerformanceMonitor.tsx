import { useEffect, useRef } from 'react';

interface PerformanceMetrics {
  fps: number;
  memoryUsage?: number;
  renderTime: number;
}

interface UsePerformanceMonitorOptions {
  onMetrics?: (metrics: PerformanceMetrics) => void;
  sampleInterval?: number;
  enabled?: boolean;
}

/**
 * Hook to monitor client-side performance metrics
 * Tracks FPS, memory usage, and render time
 */
export const usePerformanceMonitor = ({
  onMetrics,
  sampleInterval = 1000,
  enabled = true,
}: UsePerformanceMonitorOptions = {}) => {
  const frameCount = useRef(0);
  const lastTime = useRef(performance.now());
  const rafId = useRef<number>();

  useEffect(() => {
    if (!enabled) return;

    const measureFrame = () => {
      frameCount.current++;
      rafId.current = requestAnimationFrame(measureFrame);
    };

    const intervalId = setInterval(() => {
      const now = performance.now();
      const elapsed = now - lastTime.current;
      const fps = Math.round((frameCount.current * 1000) / elapsed);

      // Get memory usage if available (Chrome only)
      const memory = (performance as any).memory;
      const memoryUsage = memory
        ? Math.round((memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100)
        : undefined;

      // Get render time from Navigation Timing API
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      const renderTime = navigation ? navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart : 0;

      onMetrics?.({
        fps,
        memoryUsage,
        renderTime: Math.round(renderTime),
      });

      // Reset counters
      frameCount.current = 0;
      lastTime.current = now;
    }, sampleInterval);

    rafId.current = requestAnimationFrame(measureFrame);

    return () => {
      if (rafId.current) {
        cancelAnimationFrame(rafId.current);
      }
      clearInterval(intervalId);
    };
  }, [enabled, onMetrics, sampleInterval]);
};
