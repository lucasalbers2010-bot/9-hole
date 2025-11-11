import { Play, Pause } from 'lucide-react';

interface AutoRunToggleProps {
  enabled: boolean;
  onToggle: () => void;
  isConnected?: boolean;
}

/**
 * Auto-run toggle button with connection indicator
 */
export const AutoRunToggle = ({
  enabled,
  onToggle,
  isConnected = true
}: AutoRunToggleProps) => {
  return (
    <div className="flex items-center gap-2">
      {!isConnected && (
        <div className="px-3 py-1 bg-red-500/20 border border-red-500/50 rounded-full">
          <span className="text-xs text-red-300 font-semibold uppercase tracking-wider">
            Disconnected
          </span>
        </div>
      )}
      
      <button
        onClick={onToggle}
        className={`
          flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-sm
          transition-all touch-target gpu-accelerate active:scale-95
          ${enabled 
            ? 'bg-clubhouse-gold text-white shadow-game-elevated' 
            : 'bg-white/10 backdrop-blur border-2 border-white/30 text-white'
          }
        `}
      >
        {enabled ? (
          <>
            <Pause className="w-4 h-4" />
            Auto-Run ON
          </>
        ) : (
          <>
            <Play className="w-4 h-4" />
            Auto-Run OFF
          </>
        )}
      </button>
    </div>
  );
};
