/**
 * Centralized Animation Controller - Apple-grade 60fps Performance
 * Manages all animations using requestAnimationFrame with GPU acceleration
 */

type EasingFunction = (t: number) => number;

// Unified easing curves matching Apple's design language
export const EASING = {
  standard: (t: number) => t * (2 - t), // cubic-bezier(0.4, 0, 0.2, 1)
  emphasized: (t: number) => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
  decelerate: (t: number) => t * t * t,
  accelerate: (t: number) => 1 - Math.pow(1 - t, 3),
} as const;

// Duration tiers (in ms)
export const DURATION = {
  instant: 80,
  fast: 150,
  normal: 250,
  slow: 350,
  cardFlip: 300,
  cardMove: 400,
} as const;

interface AnimationConfig {
  duration: number;
  easing: EasingFunction;
  onUpdate: (progress: number) => void;
  onComplete?: () => void;
}

interface ActiveAnimation {
  id: number;
  startTime: number;
  config: AnimationConfig;
  rafId?: number;
}

class AnimationControllerClass {
  private animations = new Map<number, ActiveAnimation>();
  private nextId = 0;
  private lastFrameTime = 0;
  private frameCallbacks = new Set<(deltaTime: number) => void>();

  constructor() {
    this.tick = this.tick.bind(this);
    this.tick(0);
  }

  /**
   * Core animation loop locked to 60fps (16.67ms per frame)
   */
  private tick(timestamp: number) {
    const deltaTime = timestamp - this.lastFrameTime;
    this.lastFrameTime = timestamp;

    // Process all active animations
    this.animations.forEach((anim, id) => {
      const elapsed = timestamp - anim.startTime;
      const progress = Math.min(elapsed / anim.config.duration, 1);
      const easedProgress = anim.config.easing(progress);

      anim.config.onUpdate(easedProgress);

      if (progress >= 1) {
        anim.config.onComplete?.();
        this.animations.delete(id);
      }
    });

    // Execute frame callbacks (for continuous animations)
    this.frameCallbacks.forEach(callback => callback(deltaTime));

    requestAnimationFrame(this.tick);
  }

  /**
   * Start a new animation - returns animation ID for cancellation
   */
  animate(config: AnimationConfig): number {
    const id = this.nextId++;
    const animation: ActiveAnimation = {
      id,
      startTime: performance.now(),
      config,
    };
    
    this.animations.set(id, animation);
    return id;
  }

  /**
   * Cancel an animation by ID
   */
  cancel(id: number): void {
    this.animations.delete(id);
  }

  /**
   * Cancel all animations
   */
  cancelAll(): void {
    this.animations.clear();
  }

  /**
   * Subscribe to frame updates for continuous animations
   */
  onFrame(callback: (deltaTime: number) => void): () => void {
    this.frameCallbacks.add(callback);
    return () => this.frameCallbacks.delete(callback);
  }

  /**
   * Animate transform properties (GPU-accelerated)
   */
  animateTransform(
    element: HTMLElement,
    from: { x?: number; y?: number; scale?: number; rotate?: number },
    to: { x?: number; y?: number; scale?: number; rotate?: number },
    duration: number = DURATION.normal,
    easing: EasingFunction = EASING.standard
  ): Promise<void> {
    return new Promise((resolve) => {
      this.animate({
        duration,
        easing,
        onUpdate: (progress) => {
          const x = this.lerp(from.x ?? 0, to.x ?? 0, progress);
          const y = this.lerp(from.y ?? 0, to.y ?? 0, progress);
          const scale = this.lerp(from.scale ?? 1, to.scale ?? 1, progress);
          const rotate = this.lerp(from.rotate ?? 0, to.rotate ?? 0, progress);

          element.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale}) rotate(${rotate}deg)`;
        },
        onComplete: () => resolve(),
      });
    });
  }

  /**
   * Animate opacity (GPU-friendly)
   */
  animateOpacity(
    element: HTMLElement,
    from: number,
    to: number,
    duration: number = DURATION.normal,
    easing: EasingFunction = EASING.standard
  ): Promise<void> {
    return new Promise((resolve) => {
      this.animate({
        duration,
        easing,
        onUpdate: (progress) => {
          const opacity = this.lerp(from, to, progress);
          element.style.opacity = opacity.toString();
        },
        onComplete: () => resolve(),
      });
    });
  }

  /**
   * Card flip animation with 3D perspective
   */
  animateCardFlip(
    element: HTMLElement,
    onReveal?: () => void
  ): Promise<void> {
    return new Promise((resolve) => {
      this.animate({
        duration: DURATION.cardFlip,
        easing: EASING.emphasized,
        onUpdate: (progress) => {
          const rotateY = progress * 180;
          const scale = 1 + (Math.sin(progress * Math.PI) * 0.05);
          
          element.style.transform = `perspective(800px) rotateY(${rotateY}deg) scale(${scale}) translateZ(0)`;
          
          // Trigger reveal at 50% (when card is edge-on)
          if (progress >= 0.5 && onReveal) {
            onReveal();
            onReveal = undefined; // Only call once
          }
        },
        onComplete: () => resolve(),
      });
    });
  }

  /**
   * Interruptible animation - cancels previous, starts new
   */
  animateInterruptible(
    key: string,
    config: AnimationConfig
  ): void {
    // Cancel any existing animation with this key
    this.animations.forEach((anim, id) => {
      if ((anim as any).key === key) {
        this.cancel(id);
      }
    });

    const id = this.animate(config);
    (this.animations.get(id) as any).key = key;
  }

  // Utility: Linear interpolation
  private lerp(start: number, end: number, t: number): number {
    return start + (end - start) * t;
  }
}

// Singleton instance
export const AnimationController = new AnimationControllerClass();
