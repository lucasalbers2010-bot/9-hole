import { ArrowLeft, Settings, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface GameHeaderProps {
  onBack: () => void;
  onSettings: () => void;
  soundEnabled: boolean;
  playerScore?: number;
  aiScore?: number;
  currentRound?: number;
  totalRounds?: number;
  timeRemaining?: number;
  isMultiplayer?: boolean;
}

export const GameHeader = ({
  onBack,
  onSettings,
  soundEnabled,
  playerScore,
  aiScore,
  currentRound,
  totalRounds,
  timeRemaining,
  isMultiplayer = false,
}: GameHeaderProps) => {
  return (
    <div className="pt-safe px-safe">
      {/* Top navigation bar */}
      <div className="flex items-center justify-between h-14 mb-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={onBack}
          className="touch-target hover:bg-vintage-green/20 rounded-full"
          aria-label="Go back"
        >
          <ArrowLeft className="w-6 h-6 text-vintage-cream" />
        </Button>

        <div className="flex items-center gap-2">
          {timeRemaining !== undefined && (
            <Badge 
              variant={timeRemaining < 10 ? "destructive" : "secondary"}
              className="h-8 px-3 text-base font-bold"
            >
              {timeRemaining}s
            </Badge>
          )}
          
          <Button
            variant="ghost"
            size="icon"
            onClick={onSettings}
            className="touch-target hover:bg-vintage-green/20 rounded-full"
            aria-label="Settings"
          >
            <Settings className="w-6 h-6 text-vintage-cream" />
          </Button>
        </div>
      </div>

      {/* Score display */}
      {playerScore !== undefined && aiScore !== undefined && (
        <div className="flex items-center justify-center gap-3 mb-3">
          {/* Player score */}
          <div className="score-display flex-1 max-w-[140px]">
            <div className="text-xs text-muted-foreground mb-1 text-center">You</div>
            <div className="score-number text-center text-primary">{playerScore}</div>
          </div>

          {/* Round indicator */}
          {currentRound && totalRounds && (
            <div className="px-4 py-2 glass-panel rounded-full">
              <div className="text-xs text-muted-foreground text-center">Round</div>
              <div className="text-lg font-bold text-center">{currentRound}/{totalRounds}</div>
            </div>
          )}

          {/* AI/Opponent score */}
          <div className="score-display flex-1 max-w-[140px]">
            <div className="text-xs text-muted-foreground mb-1 text-center">
              {isMultiplayer ? "Opponent" : "AI"}
            </div>
            <div className="score-number text-center text-destructive">{aiScore}</div>
          </div>
        </div>
      )}
    </div>
  );
};
