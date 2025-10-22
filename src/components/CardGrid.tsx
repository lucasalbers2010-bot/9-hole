import { NineHoleCard } from "./NineHoleCard";
import { cn } from "@/lib/utils";

interface GameCard {
  value: number;
  revealed: boolean;
  animating?: 'flip' | 'move' | 'draw' | null;
}

interface CardGridProps {
  cards: GameCard[];
  onCardClick?: (index: number) => void;
  selectedIndex?: number | null;
  disabled?: boolean;
  compact?: boolean;
  showValues?: boolean;
}

export const CardGrid = ({
  cards,
  onCardClick,
  selectedIndex,
  disabled = false,
  compact = false,
  showValues = true,
}: CardGridProps) => {
  return (
    <div className={cn(
      "grid gap-1.5 mx-auto",
      compact ? "grid-cols-8 max-w-[95vw]" : "grid-cols-4 max-w-md px-safe"
    )}>
      {cards.map((card, index) => (
        <div
          key={index}
          className={cn(
            "aspect-[2/3] transition-all",
            compact ? "min-w-0" : "",
            selectedIndex === index && "ring-2 ring-vintage-tan ring-offset-2 rounded-lg scale-105"
          )}
        >
          <NineHoleCard
            value={showValues ? card.value : 0}
            revealed={showValues && card.revealed}
            onClick={() => !disabled && onCardClick?.(index)}
            selected={selectedIndex === index}
            animating={card.animating}
            disabled={disabled}
          />
        </div>
      ))}
    </div>
  );
};
