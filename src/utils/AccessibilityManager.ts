/**
 * Accessibility Manager - WCAG 2.1 Level AA Compliance
 * Handles reduced motion, focus management, ARIA, and keyboard navigation
 */

export class AccessibilityManager {
  private prefersReducedMotion = false;
  private prefersDarkMode = false;
  private focusTrapStack: HTMLElement[] = [];

  constructor() {
    this.detectPreferences();
    this.setupListeners();
  }

  /**
   * Detect user preferences
   */
  private detectPreferences(): void {
    // Reduced motion
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.prefersReducedMotion = motionQuery.matches;

    // Dark mode
    const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
    this.prefersDarkMode = darkQuery.matches;
  }

  /**
   * Setup media query listeners
   */
  private setupListeners(): void {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    motionQuery.addEventListener('change', (e) => {
      this.prefersReducedMotion = e.matches;
      this.updateAnimations();
    });

    const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
    darkQuery.addEventListener('change', (e) => {
      this.prefersDarkMode = e.matches;
    });
  }

  /**
   * Update animations based on preference
   */
  private updateAnimations(): void {
    if (this.prefersReducedMotion) {
      document.documentElement.style.setProperty('--animation-duration', '0.01ms');
      document.documentElement.classList.add('reduce-motion');
    } else {
      document.documentElement.style.removeProperty('--animation-duration');
      document.documentElement.classList.remove('reduce-motion');
    }
  }

  /**
   * Check if reduced motion is preferred
   */
  shouldReduceMotion(): boolean {
    return this.prefersReducedMotion;
  }

  /**
   * Check if dark mode is preferred
   */
  prefersDark(): boolean {
    return this.prefersDarkMode;
  }

  /**
   * Focus trap for modals/dialogs
   */
  createFocusTrap(element: HTMLElement): () => void {
    const focusableElements = element.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    const handleTab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;

      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement?.focus();
        }
      } else {
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement?.focus();
        }
      }
    };

    element.addEventListener('keydown', handleTab);
    this.focusTrapStack.push(element);

    // Focus first element
    firstElement?.focus();

    // Return cleanup function
    return () => {
      element.removeEventListener('keydown', handleTab);
      const index = this.focusTrapStack.indexOf(element);
      if (index > -1) {
        this.focusTrapStack.splice(index, 1);
      }
    };
  }

  /**
   * Announce to screen readers
   */
  announce(message: string, priority: 'polite' | 'assertive' = 'polite'): void {
    const announcer = document.createElement('div');
    announcer.setAttribute('role', 'status');
    announcer.setAttribute('aria-live', priority);
    announcer.setAttribute('aria-atomic', 'true');
    announcer.className = 'sr-only';
    announcer.textContent = message;

    document.body.appendChild(announcer);

    setTimeout(() => {
      document.body.removeChild(announcer);
    }, 1000);
  }

  /**
   * Validate color contrast (WCAG AA: 4.5:1 for normal text, 3:1 for large text)
   */
  validateContrast(foreground: string, background: string, isLargeText = false): boolean {
    const ratio = this.getContrastRatio(foreground, background);
    const threshold = isLargeText ? 3 : 4.5;
    
    if (ratio < threshold) {
      console.warn(`Contrast ratio ${ratio.toFixed(2)}:1 fails WCAG AA (requires ${threshold}:1)`);
      return false;
    }
    
    return true;
  }

  /**
   * Calculate contrast ratio between two colors
   */
  private getContrastRatio(color1: string, color2: string): number {
    const l1 = this.getRelativeLuminance(color1);
    const l2 = this.getRelativeLuminance(color2);
    
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    
    return (lighter + 0.05) / (darker + 0.05);
  }

  /**
   * Get relative luminance
   */
  private getRelativeLuminance(color: string): number {
    // Simple implementation - extend for full RGB parsing
    const rgb = this.parseColor(color);
    const [r, g, b] = rgb.map((val) => {
      val = val / 255;
      return val <= 0.03928 ? val / 12.92 : Math.pow((val + 0.055) / 1.055, 2.4);
    });
    
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  /**
   * Parse color string to RGB
   */
  private parseColor(color: string): [number, number, number] {
    // Simplified - extend for full color parsing
    const div = document.createElement('div');
    div.style.color = color;
    document.body.appendChild(div);
    const computed = getComputedStyle(div).color;
    document.body.removeChild(div);
    
    const match = computed.match(/\d+/g);
    if (match) {
      return [parseInt(match[0]), parseInt(match[1]), parseInt(match[2])];
    }
    return [0, 0, 0];
  }

  /**
   * Add keyboard navigation to element
   */
  enableKeyboardNav(element: HTMLElement, handlers: {
    onEnter?: () => void;
    onEscape?: () => void;
    onArrowUp?: () => void;
    onArrowDown?: () => void;
    onArrowLeft?: () => void;
    onArrowRight?: () => void;
  }): () => void {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'Enter':
          e.preventDefault();
          handlers.onEnter?.();
          break;
        case 'Escape':
          e.preventDefault();
          handlers.onEscape?.();
          break;
        case 'ArrowUp':
          e.preventDefault();
          handlers.onArrowUp?.();
          break;
        case 'ArrowDown':
          e.preventDefault();
          handlers.onArrowDown?.();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          handlers.onArrowLeft?.();
          break;
        case 'ArrowRight':
          e.preventDefault();
          handlers.onArrowRight?.();
          break;
      }
    };

    element.addEventListener('keydown', handleKeyDown);

    return () => {
      element.removeEventListener('keydown', handleKeyDown);
    };
  }
}

export const accessibilityManager = new AccessibilityManager();
