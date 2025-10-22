import { memo } from 'react';
import cardBack from "@/assets/cards/card-back-new.png";
import card0 from "@/assets/cards/card-0.png";
import card1 from "@/assets/cards/card-1.png";
import card2 from "@/assets/cards/card-2.png";
import card3 from "@/assets/cards/card-3.png";
import card4 from "@/assets/cards/card-4.png";
import card5 from "@/assets/cards/card-5.png";
import card6 from "@/assets/cards/card-6.png";
import card7 from "@/assets/cards/card-7.png";
import card8 from "@/assets/cards/card-8.png";
import card9 from "@/assets/cards/card-9.png";
import card10 from "@/assets/cards/card-10.png";
import card11 from "@/assets/cards/card-11.png";
import card12 from "@/assets/cards/card-12.png";
import cardNeg5 from "@/assets/cards/card-negative5.png";

interface MobileOptimizedCardProps {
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
 * Optimized card component for mobile with:
 * - GPU-accelerated animations
 * - Touch-optimized interaction
 * - Reduced repaints
 */
export const MobileOptimizedCard = memo(({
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
}: MobileOptimizedCardProps) => {
  const cardClass = `
    aspect-[2/3] rounded-lg overflow-hidden shadow-lg relative
    ${disabled ? 'cursor-not-allowed opacity-60' : draggable ? 'cursor-grab active:cursor-grabbing active:scale-95' : 'cursor-pointer active:scale-95'}
    ${selected ? 'ring-4 ring-clubhouse-gold' : ''}
    ${animating === 'flip' ? 'card-flip' : ''}
    ${animating === 'move' ? 'card-move-to-discard' : ''}
    ${animating === 'draw' ? 'card-draw-animation' : ''}
    ${isDragging ? 'opacity-50 scale-105' : ''}
    gpu-accelerate
    transition-transform duration-150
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
          className="w-full h-full object-cover gpu-accelerate"
          loading="lazy"
          decoding="async"
        />
      ) : (
        <img 
          src={cardBack} 
          alt="Card back" 
          className="w-full h-full object-cover gpu-accelerate"
          loading="lazy"
          decoding="async"
        />
      )}
    </div>
  );
});

MobileOptimizedCard.displayName = 'MobileOptimizedCard';
