import { useEffect, useRef } from 'react';
import { accessibilityManager } from '@/utils/AccessibilityManager';

interface KeyboardHandlers {
  onEnter?: () => void;
  onEscape?: () => void;
  onArrowUp?: () => void;
  onArrowDown?: () => void;
  onArrowLeft?: () => void;
  onArrowRight?: () => void;
}

/**
 * Hook for accessibility features
 */
export const useAccessibility = () => {
  return {
    shouldReduceMotion: () => accessibilityManager.shouldReduceMotion(),
    prefersDark: () => accessibilityManager.prefersDark(),
    announce: (message: string, priority?: 'polite' | 'assertive') => 
      accessibilityManager.announce(message, priority),
    validateContrast: (fg: string, bg: string, largeText?: boolean) => 
      accessibilityManager.validateContrast(fg, bg, largeText),
  };
};

/**
 * Hook for focus trap (modals, dialogs)
 */
export const useFocusTrap = (active: boolean) => {
  const elementRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!active || !elementRef.current) return;

    const cleanup = accessibilityManager.createFocusTrap(elementRef.current);
    return cleanup;
  }, [active]);

  return elementRef;
};

/**
 * Hook for keyboard navigation
 */
export const useKeyboardNav = (handlers: KeyboardHandlers) => {
  const elementRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    const cleanup = accessibilityManager.enableKeyboardNav(element, handlers);
    return cleanup;
  }, [handlers]);

  return elementRef;
};
