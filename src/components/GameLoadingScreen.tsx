import { Loader2 } from 'lucide-react';

interface GameLoadingScreenProps {
  message?: string;
}

/**
 * Polished loading screen for game transitions
 */
export const GameLoadingScreen = ({ 
  message = "Loading..." 
}: GameLoadingScreenProps) => {
  return (
    <div className="fixed inset-0 bg-golf-landscape z-50 flex flex-col items-center justify-center p-6">
      <div className="animate-pulse mb-8">
        <div className="w-32 h-32 relative">
          <div className="absolute inset-0 bg-clubhouse-gold/30 rounded-full blur-2xl animate-pulse-glow" />
          <Loader2 className="w-32 h-32 text-clubhouse-gold animate-spin relative" />
        </div>
      </div>
      
      <p className="text-2xl font-black text-stroke-gold text-white uppercase tracking-wider">
        {message}
      </p>
      
      <div className="mt-8 flex gap-2">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-3 h-3 bg-clubhouse-gold rounded-full animate-pulse"
            style={{ animationDelay: `${i * 0.2}s` }}
          />
        ))}
      </div>
    </div>
  );
};
