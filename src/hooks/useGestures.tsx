import { useEffect, useRef } from 'react';
import { GestureHandler } from '@/utils/GestureHandler';

type GestureType = 'swipe-left' | 'swipe-right' | 'swipe-up' | 'swipe-down' | 'long-press' | 'edge-swipe' | 'two-finger-tap';

interface GestureHandlers {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
  onLongPress?: () => void;
  onEdgeSwipe?: (data: any) => void;
  onTwoFingerTap?: () => void;
}

/**
 * Hook for advanced gesture detection
 */
export const useGestures = (handlers: GestureHandlers) => {
  const elementRef = useRef<HTMLElement | null>(null);
  const gestureHandlerRef = useRef<GestureHandler | null>(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    // Create gesture handler
    gestureHandlerRef.current = new GestureHandler(element);

    // Register handlers
    const unsubscribers: (() => void)[] = [];

    if (handlers.onSwipeLeft) {
      unsubscribers.push(
        gestureHandlerRef.current.on('swipe-left', handlers.onSwipeLeft)
      );
    }

    if (handlers.onSwipeRight) {
      unsubscribers.push(
        gestureHandlerRef.current.on('swipe-right', handlers.onSwipeRight)
      );
    }

    if (handlers.onSwipeUp) {
      unsubscribers.push(
        gestureHandlerRef.current.on('swipe-up', handlers.onSwipeUp)
      );
    }

    if (handlers.onSwipeDown) {
      unsubscribers.push(
        gestureHandlerRef.current.on('swipe-down', handlers.onSwipeDown)
      );
    }

    if (handlers.onLongPress) {
      unsubscribers.push(
        gestureHandlerRef.current.on('long-press', handlers.onLongPress)
      );
    }

    if (handlers.onEdgeSwipe) {
      unsubscribers.push(
        gestureHandlerRef.current.on('edge-swipe', (_, data) => handlers.onEdgeSwipe!(data))
      );
    }

    if (handlers.onTwoFingerTap) {
      unsubscribers.push(
        gestureHandlerRef.current.on('two-finger-tap', handlers.onTwoFingerTap)
      );
    }

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      gestureHandlerRef.current?.destroy();
    };
  }, [handlers]);

  return elementRef;
};
