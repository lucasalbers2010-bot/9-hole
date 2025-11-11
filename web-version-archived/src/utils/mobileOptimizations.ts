/**
 * Mobile optimization utilities for Nine Hole game
 */

/**
 * Pre-calculate card transform matrices for GPU acceleration
 */
export const preCalculateCardTransforms = (cardCount: number) => {
  const transforms = new Map<string, string>();
  
  // Pre-calculate common transforms
  transforms.set('flip-0', 'rotateY(0deg)');
  transforms.set('flip-90', 'rotateY(90deg) scale(1.05)');
  transforms.set('flip-180', 'rotateY(180deg)');
  
  // Draw positions
  for (let i = 0; i < cardCount; i++) {
    const x = (i % 4) * 25;
    const y = Math.floor(i / 4) * 35;
    transforms.set(`position-${i}`, `translate(${x}%, ${y}%)`);
  }
  
  return transforms;
};

/**
 * Batch DOM updates to minimize reflows
 */
export class DOMBatcher {
  private queue: Array<() => void> = [];
  private rafId: number | null = null;
  private maxBatchSize = 3;

  add(operation: () => void) {
    this.queue.push(operation);
    
    if (this.queue.length >= this.maxBatchSize) {
      this.flush();
    } else if (!this.rafId) {
      this.rafId = requestAnimationFrame(() => this.flush());
    }
  }

  flush() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    
    // Execute all queued operations in a single frame
    const operations = this.queue.splice(0);
    operations.forEach(op => op());
  }

  clear() {
    this.queue = [];
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}

/**
 * Debounce heavy logic with variable delay
 */
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout | null = null;
  
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

/**
 * Throttle function calls to max once per frame
 */
export const throttleToFrame = <T extends (...args: any[]) => any>(
  func: T
): ((...args: Parameters<T>) => void) => {
  let rafId: number | null = null;
  let lastArgs: Parameters<T> | null = null;
  
  return (...args: Parameters<T>) => {
    lastArgs = args;
    
    if (!rafId) {
      rafId = requestAnimationFrame(() => {
        if (lastArgs) func(...lastArgs);
        rafId = null;
        lastArgs = null;
      });
    }
  };
};

/**
 * Detect device performance tier
 */
export const getDevicePerformanceTier = (): 'high' | 'medium' | 'low' => {
  // Check hardware concurrency
  const cores = navigator.hardwareConcurrency || 2;
  
  // Check memory (if available)
  const memory = (performance as any).memory?.jsHeapSizeLimit || 0;
  const memoryGB = memory / (1024 * 1024 * 1024);
  
  // High-end: 6+ cores, 4GB+ RAM
  if (cores >= 6 && memoryGB >= 4) return 'high';
  
  // Low-end: 2-3 cores, <2GB RAM
  if (cores <= 3 && memoryGB < 2) return 'low';
  
  return 'medium';
};

/**
 * Adaptive frame rate targeting
 */
export class FrameRateController {
  private targetFPS: number = 60;
  private frameTime: number = 1000 / 60;
  private lastFrameTime: number = 0;
  
  constructor(performanceTier: 'high' | 'medium' | 'low') {
    switch (performanceTier) {
      case 'high':
        this.targetFPS = 60;
        break;
      case 'medium':
        this.targetFPS = 45;
        break;
      case 'low':
        this.targetFPS = 30;
        break;
    }
    this.frameTime = 1000 / this.targetFPS;
  }
  
  shouldUpdate(currentTime: number): boolean {
    const elapsed = currentTime - this.lastFrameTime;
    
    if (elapsed >= this.frameTime) {
      this.lastFrameTime = currentTime;
      return true;
    }
    
    return false;
  }
  
  getDeltaTime(currentTime: number): number {
    return Math.min((currentTime - this.lastFrameTime) / this.frameTime, 2);
  }
}

/**
 * Optimize image loading for retina displays
 */
export const getOptimizedImageSrc = (
  src: string,
  pixelRatio: number = window.devicePixelRatio || 1
): string => {
  // For retina displays, consider loading higher resolution
  if (pixelRatio > 1.5 && !src.includes('@2x')) {
    // If 2x version exists, use it
    const ext = src.split('.').pop();
    const baseName = src.replace(`.${ext}`, '');
    return `${baseName}@2x.${ext}`;
  }
  
  return src;
};

/**
 * Preload critical game assets
 */
export const preloadGameAssets = async (
  assetUrls: string[],
  onProgress?: (loaded: number, total: number) => void
): Promise<void> => {
  let loaded = 0;
  const total = assetUrls.length;
  
  const loadPromises = assetUrls.map(url => {
    return new Promise<void>((resolve, reject) => {
      const img = new Image();
      
      img.onload = () => {
        loaded++;
        onProgress?.(loaded, total);
        resolve();
      };
      
      img.onerror = () => {
        console.warn(`Failed to preload: ${url}`);
        loaded++;
        onProgress?.(loaded, total);
        resolve(); // Don't fail the whole batch
      };
      
      img.src = url;
    });
  });
  
  await Promise.all(loadPromises);
};

/**
 * Check if device supports touch
 */
export const isTouchDevice = (): boolean => {
  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    (navigator as any).msMaxTouchPoints > 0
  );
};

/**
 * Get safe area insets for notch/home indicator
 */
export const getSafeAreaInsets = () => {
  const style = getComputedStyle(document.documentElement);
  
  return {
    top: parseInt(style.getPropertyValue('--safe-top') || '0'),
    bottom: parseInt(style.getPropertyValue('--safe-bottom') || '0'),
    left: parseInt(style.getPropertyValue('--safe-left') || '0'),
    right: parseInt(style.getPropertyValue('--safe-right') || '0'),
  };
};
