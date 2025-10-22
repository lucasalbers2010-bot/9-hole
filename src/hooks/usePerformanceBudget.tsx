import { useEffect, useRef, useState, useCallback } from 'react';

interface PerformanceMetrics {
  fps: number;
  frameDrops: number;
  longTasks: number;
  avgFrameTime: number;
  memoryUsage?: number;
}

interface PerformanceHooks {
  metrics: PerformanceMetrics;
  isMonitoring: boolean;
  startMonitoring: () => void;
  stopMonitoring: () => void;
  resetMetrics: () => void;
}

/**
 * Performance monitoring hook for development/debugging
 * Tracks FPS, frame drops, long tasks, and memory usage
 * 
 * Usage:
 * const { metrics, startMonitoring, stopMonitoring } = usePerformanceBudget();
 * 
 * Toggle visibility with triple-tap on app logo (implemented in host component)
 */
export const usePerformanceBudget = (): PerformanceHooks => {
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    fps: 60,
    frameDrops: 0,
    longTasks: 0,
    avgFrameTime: 16.67,
    memoryUsage: undefined,
  });

  const [isMonitoring, setIsMonitoring] = useState(false);
  const frameTimesRef = useRef<number[]>([]);
  const lastFrameTimeRef = useRef<number>(performance.now());
  const rafIdRef = useRef<number | null>(null);
  const longTaskCountRef = useRef<number>(0);
  const frameDropCountRef = useRef<number>(0);

  const measureFrame = useCallback(() => {
    if (!isMonitoring) return;

    const now = performance.now();
    const delta = now - lastFrameTimeRef.current;
    lastFrameTimeRef.current = now;

    // Track frame time
    frameTimesRef.current.push(delta);
    if (frameTimesRef.current.length > 60) {
      frameTimesRef.current.shift();
    }

    // Detect long tasks (> 50ms)
    if (delta > 50) {
      longTaskCountRef.current++;
    }

    // Detect frame drops (missed 60 FPS target)
    if (delta > 20) {
      frameDropCountRef.current++;
    }

    // Calculate metrics every 60 frames
    if (frameTimesRef.current.length === 60) {
      const avgFrameTime = frameTimesRef.current.reduce((a, b) => a + b, 0) / 60;
      const fps = Math.round(1000 / avgFrameTime);

      // Get memory if available
      let memoryUsage;
      if ('memory' in performance) {
        const perfMemory = (performance as any).memory;
        memoryUsage = Math.round(perfMemory.usedJSHeapSize / 1048576); // Convert to MB
      }

      setMetrics({
        fps,
        frameDrops: frameDropCountRef.current,
        longTasks: longTaskCountRef.current,
        avgFrameTime: parseFloat(avgFrameTime.toFixed(2)),
        memoryUsage,
      });

      // Reset counters
      frameDropCountRef.current = 0;
      longTaskCountRef.current = 0;
    }

    rafIdRef.current = requestAnimationFrame(measureFrame);
  }, [isMonitoring]);

  const startMonitoring = useCallback(() => {
    setIsMonitoring(true);
    lastFrameTimeRef.current = performance.now();
    frameTimesRef.current = [];
    rafIdRef.current = requestAnimationFrame(measureFrame);
  }, [measureFrame]);

  const stopMonitoring = useCallback(() => {
    setIsMonitoring(false);
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  }, []);

  const resetMetrics = useCallback(() => {
    setMetrics({
      fps: 60,
      frameDrops: 0,
      longTasks: 0,
      avgFrameTime: 16.67,
      memoryUsage: undefined,
    });
    frameTimesRef.current = [];
    frameDropCountRef.current = 0;
    longTaskCountRef.current = 0;
  }, []);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isMonitoring) {
      rafIdRef.current = requestAnimationFrame(measureFrame);
    }
  }, [isMonitoring, measureFrame]);

  return {
    metrics,
    isMonitoring,
    startMonitoring,
    stopMonitoring,
    resetMetrics,
  };
};
