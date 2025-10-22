import { useEffect, useRef, useState } from 'react';

/**
 * Hook for performance-optimized animations
 * Reduces motion on low-end devices and respects user preferences
 */
export const useOptimizedAnimations = () => {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [performanceMode, setPerformanceMode] = useState<'high' | 'medium' | 'low'>('high');
  const frameCount = useRef(0);
  const lastCheck = useRef(Date.now());

  useEffect(() => {
    // Check for reduced motion preference
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);

    // Performance monitoring
    let frameId: number;
    const checkPerformance = () => {
      frameCount.current++;
      const now = Date.now();
      const elapsed = now - lastCheck.current;

      // Check every second
      if (elapsed >= 1000) {
        const fps = (frameCount.current * 1000) / elapsed;
        
        if (fps < 30) {
          setPerformanceMode('low');
        } else if (fps < 50) {
          setPerformanceMode('medium');
        } else {
          setPerformanceMode('high');
        }

        frameCount.current = 0;
        lastCheck.current = now;
      }

      frameId = requestAnimationFrame(checkPerformance);
    };

    frameId = requestAnimationFrame(checkPerformance);

    return () => {
      mediaQuery.removeEventListener('change', handleChange);
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, []);

  const getAnimationDuration = (baseMs: number): number => {
    if (prefersReducedMotion) return 0;
    if (performanceMode === 'low') return baseMs * 1.5;
    if (performanceMode === 'medium') return baseMs * 1.2;
    return baseMs;
  };

  const shouldAnimate = (): boolean => {
    return !prefersReducedMotion && performanceMode !== 'low';
  };

  return {
    prefersReducedMotion,
    performanceMode,
    getAnimationDuration,
    shouldAnimate,
  };
};
