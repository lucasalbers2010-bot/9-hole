import { useEffect, useRef, useCallback } from 'react';

interface AnimationFrameCallback {
  (deltaTime: number, timestamp: number): void;
}

/**
 * Hook for requestAnimationFrame-based animations
 * Provides delta time for frame-independent animations
 */
export const useAnimationFrame = (
  callback: AnimationFrameCallback,
  enabled: boolean = true
) => {
  const requestRef = useRef<number>();
  const previousTimeRef = useRef<number>();
  const callbackRef = useRef<AnimationFrameCallback>(callback);

  // Update callback ref when it changes
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  const animate = useCallback((time: number) => {
    if (previousTimeRef.current !== undefined) {
      const deltaTime = time - previousTimeRef.current;
      callbackRef.current(deltaTime, time);
    }
    previousTimeRef.current = time;
    requestRef.current = requestAnimationFrame(animate);
  }, []);

  useEffect(() => {
    if (enabled) {
      requestRef.current = requestAnimationFrame(animate);
      return () => {
        if (requestRef.current) {
          cancelAnimationFrame(requestRef.current);
        }
      };
    }
  }, [enabled, animate]);

  return {
    stop: () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    },
    start: () => {
      if (!requestRef.current) {
        requestRef.current = requestAnimationFrame(animate);
      }
    },
  };
};

/**
 * Throttle function calls to animation frame rate
 */
export const useThrottledAnimationFrame = (
  callback: () => void,
  enabled: boolean = true
) => {
  const rafRef = useRef<number>();
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  const throttled = useCallback(() => {
    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(() => {
        callbackRef.current();
        rafRef.current = undefined;
      });
    }
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  return enabled ? throttled : callbackRef.current;
};
