import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Heart } from "lucide-react";
import { useAudio } from "@/hooks/useAudio";
import venmoQr from "@/assets/venmo-qr.jpeg";
import cashappQr from "@/assets/cashapp-qr.png";
import caddyDogs from "@/assets/caddy-dogs.jpeg";

const TipTheCaddy = () => {
  const navigate = useNavigate();
  const audio = useAudio();

  const handleBack = () => {
    audio.playClick();
    navigate("/home");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-evening-navy via-fairway-green to-evening-navy p-4 flex items-center justify-center">
      <Card className="w-full max-w-2xl p-8 glass-panel space-y-8 animate-fade-in">
        {/* Header */}
        <div className="flex items-center gap-2 mb-8">
          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-clubhouse-gold to-sunset-amber shadow-elegant flex-shrink-0">
            <Heart className="w-4 h-4 text-premium-cream" />
          </div>
          <h1 className="text-2xl md:text-3xl font-playfair font-bold bg-gradient-to-r from-clubhouse-gold via-sunset-amber to-clubhouse-gold bg-clip-text text-transparent">
            Tip the Caddy
          </h1>
        </div>

        {/* Message */}
        <div className="space-y-6 text-center">
          <p className="text-lg md:text-xl text-foreground/90 leading-relaxed">
            Nine Hole is made with ❤️ by a dedicated team.
          </p>
          <p className="text-lg md:text-xl text-foreground/90 leading-relaxed">
            Your voluntary tips help us keep the game free and support continued development.
          </p>
          <div className="bg-vintage-green/10 border border-vintage-green/30 rounded-lg p-4 text-sm text-muted-foreground">
            <p className="font-semibold mb-1">💡 Want ad-free gaming?</p>
            <p>Consider our Premium subscription for $9.99/month with a 3-day free trial!</p>
          </div>
        </div>

          {/* QR Codes */}
        <div className="space-y-4">
          <p className="text-center text-lg font-semibold elegant-text">
            Scan me (Venmo / Cash App):
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Venmo */}
            <div className="glass-panel p-4 sm:p-6 rounded-xl space-y-3 sm:space-y-4 touch-target-container">
              <div className="aspect-square w-full max-w-[280px] mx-auto rounded-lg overflow-hidden shadow-elegant gpu-accelerate transition-transform hover:scale-105">
                <img 
                  src={venmoQr} 
                  alt="Venmo QR Code for @Matthew-Clemente-3" 
                  className="w-full h-full object-cover"
                  loading="eager"
                  decoding="async"
                />
              </div>
              <p className="text-center text-sm text-muted-foreground font-semibold">
                Venmo
              </p>
            </div>

            {/* Cash App */}
            <div className="glass-panel p-4 sm:p-6 rounded-xl space-y-3 sm:space-y-4 touch-target-container">
              <div className="aspect-square w-full max-w-[280px] mx-auto rounded-lg overflow-hidden shadow-elegant gpu-accelerate transition-transform hover:scale-105">
                <img 
                  src={cashappQr} 
                  alt="Cash App QR Code for $mkcleme" 
                  className="w-full h-full object-cover"
                  loading="eager"
                  decoding="async"
                />
              </div>
              <p className="text-center text-sm text-muted-foreground font-semibold">
                Cash App
              </p>
            </div>
          </div>
          
          {/* Witty Message */}
          <p className="text-center text-base md:text-lg text-foreground/80 leading-relaxed italic pt-4">
            Fuel the game, feed the dogs, and keep the energy drinks flowing — we thank you for your generosity and snack support!
          </p>

          {/* Caddy Dogs Image */}
          <div className="pt-4 sm:pt-6">
            <div className="rounded-xl overflow-hidden shadow-elegant max-w-xl mx-auto gpu-accelerate transition-transform hover:scale-[1.02]">
              <img 
                src={caddyDogs}
                alt="The Caddy Dogs - Our amazing development team's furry companions" 
                className="w-full h-auto object-cover"
                loading="eager"
                decoding="async"
              />
            </div>
          </div>
        </div>

        {/* Back Button */}
        <div className="pt-4 sm:pt-6">
          <Button
            onClick={handleBack}
            variant="outline"
            className="w-full h-12 sm:h-14 text-base sm:text-lg rounded-xl border-2 border-clubhouse-gold/30 hover:border-clubhouse-gold hover:bg-clubhouse-gold/10 transition-all touch-target gpu-accelerate active:scale-95"
            aria-label="Return to home screen"
          >
            <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
            Back to Home
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default TipTheCaddy;
