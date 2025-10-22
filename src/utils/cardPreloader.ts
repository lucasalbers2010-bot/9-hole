/**
 * Card Asset Preloader for 9-Hole Game
 * Ensures all card images are loaded before rendering to prevent partial visibility
 */

// Import all card assets
import card0 from '@/assets/cards/vintage-card-0.png';
import card1 from '@/assets/cards/vintage-card-1.png';
import card2 from '@/assets/cards/vintage-card-2.png';
import card3 from '@/assets/cards/vintage-card-3.png';
import card4 from '@/assets/cards/vintage-card-4.png';
import card5 from '@/assets/cards/vintage-card-5.png';
import card6 from '@/assets/cards/vintage-card-6.png';
import card7 from '@/assets/cards/vintage-card-7.png';
import card8 from '@/assets/cards/vintage-card-8.png';
import card9 from '@/assets/cards/vintage-card-9.png';
import card10 from '@/assets/cards/vintage-card-10.png';
import card11 from '@/assets/cards/vintage-card-11.png';
import card12 from '@/assets/cards/vintage-card-12.png';
import cardNegative5 from '@/assets/cards/vintage-card-negative5.png';
import cardBack from '@/assets/cards/vintage-card-back.png';

const CARD_ASSETS = [
  card0, card1, card2, card3, card4, card5, card6, card7,
  card8, card9, card10, card11, card12, cardNegative5, cardBack
];

class CardPreloader {
  private preloadedImages: Map<string, HTMLImageElement> = new Map();
  private preloadPromise: Promise<void> | null = null;

  /**
   * Preload all card assets
   * Returns a promise that resolves when all cards are loaded
   */
  async preloadAll(): Promise<void> {
    // Return existing promise if already preloading
    if (this.preloadPromise) {
      return this.preloadPromise;
    }

    this.preloadPromise = new Promise((resolve, reject) => {
      const loadPromises = CARD_ASSETS.map((src) => {
        return new Promise<void>((resolveImg, rejectImg) => {
          // Skip if already loaded
          if (this.preloadedImages.has(src)) {
            resolveImg();
            return;
          }

          const img = new Image();
          
          img.onload = () => {
            this.preloadedImages.set(src, img);
            resolveImg();
          };
          
          img.onerror = () => {
            console.warn(`Failed to preload card: ${src}`);
            // Don't reject - continue loading other cards
            resolveImg();
          };
          
          img.src = src;
        });
      });

      Promise.all(loadPromises)
        .then(() => {
          if (import.meta.env.DEV) {
            console.log('✅ All card assets preloaded:', this.preloadedImages.size);
          }
          resolve();
        })
        .catch(reject);
    });

    return this.preloadPromise;
  }

  /**
   * Check if all cards are loaded
   */
  isReady(): boolean {
    return this.preloadedImages.size === CARD_ASSETS.length;
  }

  /**
   * Get preloaded image
   */
  getImage(src: string): HTMLImageElement | undefined {
    return this.preloadedImages.get(src);
  }

  /**
   * Clear preloaded images (for memory management)
   */
  clear(): void {
    this.preloadedImages.clear();
    this.preloadPromise = null;
  }
}

// Export singleton instance
export const cardPreloader = new CardPreloader();
