import { Trophy, Target } from 'lucide-react';

interface GameScoreBoardProps {
  playerScore: number;
  opponentScore: number;
  playerName?: string;
  opponentName?: string;
  currentRound?: number;
  totalRounds?: number;
  isMultiplayer?: boolean;
}

/**
 * Apple-grade score display component
 * Inspired by premium mobile game scoreboards
 */
export const GameScoreBoard = ({
  playerScore,
  opponentScore,
  playerName = "You",
  opponentName = "AI",
  currentRound = 1,
  totalRounds = 1,
  isMultiplayer = false
}: GameScoreBoardProps) => {
  return (
    <div className="flex items-center justify-between px-4 py-3">
      {/* Player Score - Red */}
      <div className="flex flex-col items-center gap-1">
        <span className="text-xs font-semibold text-white/80 uppercase tracking-wide">
          {playerName}
        </span>
        <div className="score-display score-display-red">
          {playerScore}
        </div>
      </div>

      {/* Round Indicator */}
      <div className="flex flex-col items-center gap-1">
        <div className="flex items-center gap-1 text-white/60">
          <Target className="w-4 h-4" />
          <span className="text-xs font-semibold uppercase tracking-wider">
            Hole {currentRound}/{totalRounds}
          </span>
        </div>
        <div className="flex gap-1 mt-1">
          {Array.from({ length: totalRounds }).map((_, i) => (
            <div
              key={i}
              className={`w-2 h-2 rounded-full transition-all duration-300 ${
                i + 1 === currentRound
                  ? 'bg-clubhouse-gold scale-125 shadow-[0_0_8px_rgba(212,175,55,0.8)]'
                  : i + 1 < currentRound
                  ? 'bg-vintage-green'
                  : 'bg-white/20'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Opponent Score - Blue */}
      <div className="flex flex-col items-center gap-1">
        <span className="text-xs font-semibold text-white/80 uppercase tracking-wide">
          {opponentName}
        </span>
        <div className="score-display">
          {opponentScore}
        </div>
      </div>
    </div>
  );
};
