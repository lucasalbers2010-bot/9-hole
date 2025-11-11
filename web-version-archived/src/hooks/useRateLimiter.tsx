import { useRef, useCallback } from 'react';

interface RateLimiterOptions {
  maxAttempts: number;
  windowMs: number;
  onLimitExceeded?: () => void;
}

/**
 * Client-side rate limiting hook to prevent abuse
 * Tracks attempts within a sliding time window
 */
export const useRateLimiter = ({
  maxAttempts,
  windowMs,
  onLimitExceeded,
}: RateLimiterOptions) => {
  const attemptsRef = useRef<number[]>([]);

  const checkLimit = useCallback((): boolean => {
    const now = Date.now();
    
    // Remove attempts outside the time window
    attemptsRef.current = attemptsRef.current.filter(
      (timestamp) => now - timestamp < windowMs
    );

    // Check if limit exceeded
    if (attemptsRef.current.length >= maxAttempts) {
      onLimitExceeded?.();
      return false;
    }

    // Record this attempt
    attemptsRef.current.push(now);
    return true;
  }, [maxAttempts, windowMs, onLimitExceeded]);

  const reset = useCallback(() => {
    attemptsRef.current = [];
  }, []);

  const getRemainingAttempts = useCallback((): number => {
    const now = Date.now();
    const recentAttempts = attemptsRef.current.filter(
      (timestamp) => now - timestamp < windowMs
    );
    return Math.max(0, maxAttempts - recentAttempts.length);
  }, [maxAttempts, windowMs]);

  return {
    checkLimit,
    reset,
    getRemainingAttempts,
  };
};
