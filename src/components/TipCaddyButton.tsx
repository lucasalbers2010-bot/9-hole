import { useNavigate } from "react-router-dom";
import { Heart } from "lucide-react";
import { useAudio } from "@/hooks/useAudio";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

// Small, always-visible button fixed to the top-left
const TipCaddyButton = () => {
  const navigate = useNavigate();
  const audio = useAudio();

  const handleClick = () => {
    audio.playClick();
    navigate("/tip-the-caddy");
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            aria-label="Tip the Caddy"
            onClick={handleClick}
            className="fixed left-4 z-50 md:top-20 top-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-vintage-cream border-2 border-vintage-green text-vintage-green font-bold text-sm shadow-vintage hover:bg-vintage-green hover:text-vintage-cream transition-all hover:scale-105 min-h-[44px] touch-target tip-caddy-responsive no-tap-highlight"
            style={{ top: 'max(1rem, env(safe-area-inset-top))' }}
          >
            <Heart className="w-5 h-5 flex-shrink-0" fill="currentColor" />
            <span className="whitespace-nowrap">Tip the Caddy</span>
          </button>
        </TooltipTrigger>
        <TooltipContent side="right" className="font-medium">
          Support the team
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export default TipCaddyButton;
