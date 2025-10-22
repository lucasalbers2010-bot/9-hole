import { GameCoinBadge } from './GameCoinBadge';
import { Home, RotateCw } from 'lucide-react';

interface GameVictoryScreenProps {
  playerScore: number;
  opponentScore: number;
  playerWon: boolean;
  playerName?: string;
  opponentName?: string;
  onPlayAgain: () => void;
  onHome: () => void;
  coinsEarned?: number;
  xpEarned?: number;
}

/**
 * Victory/Defeat screen with Apple-grade polish
 */
export const GameVictoryScreen = ({
  playerScore,
  opponentScore,
  playerWon,
  playerName = "You",
  opponentName = "Opponent",
  onPlayAgain,
  onHome,
  coinsEarned = 0,
  xpEarned = 0
}: GameVictoryScreenProps) => {
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-lg z-50 flex items-center justify-center p-6 animate-fade-in">
      <div className="game-card-container max-w-md w-full p-8 text-center space-y-6">
        {/* Result Text */}
        <div className="space-y-2">
          <h1 className={`text-6xl font-black text-stroke-gold uppercase tracking-wide ${
            playerWon ? 'text-clubhouse-gold' : 'text-red-400'
          }`}>
            {playerWon ? 'Victory!' : 'Defeat'}
          </h1>
          <p className="text-white/80 text-lg">
            {playerWon ? 'Excellent play!' : 'Better luck next time'}
          </p>
        </div>

        {/* Scores */}
        <div className="flex items-center justify-center gap-6">
          <div className="text-center">
            <div className="text-sm text-white/60 mb-2">{playerName}</div>
            <div className={`score-display ${playerWon ? '' : 'score-display-red'}`}>
              {playerScore}
            </div>
          </div>
          
          <div className="text-4xl font-black text-white/40">-</div>
          
          <div className="text-center">
            <div className="text-sm text-white/60 mb-2">{opponentName}</div>
            <div className={`score-display ${!playerWon ? '' : 'score-display-red'}`}>
              {opponentScore}
            </div>
          </div>
        </div>

        {/* Rewards */}
        {playerWon && (coinsEarned > 0 || xpEarned > 0) && (
          <div className="space-y-3 pt-4 border-t border-white/20">
            <p className="text-white/60 text-sm uppercase tracking-wider">Rewards</p>
            <div className="flex items-center justify-center gap-4">
              {coinsEarned > 0 && (
                <div className="animate-fade-in">
                  <GameCoinBadge amount={coinsEarned} type="coins" />
                </div>
              )}
              {xpEarned > 0 && (
                <div className="animate-fade-in">
                  <GameCoinBadge amount={xpEarned} type="xp" />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="space-y-3 pt-4">
          <button
            onClick={onPlayAgain}
            className="w-full btn-game-primary flex items-center justify-center gap-2"
          >
            <RotateCw className="w-5 h-5" />
            Play Again
          </button>
          
          <button
            onClick={onHome}
            className="w-full bg-white/10 backdrop-blur border-2 border-white/30 hover:bg-white/20 rounded-xl h-14 font-bold text-white flex items-center justify-center gap-2 transition-all"
          >
            <Home className="w-5 h-5" />
            Home
          </button>
        </div>
      </div>
    </div>
  );
};
