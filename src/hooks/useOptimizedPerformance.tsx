import { useEffect, useCallback, useRef } from 'react';
import { performanceOptimizer } from '@/utils/performanceOptimizer';

interface UseOptimizedPerformanceOptions {
  preloadAssets?: string[];
  enableLazyLoad?: boolean;
  trackMetrics?: boolean;
}

/**
 * Hook for optimizing component performance
 * Addresses QA performance issues with preloading and lazy loading
 */
export const useOptimizedPerformance = (options: UseOptimizedPerformanceOptions = {}) => {
  const {
    preloadAssets = [],
    enableLazyLoad = true,
    trackMetrics = false,
  } = options;

  const mountTimeRef = useRef<number>(Date.now());
  const isPreloadedRef = useRef<boolean>(false);

  // Preload critical assets
  useEffect(() => {
    if (preloadAssets.length > 0 && !isPreloadedRef.current) {
      isPreloadedRef.current = true;
      
      performanceOptimizer.requestIdleCallback(() => {
        performanceOptimizer.preloadCriticalAssets(preloadAssets)
          .then(() => {
            if (trackMetrics) {
              console.log('Assets preloaded:', preloadAssets.length);
            }
          })
          .catch((err) => {
            console.error('Failed to preload assets:', err);
          });
      });
    }
  }, [preloadAssets.length, trackMetrics]);

  // Track component mount time
  useEffect(() => {
    if (trackMetrics) {
      const mountTime = Date.now() - mountTimeRef.current;
      console.log('Component mount time:', mountTime, 'ms');
    }
  }, [trackMetrics]);

  // Lazy load images
  const lazyLoadRef = useCallback((node: HTMLImageElement | null) => {
    if (node && enableLazyLoad && node.dataset.src) {
      performanceOptimizer.lazyLoadImage(node);
    }
  }, [enableLazyLoad]);

  // Chunk heavy operations
  const chunkOperation = useCallback(<T,>(
    items: T[],
    operation: (item: T) => void,
    chunkSize: number = 10
  ) => {
    return performanceOptimizer.chunkOperation(items, operation, chunkSize);
  }, []);

  // Request idle callback wrapper
  const scheduleIdleTask = useCallback((callback: () => void, timeout?: number) => {
    return performanceOptimizer.requestIdleCallback(callback, { timeout });
  }, []);

  return {
    lazyLoadRef,
    chunkOperation,
    scheduleIdleTask,
    getPerformanceReport: () => performanceOptimizer.getPerformanceReport(),
  };
};
