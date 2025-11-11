import { useCallback } from 'react';

type HapticStyle = 'light' | 'medium' | 'heavy' | 'rigid' | 'soft';
type HapticNotification = 'success' | 'warning' | 'error';

/**
 * Hook for providing haptic feedback on supported devices
 * Falls back gracefully on devices without haptic support
 * 
 * Usage:
 * const haptics = useHaptics();
 * haptics.impact('light'); // For card flips, button taps
 * haptics.impact('heavy'); // For knocking, major actions
 * haptics.notification('success'); // For wins, achievements
 */
export const useHaptics = () => {
  const isSupported = useCallback(() => {
    return 'vibrate' in navigator || 'Haptics' in window || ('webkit' in window && 'Haptics' in (window as any).webkit);
  }, []);

  const impact = useCallback((style: HapticStyle = 'medium') => {
    if (!isSupported()) return;

    // Check for Capacitor Haptics (native mobile)
    if ('Haptics' in window) {
      const { Haptics } = window as any;
      switch (style) {
        case 'light':
          Haptics.impact({ style: 'LIGHT' });
          break;
        case 'medium':
          Haptics.impact({ style: 'MEDIUM' });
          break;
        case 'heavy':
          Haptics.impact({ style: 'HEAVY' });
          break;
        case 'rigid':
          Haptics.impact({ style: 'RIGID' });
          break;
        case 'soft':
          Haptics.impact({ style: 'SOFT' });
          break;
      }
      return;
    }

    // Fallback to Vibration API
    if ('vibrate' in navigator) {
      const patterns: Record<HapticStyle, number | number[]> = {
        light: 10,
        medium: 15,
        heavy: 25,
        rigid: [10, 5, 10],
        soft: [5, 10, 5],
      };
      navigator.vibrate(patterns[style]);
    }
  }, [isSupported]);

  const notification = useCallback((type: HapticNotification) => {
    if (!isSupported()) return;

    // Check for Capacitor Haptics
    if ('Haptics' in window) {
      const { Haptics } = window as any;
      switch (type) {
        case 'success':
          Haptics.notification({ type: 'SUCCESS' });
          break;
        case 'warning':
          Haptics.notification({ type: 'WARNING' });
          break;
        case 'error':
          Haptics.notification({ type: 'ERROR' });
          break;
      }
      return;
    }

    // Fallback patterns for Vibration API
    if ('vibrate' in navigator) {
      const patterns: Record<HapticNotification, number[]> = {
        success: [10, 50, 10, 50, 20],
        warning: [15, 100, 15],
        error: [50, 100, 50, 100, 50],
      };
      navigator.vibrate(patterns[type]);
    }
  }, [isSupported]);

  const selectionChanged = useCallback(() => {
    if (!isSupported()) return;

    if ('Haptics' in window) {
      const { Haptics } = window as any;
      Haptics.selectionChanged();
      return;
    }

    if ('vibrate' in navigator) {
      navigator.vibrate(5);
    }
  }, [isSupported]);

  // New: Celebration haptic for big wins
  const celebrate = useCallback(() => {
    if (!isSupported()) return;

    if ('vibrate' in navigator) {
      // Victory pattern: three ascending vibrations
      navigator.vibrate([50, 100, 75, 100, 100]);
    }
  }, [isSupported]);

  return {
    impact,
    notification,
    selectionChanged,
    celebrate,
    isSupported: isSupported(),
  };
};
