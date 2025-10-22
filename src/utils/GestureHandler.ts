/**
 * Advanced Gesture Handler - Apple-grade touch interactions
 * Supports swipe, long-press, edge-swipe, and multi-touch gestures
 */

type GestureType = 'swipe-left' | 'swipe-right' | 'swipe-up' | 'swipe-down' | 'long-press' | 'edge-swipe' | 'two-finger-tap';

interface GestureConfig {
  swipeThreshold?: number; // px
  longPressDelay?: number; // ms
  edgeZoneWidth?: number; // px
  velocityThreshold?: number; // px/ms
}

interface GestureCallback {
  (event: TouchEvent | PointerEvent, data?: any): void;
}

interface TouchPoint {
  x: number;
  y: number;
  time: number;
}

export class GestureHandler {
  private element: HTMLElement;
  private config: Required<GestureConfig>;
  private callbacks = new Map<GestureType, Set<GestureCallback>>();
  private touchStart: TouchPoint | null = null;
  private longPressTimer: number | null = null;
  private isGestureActive = false;

  constructor(element: HTMLElement, config?: GestureConfig) {
    this.element = element;
    this.config = {
      swipeThreshold: 50,
      longPressDelay: 500,
      edgeZoneWidth: 20,
      velocityThreshold: 0.3,
      ...config,
    };

    this.attachListeners();
  }

  /**
   * Register gesture callback
   */
  on(gesture: GestureType, callback: GestureCallback): () => void {
    if (!this.callbacks.has(gesture)) {
      this.callbacks.set(gesture, new Set());
    }
    this.callbacks.get(gesture)!.add(callback);

    // Return unsubscribe function
    return () => {
      this.callbacks.get(gesture)?.delete(callback);
    };
  }

  /**
   * Attach event listeners
   */
  private attachListeners(): void {
    // Use passive listeners for better scroll performance
    this.element.addEventListener('touchstart', this.handleTouchStart, { passive: false });
    this.element.addEventListener('touchmove', this.handleTouchMove, { passive: true });
    this.element.addEventListener('touchend', this.handleTouchEnd, { passive: true });
    this.element.addEventListener('touchcancel', this.handleTouchCancel, { passive: true });
  }

  /**
   * Handle touch start
   */
  private handleTouchStart = (event: TouchEvent): void => {
    const touch = event.touches[0];
    
    // Two-finger tap detection
    if (event.touches.length === 2) {
      this.emit('two-finger-tap', event);
      return;
    }

    this.touchStart = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
    };

    // Check for edge swipe
    const isEdge = touch.clientX <= this.config.edgeZoneWidth;
    if (isEdge) {
      this.isGestureActive = true;
    }

    // Start long-press timer
    this.longPressTimer = window.setTimeout(() => {
      if (this.touchStart) {
        this.emit('long-press', event);
      }
    }, this.config.longPressDelay);
  };

  /**
   * Handle touch move
   */
  private handleTouchMove = (event: TouchEvent): void => {
    // Cancel long-press if finger moves
    if (this.longPressTimer) {
      clearTimeout(this.longPressTimer);
      this.longPressTimer = null;
    }

    if (!this.touchStart) return;

    const touch = event.touches[0];
    const deltaX = touch.clientX - this.touchStart.x;
    const deltaY = touch.clientY - this.touchStart.y;

    // Check if movement exceeds threshold
    if (Math.abs(deltaX) > 10 || Math.abs(deltaY) > 10) {
      this.isGestureActive = true;
    }
  };

  /**
   * Handle touch end
   */
  private handleTouchEnd = (event: TouchEvent): void => {
    // Clear long-press timer
    if (this.longPressTimer) {
      clearTimeout(this.longPressTimer);
      this.longPressTimer = null;
    }

    if (!this.touchStart) return;

    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - this.touchStart.x;
    const deltaY = touch.clientY - this.touchStart.y;
    const deltaTime = Date.now() - this.touchStart.time;
    const velocity = Math.sqrt(deltaX * deltaX + deltaY * deltaY) / deltaTime;

    // Determine swipe direction
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      // Horizontal swipe
      if (Math.abs(deltaX) > this.config.swipeThreshold) {
        if (deltaX > 0) {
          // Check if edge swipe
          if (this.touchStart.x <= this.config.edgeZoneWidth) {
            this.emit('edge-swipe', event, { direction: 'right' });
          } else {
            this.emit('swipe-right', event);
          }
        } else {
          this.emit('swipe-left', event);
        }
      }
    } else {
      // Vertical swipe
      if (Math.abs(deltaY) > this.config.swipeThreshold) {
        if (deltaY > 0) {
          this.emit('swipe-down', event);
        } else {
          this.emit('swipe-up', event);
        }
      }
    }

    this.reset();
  };

  /**
   * Handle touch cancel
   */
  private handleTouchCancel = (): void => {
    this.reset();
  };

  /**
   * Emit gesture event
   */
  private emit(gesture: GestureType, event: TouchEvent, data?: any): void {
    const callbacks = this.callbacks.get(gesture);
    if (callbacks) {
      callbacks.forEach((callback) => callback(event, data));
    }
  }

  /**
   * Reset gesture state
   */
  private reset(): void {
    this.touchStart = null;
    this.isGestureActive = false;
    if (this.longPressTimer) {
      clearTimeout(this.longPressTimer);
      this.longPressTimer = null;
    }
  }

  /**
   * Cleanup
   */
  destroy(): void {
    this.element.removeEventListener('touchstart', this.handleTouchStart);
    this.element.removeEventListener('touchmove', this.handleTouchMove);
    this.element.removeEventListener('touchend', this.handleTouchEnd);
    this.element.removeEventListener('touchcancel', this.handleTouchCancel);
    this.reset();
    this.callbacks.clear();
  }
}
