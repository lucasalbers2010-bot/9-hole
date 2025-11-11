import { useEffect, useState } from 'react';
import { GAME_ANIMATIONS } from '@/utils/gameConstants';
import cardBack from '@/assets/cards/vintage-card-back.png';

interface ShuffleFlourishProps {
  /** Position where the deck is located - cards burst from/to here */
  deckPosition: { x: number; y: number };
  /** Callback when animation completes */
  onComplete: () => void;
  /** Optional: trigger animation start */
  trigger?: boolean;
}

/**
 * ShuffleFlourish Component
 *
 * Creates a visually engaging shuffle effect with cards bursting outward
 * and collapsing back into the deck position.
 *
 * Animation sequence:
 * 1. Burst (150ms): 20 cards expand outward in circular pattern with random rotation
 * 2. Collapse (200ms): Cards converge back to deck
 *
 * Apple-grade specifications:
 * - Ease-Out curve for burst (snappy expansion)
 * - Ease-In curve for collapse (smooth convergence)
 * - GPU-accelerated transforms for 60fps performance
 */
export const ShuffleFlourish = ({ deckPosition, onComplete, trigger = true }: ShuffleFlourishProps) => {
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (trigger) {
      setIsAnimating(true);

      // Complete animation after burst + collapse
      const timer = setTimeout(() => {
        setIsAnimating(false);
        onComplete();
      }, GAME_ANIMATIONS.shuffle.totalDuration);

      return () => clearTimeout(timer);
    }
  }, [trigger, onComplete]);

  if (!isAnimating) return null;

  // Generate positions for 20 cards in circular burst pattern
  const cards = Array.from({ length: GAME_ANIMATIONS.shuffle.cardCount }, (_, i) => {
    const angle = (i / GAME_ANIMATIONS.shuffle.cardCount) * 360;
    const distance = 120; // pixels from center
    const randomRotation = Math.random() * 40 - 20; // -20 to +20 degrees

    return {
      id: i,
      angle,
      distance,
      rotation: randomRotation,
    };
  });

  return (
    <div
      className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center"
      style={{
        perspective: '1000px',
      }}
    >
      {cards.map((card) => {
        // Calculate burst destination
        const radians = (card.angle * Math.PI) / 180;
        const burstX = Math.cos(radians) * card.distance;
        const burstY = Math.sin(radians) * card.distance;

        return (
          <div
            key={card.id}
            className="absolute shuffle-card"
            style={{
              left: `${deckPosition.x}px`,
              top: `${deckPosition.y}px`,
              width: '60px',
              height: '90px',
              transformOrigin: 'center center',
              // Custom CSS variables for animation
              ['--burst-x' as string]: `${burstX}px`,
              ['--burst-y' as string]: `${burstY}px`,
              ['--rotation' as string]: `${card.rotation}deg`,
              animationDelay: `${card.id * 5}ms`, // Slight stagger for visual interest
            }}
          >
            <img
              src={cardBack}
              alt="Card back"
              className="w-full h-full object-cover rounded-lg shadow-lg select-none"
              draggable="false"
              style={{
                backfaceVisibility: 'hidden',
                transform: 'translateZ(0)',
              }}
            />
          </div>
        );
      })}
    </div>
  );
};
