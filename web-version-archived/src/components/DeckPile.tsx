import { useMemo } from 'react';
import { Card } from './Card';
import { CARD_TOKENS } from './ui/tokens';

interface DeckPileProps {
  /** Number of cards remaining in deck */
  cardsRemaining: number;
  /** Total cards in full deck (for calculating depletion stages) */
  totalCards: number;
  /** Click handler for drawing a card */
  onClick?: () => void;
  /** Whether the deck is disabled (e.g., during AI turn) */
  disabled?: boolean;
  /** Badge content to show (e.g., card count) */
  badge?: React.ReactNode;
  /** Label to display below the card */
  label?: string;
}

/**
 * DeckPile Component
 *
 * Renders a dynamic deck visualization using the unified Card component.
 *
 * CRITICAL: Uses strict CARD_TOKENS for sizing. No container overrides.
 * - Card dimensions come from tokens only
 * - Stacking is achieved with absolute positioning + transform
 * - No padding, borders, or size classes on cards
 */
export const DeckPile = ({
  cardsRemaining,
  totalCards,
  onClick,
  disabled = false,
  badge,
  label = 'Deck',
}: DeckPileProps) => {
  // Calculate visual depletion stage (4 stages: 100%, 75%, 50%, 25%)
  const depletionStage = useMemo(() => {
    const percentage = (cardsRemaining / totalCards) * 100;
    if (percentage > 75) return 4;
    if (percentage > 50) return 3;
    if (percentage > 25) return 2;
    return 1;
  }, [cardsRemaining, totalCards]);

  // Generate card layers based on depletion stage
  const cardLayers = useMemo(() => {
    return Array.from({ length: depletionStage }, (_, i) => ({
      id: i,
      offsetX: i * 1.5, // pixels right
      offsetY: i * 1.5, // pixels down
      zIndex: depletionStage - i,
    }));
  }, [depletionStage]);

  const isEmpty = cardsRemaining === 0;

  if (isEmpty) {
    // Empty deck state - matches card dimensions exactly
    return (
      <div className="relative inline-block">
        <div
          className="flex items-center justify-center border-2 border-dashed border-border/50 bg-muted/20"
          style={{
            width: CARD_TOKENS.width,
            height: CARD_TOKENS.height,
            borderRadius: CARD_TOKENS.borderRadius,
          }}
        >
          <span className="text-muted-foreground text-xs font-medium">Empty</span>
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
        {/* Card stack layers */}
        {cardLayers.map((layer, index) => (
          <div
            key={layer.id}
            className="absolute transition-all duration-300"
            style={{
              left: 0,
              top: 0,
              transform: `translate(${layer.offsetX}px, ${layer.offsetY}px)`,
              zIndex: layer.zIndex,
              // Add drop shadow only to the topmost layer
              filter: index === cardLayers.length - 1
                ? 'drop-shadow(0 4px 12px rgba(0, 0, 0, 0.15))'
                : 'none',
            }}
          >
            <Card
              value={0}
              revealed={false}
              onClick={index === cardLayers.length - 1 ? onClick : undefined}
              disabled={disabled || index !== cardLayers.length - 1}
            />
          </div>
        ))}

        {/* Badge positioned absolutely above card */}
        {badge && (
          <div
            className="absolute pointer-events-none"
            style={{
              top: '-0.5rem',
              right: '-0.5rem',
              zIndex: depletionStage + 10,
            }}
          >
            {badge}
          </div>
        )}
      </div>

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
