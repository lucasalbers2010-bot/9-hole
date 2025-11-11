import { memo, useState } from 'react';
import cardBack from "@/assets/cards/vintage-card-back.png";
import card0 from "@/assets/cards/vintage-card-0.png";
import card1 from "@/assets/cards/vintage-card-1.png";
import card2 from "@/assets/cards/vintage-card-2.png";
import card3 from "@/assets/cards/vintage-card-3.png";
import card4 from "@/assets/cards/vintage-card-4.png";
import card5 from "@/assets/cards/vintage-card-5.png";
import card6 from "@/assets/cards/vintage-card-6.png";
import card7 from "@/assets/cards/vintage-card-7.png";
import card8 from "@/assets/cards/vintage-card-8.png";
import card9 from "@/assets/cards/vintage-card-9.png";
import card10 from "@/assets/cards/vintage-card-10.png";
import card11 from "@/assets/cards/vintage-card-11.png";
import card12 from "@/assets/cards/vintage-card-12.png";
import cardNeg5 from "@/assets/cards/vintage-card-negative5.png";
import { CARD_TOKENS, getCardWrapperStyles } from './ui/tokens';

interface CardProps {
  value: number;
  revealed: boolean;
  onClick?: () => void;
  selected?: boolean;
  animating?: 'flip' | 'move' | 'draw' | null;
  disabled?: boolean;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  onDragEnd?: (e: React.DragEvent) => void;
  isDragging?: boolean;
  /** Enable touch-hold selection highlight (for initial card selection) */
  enableTouchHighlight?: boolean;
  /** Optional label to display below the card */
  label?: string;
  /** Badge content (e.g., card count) */
  badge?: React.ReactNode;
}

/**
 * Unified Card component - Used for ALL card types: hand cards, deck, and discard
 *
 * This component uses strict design tokens to ensure pixel-perfect visual parity.
 *
 * CRITICAL RULES:
 * - Wrapper dimensions are FIXED from CARD_TOKENS - never change
 * - Only inner content transforms during animations
 * - No scale, grow, or size changes on flip
 * - Labels and badges are positioned absolutely and don't affect card size
 */
export const Card = memo(({
  value,
  revealed,
  onClick,
  selected,
  animating,
  disabled,
  draggable = false,
  onDragStart,
  onDragEnd,
  isDragging = false,
  enableTouchHighlight = false,
  label,
  badge,
}: CardProps) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [isPressed, setIsPressed] = useState(false);

  // Touch/press handlers for instant visual feedback
  const handleTouchStart = (e: React.TouchEvent | React.MouseEvent) => {
    if (enableTouchHighlight && !disabled && !revealed) {
      setIsPressed(true);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent | React.MouseEvent) => {
    if (enableTouchHighlight && !disabled && !revealed && isPressed) {
      setIsPressed(false);
      onClick?.();
    }
  };

  const handleTouchCancel = () => {
    setIsPressed(false);
  };

  // Get strict wrapper styles from tokens
  const wrapperStyles = getCardWrapperStyles();

  // Map card value to image
  const getCardImage = (val: number) => {
    const cardMap: Record<number, string> = {
      '-5': cardNeg5,
      '0': card0,
      '1': card1,
      '2': card2,
      '3': card3,
      '4': card4,
      '5': card5,
      '6': card6,
      '7': card7,
      '8': card8,
      '9': card9,
      '10': card10,
      '11': card11,
      '12': card12,
    };
    return cardMap[val.toString()] || card0;
  };

  return (
    <div className="relative inline-block">
      {/* Card Wrapper - FIXED SIZE - Never changes */}
      <div
        className={`
          card-stable gpu-accelerate no-tap-highlight
          ${disabled ? 'cursor-not-allowed opacity-60' : draggable ? 'cursor-grab active:cursor-grabbing' : onClick ? 'cursor-pointer' : ''}
          ${selected ? 'ring-2 ring-blue-500 ring-offset-2' : ''}
          ${isDragging ? 'opacity-50' : ''}
          ${!animating && !disabled && onClick ? 'hover:shadow-game-elevated active:opacity-90 transition-all duration-200' : ''}
        `.trim().replace(/\s+/g, ' ')}
        style={{
          ...wrapperStyles,
          // IMPORTANT: No transform on wrapper - size must stay constant
          zIndex: selected ? CARD_TOKENS.zIndexSelected : CARD_TOKENS.zIndexBase,
        }}
        onClick={!disabled && !enableTouchHighlight ? onClick : undefined}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        onMouseDown={handleTouchStart}
        onMouseUp={handleTouchEnd}
        onMouseLeave={handleTouchCancel}
        draggable={draggable && !disabled}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={revealed ? `Card with value ${value}` : 'Hidden card'}
      >
        {/* Inner Content - Only this transforms during flip */}
        <div
          className={`
            ${animating === 'flip' ? 'animate-card-flip' : ''}
            ${animating === 'move' ? 'card-move-to-discard' : ''}
            ${animating === 'draw' ? 'animate-card-draw' : ''}
          `.trim()}
          style={{
            width: '100%',
            height: '100%',
            position: 'relative',
            backfaceVisibility: 'hidden',
            transform: 'translateZ(0)', // GPU acceleration
          }}
        >
          {/* Selection highlight overlay - appears on press */}
          {isPressed && enableTouchHighlight && (
            <div
              className="absolute inset-0 pointer-events-none z-10"
              style={{
                backgroundColor: 'rgba(59, 130, 246, 0.2)',
                border: '2px solid rgb(59, 130, 246)',
                borderRadius: CARD_TOKENS.borderRadius,
                transition: 'none',
              }}
            />
          )}

          {/* Card Image */}
          <img
            src={revealed ? getCardImage(value) : cardBack}
            alt={revealed ? `Card with value ${value}` : 'Card back'}
            className={`w-full h-full object-cover select-none pointer-events-none ${
              imageLoaded ? 'opacity-100' : 'opacity-0'
            }`}
            style={{
              transition: 'opacity 150ms cubic-bezier(0.4, 0, 0.2, 1)',
              willChange: imageLoaded ? 'auto' : 'opacity',
              backfaceVisibility: 'hidden',
            }}
            loading="eager"
            decoding="async"
            draggable="false"
            onLoad={() => setImageLoaded(true)}
          />
        </div>
      </div>

      {/* Badge (positioned outside card, doesn't affect layout) */}
      {badge && (
        <div
          className="absolute z-50 pointer-events-none"
          style={{
            top: '-0.5rem',
            right: '-0.5rem',
          }}
        >
          {badge}
        </div>
      )}

      {/* Label (below card, doesn't affect card dimensions) */}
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
});

Card.displayName = 'Card';
