import { cn } from "@/lib/utils";
import { User } from "lucide-react";

interface PlayerAvatarProps {
  name: string;
  score?: number;
  isActive?: boolean;
  position?: 'top' | 'left' | 'right' | 'bottom';
  size?: 'sm' | 'md' | 'lg';
  avatarUrl?: string;
}

export const PlayerAvatar = ({
  name,
  score,
  isActive = false,
  position = 'bottom',
  size = 'md',
  avatarUrl,
}: PlayerAvatarProps) => {
  const sizeClasses = {
    sm: 'w-10 h-10',
    md: 'w-14 h-14',
    lg: 'w-16 h-16',
  };

  const scoreSizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-sm px-2.5 py-1',
    lg: 'text-base px-3 py-1',
  };

  return (
    <div 
      className={cn(
        "flex items-center gap-2 transition-all",
        position === 'top' && "flex-col-reverse",
        position === 'bottom' && "flex-col",
        position === 'left' && "flex-row",
        position === 'right' && "flex-row-reverse"
      )}
    >
      {/* Avatar */}
      <div className="relative">
        <div 
          className={cn(
            sizeClasses[size],
            "rounded-full border-3 overflow-hidden flex items-center justify-center transition-all",
            isActive 
              ? "border-vintage-tan shadow-green-glow scale-110" 
              : "border-vintage-green/30 opacity-75"
          )}
        >
          {avatarUrl ? (
            <img 
              src={avatarUrl} 
              alt={name} 
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-vintage-green to-vintage-tan flex items-center justify-center">
              <User className={cn(
                size === 'sm' && "w-5 h-5",
                size === 'md' && "w-7 h-7",
                size === 'lg' && "w-8 h-8",
                "text-vintage-cream"
              )} />
            </div>
          )}
        </div>

        {/* Active indicator pulse */}
        {isActive && (
          <div className="absolute inset-0 rounded-full border-2 border-vintage-tan animate-ping" />
        )}
      </div>

      {/* Name and score */}
      <div className={cn(
        "flex flex-col items-center",
        (position === 'left' || position === 'right') && "flex-row gap-2"
      )}>
        <div className={cn(
          "font-semibold text-vintage-cream truncate max-w-[80px]",
          size === 'sm' && "text-xs",
          size === 'md' && "text-sm",
          size === 'lg' && "text-base"
        )}>
          {name}
        </div>
        
        {score !== undefined && (
          <div className={cn(
            "bg-vintage-green/90 rounded-full font-bold text-vintage-cream",
            scoreSizeClasses[size]
          )}>
            {score}
          </div>
        )}
      </div>
    </div>
  );
};
