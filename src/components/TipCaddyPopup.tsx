import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Heart, X } from "lucide-react";
import { useAudio } from "@/hooks/useAudio";

const TipCaddyPopup = () => {
  const [isVisible, setIsVisible] = useState(false);
  const navigate = useNavigate();
  const audio = useAudio();

  useEffect(() => {
    // Check if popup has been shown this session
    const hasShownPopup = sessionStorage.getItem("tipCaddyPopupShown");
    
    if (!hasShownPopup) {
      // Show popup after a random delay between 45-90 seconds
      const delay = Math.random() * 45000 + 45000;
      
      const timer = setTimeout(() => {
        setIsVisible(true);
        sessionStorage.setItem("tipCaddyPopupShown", "true");
      }, delay);

      return () => clearTimeout(timer);
    }
  }, []);

  const handleClose = () => {
    audio.playClick();
    setIsVisible(false);
  };

  const handleTipClick = () => {
    audio.playClick();
    setIsVisible(false);
    navigate("/tip-the-caddy");
  };

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center pointer-events-none p-4 sm:items-center">
      <div 
        className="pointer-events-auto bg-gradient-to-br from-clubhouse-gold/95 to-sunset-amber/95 backdrop-blur-sm rounded-2xl shadow-2xl p-6 max-w-md w-full animate-scale-in border border-premium-cream/20"
      >
        <button
          onClick={handleClose}
          className="absolute top-3 right-3 text-premium-cream/80 hover:text-premium-cream transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>
        
        <div className="flex flex-col items-center text-center gap-4">
          <Heart className="w-12 h-12 text-premium-cream" fill="currentColor" />
          <h3 className="text-xl font-playfair font-bold text-premium-cream">
            Enjoying the game?
          </h3>
          <p className="text-premium-cream/90 text-sm">
            Support the development and get new features faster!
          </p>
          <button
            onClick={handleTipClick}
            className="px-6 py-3 bg-premium-cream text-clubhouse-gold rounded-full font-semibold hover:scale-105 transition-transform shadow-lg"
          >
            Tip the Caddy
          </button>
        </div>
      </div>
    </div>
  );
};

export default TipCaddyPopup;
