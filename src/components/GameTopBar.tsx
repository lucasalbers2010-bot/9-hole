import { ArrowLeft, Settings as SettingsIcon } from 'lucide-react';
import { GameCoinBadge } from './GameCoinBadge';

interface GameTopBarProps {
  onBack?: () => void;
  onSettings?: () => void;
  coins?: number;
  xp?: number;
  showCoins?: boolean;
  showXP?: boolean;
}

/**
 * Top navigation bar for game screens - Apple style
 */
export const GameTopBar = ({
  onBack,
  onSettings,
  coins = 0,
  xp = 0,
  showCoins = false,
  showXP = false
}: GameTopBarProps) => {
  return (
    <div className="flex items-center justify-between px-4 py-3 pt-safe">
      {/* Left: Back Button */}
      <button
        onClick={onBack}
        className="icon-btn-clean"
        aria-label="Go back"
      >
        <ArrowLeft className="w-6 h-6 text-vintage-green-dark" />
      </button>

      {/* Center: Coins/XP */}
      <div className="flex items-center gap-3">
        {showCoins && <GameCoinBadge amount={coins} type="coins" />}
        {showXP && <GameCoinBadge amount={xp} type="xp" />}
      </div>

      {/* Right: Settings Button */}
      <button
        onClick={onSettings}
        className="icon-btn-clean"
        aria-label="Settings"
      >
        <SettingsIcon className="w-6 h-6 text-vintage-green-dark" />
      </button>
    </div>
  );
};
