import { useMemo } from 'react';
import { Card } from './Card';
import { GameCard } from '@/utils/gameConstants';
import { CARD_TOKENS } from './ui/tokens';

interface DiscardPileProps {
  /** Array of discarded cards */
  cards: GameCard[];
  /** Click handler for selecting discard pile */
  onClick?: () => void;
  /** Whether the pile is currently selected */
  selected?: boolean;
  /** Whether the pile is disabled */
  disabled?: boolean;
  /** Badge content to show (e.g., card count) */
  badge?: React.ReactNode;
  /** Label to display below the card */
  label?: string;
}

/**
 * DiscardPile Component
 *
 * Renders a natural-looking discard pile using the unified Card component.
 *
 * CRITICAL: Uses strict CARD_TOKENS for sizing. No container overrides.
 * - Card dimensions come from tokens only
 * - Organic stacking achieved with absolute positioning + rotation
 * - No padding, borders, or size classes on cards
 */
export const DiscardPile = ({
  cards,
  onClick,
  selected = false,
  disabled = false,
  badge,
  label = 'Discard',
}: DiscardPileProps) => {
  // Generate organic positioning for visible cards
  const visibleCards = useMemo(() => {
    const maxVisible = 5; // Show top 5 cards max for performance
    const recentCards = cards.slice(-maxVisible);

    return recentCards.map((card, index) => {
      const isTopCard = index === recentCards.length - 1;

      // Top card is always centered and horizontal
      if (isTopCard) {
        return {
          card,
          rotation: 0,
          offsetX: 0,
          offsetY: 0,
          zIndex: maxVisible + index,
        };
      }

      // Other cards have organic randomness (seeded by index for consistency)
      const seedRotation = (index * 73) % 11;
      const seedX = (index * 37) % 9;
      const seedY = (index * 53) % 9;

      return {
        card,
        rotation: (seedRotation - 5) * 1,
        offsetX: (seedX - 4) * 1,
        offsetY: (seedY - 4) * 0.8,
        zIndex: index,
      };
    });
  }, [cards]);

  const isEmpty = cards.length === 0;

  if (isEmpty) {
    // Empty pile state - matches card dimensions exactly
    return (
      <div className="relative inline-block">
        <div
          className="flex items-center justify-center border-2 border-dashed border-border/30 bg-muted/10 transition-all duration-200"
          style={{
            width: CARD_TOKENS.width,
            height: CARD_TOKENS.height,
            borderRadius: CARD_TOKENS.borderRadius,
          }}
        >
          <div className="text-center p-2">
            <svg
              className="w-8 h-8 mx-auto mb-1 text-muted-foreground/40"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
              />
            </svg>
            <span className="text-xs text-muted-foreground/50 font-medium">Empty</span>
          </div>
        </div>
        {label && (
          <div
            className="text-center text-xs text-muted-foreground font-medium pointer-events-none"
            style={{
              marginTop: '0.25rem',
              width: CARD_TOKENS.width,
            }}
          >
            {label}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative inline-block">
      {/* Card stack container - EXACT card dimensions from tokens */}
      <div
        className="relative"
        style={{
          width: CARD_TOKENS.width,
          height: CARD_TOKENS.height,
        }}
      >
        {/* Card stack with organic positioning */}
        {visibleCards.map((cardData, index) => {
          const isTopCard = index === visibleCards.length - 1;

          return (
            <div
              key={`${cardData.card.value}-${index}`}
              className="absolute transition-all duration-300"
              style={{
                left: 0,
                top: 0,
                transform: `translate(${cardData.offsetX}px, ${cardData.offsetY}px) rotate(${cardData.rotation}deg)`,
                zIndex: cardData.zIndex,
                // Add subtle darkening to cards beneath
                filter: !isTopCard ? 'brightness(0.95)' : 'none',
              }}
            >
              <Card
                value={cardData.card.value}
                revealed={cardData.card.revealed}
                onClick={isTopCard && !disabled ? onClick : undefined}
                selected={isTopCard && selected}
                disabled={!isTopCard || disabled}
                animating={cardData.card.animating}
              />
            </div>
          );
        })}

        {/* Badge positioned absolutely above card */}
        {badge && (
          <div
            className="absolute pointer-events-none"
            style={{
              top: '-0.5rem',
              right: '-0.5rem',
              zIndex: visibleCards.length + 10,
            }}
          >
            {badge}
          </div>
        )}
      </div>

      {/* Selection glow effect for top card */}
      {selected && !isEmpty && (
        <div
          className="absolute animate-pulse-glow pointer-events-none"
          style={{
            left: 0,
            top: 0,
            width: CARD_TOKENS.width,
            height: CARD_TOKENS.height,
            borderRadius: CARD_TOKENS.borderRadius,
            zIndex: visibleCards.length + 1,
          }}
        />
      )}

      {/* Label below card - doesn't affect card dimensions */}
      {label && (
        <div
          className="text-center text-xs text-muted-foreground font-medium pointer-events-none"
          style={{
            marginTop: '0.25rem',
            width: CARD_TOKENS.width,
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
};
