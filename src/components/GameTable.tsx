import { NineHoleCard } from "./NineHoleCard";
import { Badge } from "./ui/badge";
import { cn } from "@/lib/utils";
import { Sparkles } from "lucide-react";

interface GameCard {
  value: number;
  revealed: boolean;
  animating?: 'flip' | 'move' | 'draw' | null;
}

interface GameTableProps {
  deck: GameCard[];
  discardPile: GameCard[];
  drawnCard: GameCard | null;
  onDrawDeck: () => void;
  onDrawDiscard: () => void;
  onDiscardDrawn: () => void;
  disabled?: boolean;
  message?: string;
  pendingPenaltyFlip?: boolean;
}

export const GameTable = ({
  deck,
  discardPile,
  drawnCard,
  onDrawDeck,
  onDrawDiscard,
  onDiscardDrawn,
  disabled = false,
  message,
  pendingPenaltyFlip = false,
}: GameTableProps) => {
  return (
    <div className="relative py-6 px-safe">
      {/* Game message */}
      {message && (
        <div className="mb-4 text-center">
          <Badge 
            variant="secondary" 
            className="glass-panel px-4 py-2 text-sm font-medium max-w-[90%] mx-auto"
          >
            {message}
          </Badge>
        </div>
      )}

      {/* Card piles layout */}
      <div className="flex items-center justify-center gap-6 sm:gap-8 mb-6">
        {/* Discard pile - Target for discarding drawn cards */}
        <div className="flex flex-col items-center gap-2">
          <div className="text-xs text-muted-foreground font-medium">
            {drawnCard && !pendingPenaltyFlip ? "👆 Tap to discard" : "Discard"}
          </div>
          <button
            onClick={drawnCard && !pendingPenaltyFlip ? onDiscardDrawn : onDrawDiscard}
            disabled={disabled || (discardPile.length === 0 && !drawnCard) || pendingPenaltyFlip}
            className={cn(
              "relative w-20 sm:w-24 aspect-[2/3] transition-all duration-200 touch-target",
              drawnCard && !pendingPenaltyFlip && "hover:scale-110 active:scale-95 ring-4 ring-vintage-tan/80 shadow-[0_0_40px_rgba(218,165,32,0.6)]",
              !disabled && discardPile.length > 0 && !drawnCard && "hover:scale-105 active:scale-95 ring-2 ring-vintage-tan/40"
            )}
          >
            {discardPile.length > 0 ? (
              <>
                <div className="absolute inset-0 bg-vintage-accent/20 rounded-lg transform -translate-x-1 translate-y-1" />
                <div className="relative w-full h-full">
                  <NineHoleCard 
                    value={discardPile[0].value} 
                    revealed={true}
                    disabled={disabled && !drawnCard}
                  />
                </div>
              </>
            ) : (
              <div className="w-full h-full border-2 border-dashed border-muted rounded-lg flex items-center justify-center">
                <span className="text-xs text-muted-foreground">Empty</span>
              </div>
            )}
          </button>
          {drawnCard && !pendingPenaltyFlip ? (
            <div className="text-[10px] text-vintage-tan font-medium text-center">
              Discard here
            </div>
          ) : (
            <Badge variant="outline" className="text-xs">
              {discardPile.length}
            </Badge>
          )}
        </div>

        {/* Deck - with drawn card flipped in place on top */}
        <div className="flex flex-col items-center gap-2">
          <div className="text-xs text-muted-foreground font-medium">
            {drawnCard ? (pendingPenaltyFlip ? "Flip a card ⚠️" : "Drawn Card ✨") : "Deck"}
          </div>
          <button
            onClick={!drawnCard ? onDrawDeck : undefined}
            disabled={disabled || deck.length === 0 || drawnCard !== null}
            className={cn(
              "relative w-20 sm:w-24 aspect-[2/3] transition-all touch-target",
              !disabled && deck.length > 0 && !drawnCard && "hover:scale-105 active:scale-95",
              drawnCard && "ring-4 ring-vintage-green/60 shadow-[0_0_30px_rgba(34,139,34,0.4)]",
              drawnCard && "cursor-default"
            )}
          >
            {drawnCard ? (
              // Drawn card flipped in place with highlight - NOT clickable
              <div className="relative w-full h-full pointer-events-none">
                <div className="absolute -inset-2 bg-gradient-to-br from-vintage-green/30 via-vintage-tan/30 to-vintage-green/30 rounded-xl blur-lg animate-pulse" />
                <div className="relative transform hover:rotate-1 transition-transform duration-200">
                  <NineHoleCard 
                    value={drawnCard.value} 
                    revealed={true}
                    animating={drawnCard.animating}
                  />
                </div>
              </div>
            ) : deck.length > 0 ? (
              // Standard deck with stacked appearance
              <>
                <div className="absolute inset-0 bg-vintage-green/20 rounded-lg transform translate-x-1 translate-y-1" />
                <div className="absolute inset-0 bg-vintage-green/30 rounded-lg transform translate-x-0.5 translate-y-0.5" />
                <NineHoleCard value={0} revealed={false} disabled={disabled} />
              </>
            ) : (
              <div className="w-full h-full border-2 border-dashed border-muted rounded-lg flex items-center justify-center">
                <span className="text-xs text-muted-foreground">Empty</span>
              </div>
            )}
          </button>
          <Badge variant="outline" className="text-xs">
            {deck.length}
          </Badge>
        </div>
      </div>
    </div>
  );
};
