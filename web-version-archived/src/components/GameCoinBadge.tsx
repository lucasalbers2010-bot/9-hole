import { Coins, Zap } from 'lucide-react';

interface GameCoinBadgeProps {
  amount: number;
  type?: 'coins' | 'xp';
  className?: string;
}

/**
 * Coin/XP display badge - Apple game style
 */
export const GameCoinBadge = ({ 
  amount, 
  type = 'coins',
  className = '' 
}: GameCoinBadgeProps) => {
  const Icon = type === 'coins' ? Coins : Zap;
  
  return (
    <div className={`coin-badge ${className}`}>
      <Icon className="w-5 h-5" />
      <span className="text-lg font-black">
        {amount.toLocaleString()}
      </span>
    </div>
  );
};
