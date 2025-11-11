/**
 * Resource Manager - Optimized asset loading and memory management
 * Ensures smooth 60fps performance through lazy loading and cleanup
 */

interface ResourceConfig {
  maxCacheSize: number; // MB
  preloadCritical: boolean;
  lazyLoadThreshold: number; // pixels from viewport
}

interface CachedResource {
  data: any;
  size: number; // bytes
  lastAccessed: number;
  priority: 'critical' | 'high' | 'normal' | 'low';
}

export class ResourceManager {
  private cache = new Map<string, CachedResource>();
  private config: ResourceConfig;
  private totalCacheSize = 0;
  private observer: IntersectionObserver | null = null;

  constructor(config?: Partial<ResourceConfig>) {
    this.config = {
      maxCacheSize: 50, // 50 MB default
      preloadCritical: true,
      lazyLoadThreshold: 200,
      ...config,
    };

    this.initLazyLoading();
  }

  /**
   * Initialize Intersection Observer for lazy loading
   */
  private initLazyLoading(): void {
    if ('IntersectionObserver' in window) {
      this.observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const element = entry.target as HTMLImageElement;
              const src = element.dataset.src;
              
              if (src && !element.src) {
                element.src = src;
                element.removeAttribute('data-src');
                this.observer?.unobserve(element);
              }
            }
          });
        },
        {
          rootMargin: `${this.config.lazyLoadThreshold}px`,
        }
      );
    }
  }

  /**
   * Lazy load image
   */
  lazyLoadImage(element: HTMLImageElement, src: string): void {
    if (this.observer) {
      element.dataset.src = src;
      element.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg"%3E%3C/svg%3E'; // Transparent placeholder
      this.observer.observe(element);
    } else {
      element.src = src;
    }
  }

  /**
   * Preload critical assets
   */
  async preloadAssets(urls: string[], priority: 'critical' | 'high' = 'critical'): Promise<void> {
    const promises = urls.map((url) => this.loadResource(url, priority));
    await Promise.all(promises);
  }

  /**
   * Load and cache resource
   */
  private async loadResource(url: string, priority: 'critical' | 'high' | 'normal' | 'low'): Promise<void> {
    // Check cache first
    if (this.cache.has(url)) {
      const resource = this.cache.get(url)!;
      resource.lastAccessed = Date.now();
      return;
    }

    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const data = URL.createObjectURL(blob);

      const resource: CachedResource = {
        data,
        size: blob.size,
        lastAccessed: Date.now(),
        priority,
      };

      // Check cache size
      this.addToCache(url, resource);
    } catch (error) {
      console.error(`Failed to load resource: ${url}`, error);
    }
  }

  /**
   * Add to cache with size management
   */
  private addToCache(url: string, resource: CachedResource): void {
    const resourceSizeMB = resource.size / (1024 * 1024);
    
    // Evict if necessary
    while (this.totalCacheSize + resourceSizeMB > this.config.maxCacheSize) {
      this.evictLRU();
    }

    this.cache.set(url, resource);
    this.totalCacheSize += resourceSizeMB;
  }

  /**
   * Evict least recently used non-critical resource
   */
  private evictLRU(): void {
    let oldestTime = Infinity;
    let oldestKey: string | null = null;

    this.cache.forEach((resource, key) => {
      // Don't evict critical resources
      if (resource.priority === 'critical') return;

      if (resource.lastAccessed < oldestTime) {
        oldestTime = resource.lastAccessed;
        oldestKey = key;
      }
    });

    if (oldestKey) {
      const resource = this.cache.get(oldestKey)!;
      URL.revokeObjectURL(resource.data);
      this.totalCacheSize -= resource.size / (1024 * 1024);
      this.cache.delete(oldestKey);
    }
  }

  /**
   * Get cached resource
   */
  getResource(url: string): any | null {
    const resource = this.cache.get(url);
    if (resource) {
      resource.lastAccessed = Date.now();
      return resource.data;
    }
    return null;
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.forEach((resource) => {
      URL.revokeObjectURL(resource.data);
    });
    this.cache.clear();
    this.totalCacheSize = 0;
  }

  /**
   * Get cache statistics
   */
  getStats(): {
    cacheSize: number;
    itemCount: number;
    maxSize: number;
  } {
    return {
      cacheSize: this.totalCacheSize,
      itemCount: this.cache.size,
      maxSize: this.config.maxCacheSize,
    };
  }

  /**
   * Cleanup
   */
  destroy(): void {
    this.clearCache();
    this.observer?.disconnect();
  }
}

export const resourceManager = new ResourceManager();
