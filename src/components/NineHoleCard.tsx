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

interface NineHoleCardProps {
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
}

/**
 * Nine Hole Family Edition card component with professional card game styling
 */
export const NineHoleCard = memo(({
  value,
  revealed,
  onClick,
  selected,
  animating,
  disabled,
  draggable = false,
  onDragStart,
  onDragEnd,
  isDragging = false
}: NineHoleCardProps) => {
  const [imageLoaded, setImageLoaded] = useState(false);

  const cardClass = `
    aspect-[2/3] rounded-xl overflow-hidden relative
    shadow-game-card card-stable
    ${disabled ? 'cursor-not-allowed opacity-60' : draggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}
    ${selected ? 'card-glow-cyan scale-105' : ''}
    ${animating === 'flip' ? 'animate-card-flip' : ''}
    ${animating === 'move' ? 'card-move-to-discard' : ''}
    ${animating === 'draw' ? 'animate-card-draw' : ''}
    ${isDragging ? 'opacity-50 scale-105' : ''}
    ${!animating && !disabled ? 'hover:scale-110 hover:shadow-game-elevated active:scale-95 transition-all duration-200' : ''}
    gpu-accelerate no-tap-highlight
  `.trim().replace(/\s+/g, ' ');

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
    <div
      className={cardClass}
      onClick={!disabled ? onClick : undefined}
      draggable={draggable && !disabled}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={revealed ? `Card with value ${value}` : 'Hidden card'}
    >
      {revealed ? (
        <img 
          src={getCardImage(value)} 
          alt={`Card with value ${value}`} 
          className={`w-full h-full object-cover select-none pointer-events-none ${
            imageLoaded ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ 
            transition: 'opacity 150ms cubic-bezier(0.4, 0, 0.2, 1)',
            willChange: imageLoaded ? 'auto' : 'opacity',
            transform: 'translateZ(0)',
            backfaceVisibility: 'hidden'
          }}
          loading="eager"
          decoding="async"
          draggable="false"
          onLoad={() => setImageLoaded(true)}
        />
      ) : (
        <img 
          src={cardBack} 
          alt="Card back" 
          className={`w-full h-full object-cover select-none pointer-events-none ${
            imageLoaded ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ 
            transition: 'opacity 150ms cubic-bezier(0.4, 0, 0.2, 1)',
            willChange: imageLoaded ? 'auto' : 'opacity',
            transform: 'translateZ(0)',
            backfaceVisibility: 'hidden'
          }}
          loading="eager"
          decoding="async"
          draggable="false"
          onLoad={() => setImageLoaded(true)}
        />
      )}
    </div>
  );
});

NineHoleCard.displayName = 'NineHoleCard';
