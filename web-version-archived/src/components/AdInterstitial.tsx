import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useSubscription } from "@/hooks/useSubscription";

interface AdInterstitialProps {
  onClose: () => void;
  gameRoomId?: string;
}

const AdInterstitial = ({ onClose, gameRoomId }: AdInterstitialProps) => {
  const [countdown, setCountdown] = useState(5);
  const { isPremium } = useSubscription();

  useEffect(() => {
    // Don't show ads for premium users
    if (isPremium) {
      onClose();
      return;
    }

    // Track ad impression
    const trackImpression = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('ad_impressions').insert({
          user_id: user.id,
          ad_type: 'interstitial',
          game_room_id: gameRoomId,
        });
      }
    };
    trackImpression();

    // Countdown timer
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isPremium, gameRoomId, onClose]);

  if (isPremium) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4">
      <div className="relative w-full max-w-2xl aspect-video bg-gradient-to-br from-vintage-green-dark to-vintage-green rounded-2xl shadow-2xl overflow-hidden">
        {/* Ad Content Placeholder */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-8 space-y-6">
          <div className="space-y-2">
            <p className="text-vintage-cream/60 text-sm uppercase tracking-wider">Advertisement</p>
            <h2 className="text-3xl md:text-4xl font-playfair font-bold text-vintage-tan">
              Nine Hole Premium
            </h2>
            <p className="text-lg text-vintage-cream/90">
              Enjoy ad-free gaming for just $9.99/month
            </p>
          </div>
          
          <div className="space-y-4">
            <div className="text-vintage-cream/80">
              ✓ No ads between rounds<br />
              ✓ Exclusive premium features<br />
              ✓ Support game development
            </div>
          </div>

          {countdown > 0 ? (
            <div className="text-vintage-cream/60 text-sm">
              You can skip in {countdown} seconds...
            </div>
          ) : (
            <Button
              onClick={onClose}
              className="btn-premium px-8 py-6 text-lg"
            >
              Continue to Game
            </Button>
          )}
        </div>

        {/* Close button (only after countdown) */}
        {countdown === 0 && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-vintage-cream/80 hover:text-vintage-cream transition-colors touch-target"
            aria-label="Close ad"
          >
            <X className="w-6 h-6" />
          </button>
        )}

        {/* This is where real ad networks would inject their ads */}
        {/* For iOS: Google AdMob, Unity Ads, or Apple Search Ads */}
        <div id="ad-container" className="hidden" />
      </div>
    </div>
  );
};

export default AdInterstitial;
