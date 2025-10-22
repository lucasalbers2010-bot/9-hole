import { useEffect, useRef, useState } from 'react';
import { useHaptics } from './useHaptics';

interface PullToRefreshOptions {
  onRefresh: () => Promise<void>;
  threshold?: number;
  maxPullDistance?: number;
  enabled?: boolean;
}

/**
 * Pull-to-refresh hook for mobile devices
 * Implements native-like pull-to-refresh gesture
 */
export const usePullToRefresh = ({
  onRefresh,
  threshold = 80,
  maxPullDistance = 150,
  enabled = true,
}: PullToRefreshOptions) => {
  const [isPulling, setIsPulling] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const startYRef = useRef<number>(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const haptics = useHaptics();

  useEffect(() => {
    if (!enabled || !containerRef.current) return;

    const container = containerRef.current;
    let startY = 0;

    const handleTouchStart = (e: TouchEvent) => {
      // Only trigger at top of scroll
      if (container.scrollTop === 0) {
        startY = e.touches[0].clientY;
        startYRef.current = startY;
        setIsPulling(true);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isPulling || isRefreshing) return;

      const currentY = e.touches[0].clientY;
      const diff = currentY - startYRef.current;

      if (diff > 0 && container.scrollTop === 0) {
        e.preventDefault();
        
        // Apply resistance
        const distance = Math.min(diff * 0.5, maxPullDistance);
        setPullDistance(distance);

        // Haptic feedback at threshold
        if (distance >= threshold && pullDistance < threshold) {
          haptics.impact('medium');
        }
      }
    };

    const handleTouchEnd = async () => {
      if (!isPulling) return;

      setIsPulling(false);

      if (pullDistance >= threshold && !isRefreshing) {
        setIsRefreshing(true);
        haptics.impact('heavy');
        
        try {
          await onRefresh();
        } finally {
          setIsRefreshing(false);
          setPullDistance(0);
        }
      } else {
        setPullDistance(0);
      }
    };

    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEnd);

    return () => {
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
    };
  }, [enabled, isPulling, isRefreshing, pullDistance, threshold, maxPullDistance, onRefresh, haptics]);

  const pullProgress = Math.min(pullDistance / threshold, 1);
  const shouldRefresh = pullDistance >= threshold;

  return {
    containerRef,
    isPulling,
    pullDistance,
    pullProgress,
    shouldRefresh,
    isRefreshing,
  };
};
