/**
 * Performance Optimizer - Addresses QA Performance Issues
 * Implements lazy loading, resource preloading, and optimization strategies
 */

interface PreloadedImage {
  url: string;
  loaded: boolean;
}

class PerformanceOptimizer {
  private preloadedImages: Map<string, PreloadedImage> = new Map();
  private observer: IntersectionObserver | null = null;
  private performanceMarks: Map<string, number> = new Map();

  constructor() {
    this.initLazyLoadObserver();
  }

  /**
   * Initialize Intersection Observer for lazy loading
   */
  private initLazyLoadObserver() {
    if ('IntersectionObserver' in window) {
      this.observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const img = entry.target as HTMLImageElement;
              if (img.dataset.src) {
                img.src = img.dataset.src;
                img.removeAttribute('data-src');
                this.observer?.unobserve(img);
              }
            }
          });
        },
        {
          rootMargin: '50px',
          threshold: 0.01,
        }
      );
    }
  }

  /**
   * Preload critical game assets
   */
  async preloadCriticalAssets(urls: string[]): Promise<void> {
    const promises = urls.map((url) => {
      if (this.preloadedImages.has(url)) {
        return Promise.resolve();
      }

      return new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => {
          this.preloadedImages.set(url, { url, loaded: true });
          resolve();
        };
        img.onerror = () => {
          console.warn(`Failed to preload: ${url}`);
          resolve(); // Don't block on errors
        };
        img.src = url;
      });
    });

    await Promise.all(promises);
  }

  /**
   * Lazy load images with Intersection Observer
   */
  lazyLoadImage(img: HTMLImageElement) {
    if (this.observer) {
      this.observer.observe(img);
    } else {
      // Fallback for browsers without IntersectionObserver
      if (img.dataset.src) {
        img.src = img.dataset.src;
      }
    }
  }

  /**
   * Mark performance checkpoint
   */
  mark(name: string) {
    this.performanceMarks.set(name, performance.now());
    if (performance.mark) {
      performance.mark(name);
    }
  }

  /**
   * Measure performance between two marks
   */
  measure(name: string, startMark: string, endMark: string): number {
    const start = this.performanceMarks.get(startMark) || 0;
    const end = this.performanceMarks.get(endMark) || performance.now();
    const duration = end - start;

    if (performance.measure) {
      try {
        performance.measure(name, startMark, endMark);
      } catch (e) {
        // Mark might not exist in Performance API
      }
    }

    return duration;
  }

  /**
   * Defer non-critical scripts
   */
  deferScript(src: string, callback?: () => void) {
    const script = document.createElement('script');
    script.src = src;
    script.defer = true;
    
    if (callback) {
      script.onload = callback;
    }
    
    document.body.appendChild(script);
  }

  /**
   * Optimize images for device pixel ratio
   */
  getOptimizedImageUrl(
    baseUrl: string,
    options: {
      width?: number;
      quality?: number;
      format?: 'webp' | 'avif' | 'jpg';
    } = {}
  ): string {
    const dpr = window.devicePixelRatio || 1;
    const width = options.width ? Math.round(options.width * dpr) : undefined;
    
    // For now, return base URL - can be extended with image CDN params
    return baseUrl;
  }

  /**
   * Request idle callback polyfill
   */
  requestIdleCallback(callback: () => void, options?: { timeout?: number }) {
    if ('requestIdleCallback' in window) {
      return window.requestIdleCallback(callback, options);
    } else {
      return setTimeout(callback, options?.timeout || 1) as any;
    }
  }

  /**
   * Cancel idle callback
   */
  cancelIdleCallback(id: number) {
    if ('cancelIdleCallback' in window) {
      window.cancelIdleCallback(id);
    } else {
      clearTimeout(id);
    }
  }

  /**
   * Chunk large operations
   */
  async chunkOperation<T>(
    items: T[],
    operation: (item: T) => void,
    chunkSize: number = 10
  ): Promise<void> {
    for (let i = 0; i < items.length; i += chunkSize) {
      const chunk = items.slice(i, i + chunkSize);
      
      await new Promise<void>((resolve) => {
        this.requestIdleCallback(() => {
          chunk.forEach(operation);
          resolve();
        });
      });
    }
  }

  /**
   * Get performance report
   */
  getPerformanceReport() {
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    
    return {
      dns: navigation.domainLookupEnd - navigation.domainLookupStart,
      tcp: navigation.connectEnd - navigation.connectStart,
      ttfb: navigation.responseStart - navigation.requestStart,
      download: navigation.responseEnd - navigation.responseStart,
      domParse: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
      domReady: navigation.domContentLoadedEventEnd - navigation.fetchStart,
      load: navigation.loadEventEnd - navigation.fetchStart,
      total: navigation.loadEventEnd - navigation.fetchStart,
    };
  }

  /**
   * Cleanup
   */
  destroy() {
    if (this.observer) {
      this.observer.disconnect();
    }
    this.preloadedImages.clear();
    this.performanceMarks.clear();
  }
}

export const performanceOptimizer = new PerformanceOptimizer();
