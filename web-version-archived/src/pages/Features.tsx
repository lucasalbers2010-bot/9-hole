import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Users, Trophy, MessageSquare, Zap, Map, DollarSign, Music, Shield, Star, Timer, Bot, Pause, Heart } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAudio } from "@/hooks/useAudio";
import nineHoleLogo from "@/assets/vintage-logo.png";
import golfHero from "@/assets/golf-hero.jpg";

const Features = () => {
  const navigate = useNavigate();
  const audio = useAudio();

  const features = [
    {
      icon: Users,
      title: "Real-Time Multiplayer",
      description: "Play against friends or family in real-time! Create game rooms, share game IDs, and enjoy synchronized gameplay across all devices.",
      color: "from-fairway-green to-accent",
    },
    {
      icon: Timer,
      title: "45-Second Turn Timer",
      description: "Every turn has a 45-second countdown to keep games moving. Watch the timer tick down with visual warnings when time is running low.",
      color: "from-sunset-amber to-clubhouse-gold",
    },
    {
      icon: Bot,
      title: "Autoplay Assistant",
      description: "Toggle autoplay mode to let AI take over when your timer runs out. Perfect for when you're busy but don't want to lose your turn!",
      color: "from-accent to-fairway-green",
    },
    {
      icon: Pause,
      title: "Pause & Save Games",
      description: "Game hosts can pause multiplayer matches, saving the state for up to 7 days. Resume anytime without losing progress!",
      color: "from-evening-navy to-fairway-green",
    },
    {
      icon: Map,
      title: "Journey to Birkin",
      description: "Follow a beautiful path through 12 challenging tiers on your quest to reach Birkin the Doxy at home. Progressive difficulty keeps you engaged!",
      color: "from-clubhouse-gold to-sunset-amber",
    },
    {
      icon: Trophy,
      title: "Victory Celebrations",
      description: "Win a round and see the adorable victory screen! Celebrate your wins with delightful animations and personalized messages.",
      color: "from-fairway-green to-clubhouse-gold",
    },
    {
      icon: Heart,
      title: "Card Values 0-12 & -5",
      description: "Unique card system with values from 0 to 12, plus special -5 cards. Strategic depth with matching columns scoring zero points!",
      color: "from-accent to-evening-navy",
    },
    {
      icon: Zap,
      title: "Multi-Round Matches",
      description: "Choose to play 1-9 rounds per game. Track round wins across the match and see who comes out on top overall!",
      color: "from-sunset-amber to-fairway-green",
    },
    {
      icon: Music,
      title: "Immersive Audio",
      description: "Beautiful ambient golf course music and realistic sound effects. Card shuffles, flips, and celebrations bring the game to life.",
      color: "from-evening-navy to-accent",
    },
    {
      icon: Shield,
      title: "Safe & Family-Friendly",
      description: "Built-in profanity filter and content controls. Parents can customize settings to ensure appropriate gameplay for all ages.",
      color: "from-fairway-green to-clubhouse-gold",
    },
    {
      icon: Star,
      title: "Mobile Optimized",
      description: "Perfect experience on iPhone, Android, tablets, and laptops. Responsive design ensures smooth gameplay on any device size.",
      color: "from-clubhouse-gold to-fairway-green",
    },
    {
      icon: MessageSquare,
      title: "Visual Card Piles",
      description: "See the draw and discard piles clearly on screen. Tap to draw from either pile with smooth animations and visual feedback.",
      color: "from-accent to-sunset-amber",
    },
  ];

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background */}
      <div 
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${golfHero})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-evening-navy/95 via-evening-navy/90 to-fairway-green/80" />
      </div>

      {/* Content */}
      <div className="relative z-10 p-4 md:p-8 pb-safe pt-20">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center gap-2 sm:gap-3 mb-6">
            <Button
              variant="ghost"
              onClick={() => {
                audio.playClick();
                navigate("/home");
              }}
              className="text-premium-cream hover:text-clubhouse-gold p-1 sm:p-2"
            >
              <ArrowLeft className="w-4 h-4 mr-1 sm:mr-2" />
              <span className="text-sm sm:text-base">Back to Home</span>
            </Button>
            <img 
              src={nineHoleLogo} 
              alt="Nine Hole" 
              className="w-12 h-12 sm:w-16 sm:h-16 object-contain" 
            />
          </div>

          {/* Header */}
          <div className="text-center space-y-4 mb-12">
            <h1 className="text-5xl md:text-6xl font-playfair font-bold elegant-text">
              Why 9-Hole is Different
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              The ultimate card golf experience designed for extended family and friends
            </p>
          </div>

          {/* Key Differentiators */}
          <div className="grid gap-6 mb-12">
            <Card className="glass-panel p-6 md:p-8 border-2 border-clubhouse-gold/30">
              <div className="flex flex-col md:flex-row items-start gap-4">
                <div className="p-3 rounded-full bg-gradient-to-br from-clubhouse-gold to-sunset-amber shadow-green-glow">
                  <Timer className="w-6 h-6 md:w-8 md:h-8 text-premium-cream" />
                </div>
                <div className="flex-1">
                  <h3 className="text-xl md:text-2xl font-playfair font-bold elegant-text mb-2">
                    45-Second Turn Timer with Autoplay
                  </h3>
                  <p className="text-muted-foreground text-base md:text-lg leading-relaxed">
                    Every turn is timed to keep the game moving! Watch the countdown with visual warnings at 10 seconds. 
                    Enable autoplay mode and AI will make smart moves for you when the timer expires - perfect for 
                    busy moments when you can't focus on your turn. Never worry about slowing down the game!
                  </p>
                </div>
              </div>
            </Card>

            <Card className="glass-panel p-6 md:p-8 border-2 border-fairway-green/30">
              <div className="flex flex-col md:flex-row items-start gap-4">
                <div className="p-3 rounded-full bg-gradient-to-br from-fairway-green to-accent shadow-green-glow">
                  <Pause className="w-6 h-6 md:w-8 md:h-8 text-premium-cream" />
                </div>
                <div className="flex-1">
                  <h3 className="text-xl md:text-2xl font-playfair font-bold elegant-text mb-2">
                    Pause & Save for Later
                  </h3>
                  <p className="text-muted-foreground text-base md:text-lg leading-relaxed">
                    Game hosts can pause multiplayer matches anytime, saving the complete game state for up to 7 days. 
                    Life happens - someone needs to leave? No problem! Just pause the game and resume exactly where you 
                    left off when everyone's ready. Perfect for longer gaming sessions across multiple days!
                  </p>
                </div>
              </div>
            </Card>
          </div>

          {/* Feature Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Card 
                  key={index} 
                  className="glass-panel p-4 md:p-6 hover:scale-105 transition-transform duration-300"
                >
                  <div className={`w-12 h-12 md:w-14 md:h-14 rounded-full bg-gradient-to-br ${feature.color} flex items-center justify-center mb-3 md:mb-4 shadow-green-glow`}>
                    <Icon className="w-6 h-6 md:w-7 md:h-7 text-premium-cream" />
                  </div>
                  <h3 className="text-lg md:text-xl font-playfair font-bold elegant-text mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {feature.description}
                  </p>
                </Card>
              );
            })}
          </div>

          {/* Call to Action */}
          <div className="mt-12 text-center">
            <Card className="glass-panel p-8 max-w-2xl mx-auto border-2 border-clubhouse-gold/50">
              <h2 className="text-3xl font-playfair font-bold elegant-text mb-4">
                Ready to Experience the Difference?
              </h2>
              <p className="text-muted-foreground text-lg mb-6">
                Join thousands of players enjoying the most feature-rich card golf experience available.
              </p>
              <Button
                onClick={() => {
                  audio.playSuccess();
                  navigate("/home");
                }}
                className="btn-premium h-14 text-lg px-8"
              >
                Start Playing Now
              </Button>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Features;
