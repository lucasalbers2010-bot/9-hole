import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, ArrowRight, Sparkles, X } from "lucide-react";
import { useAudio } from "@/hooks/useAudio";
import nineHoleLogo from "@/assets/vintage-logo.png";

const DEMO_STEPS = [
  {
    id: "welcome",
    title: "Welcome to Play Nine!",
    description: "Play Nine is a golf-themed card game where each hand is a hole and each turn is a shot. Your goal: get the LOWEST score over 9 holes!",
  },
  {
    id: "setup",
    title: "Teeing Off - Initial Setup",
    description: "Each player gets 8 cards arranged face-down in 2 rows of 4. To start, ALL players flip ANY 2 cards face-up. This is your tee shot - the only time you flip 2 cards at once!",
  },
  {
    id: "turns",
    title: "Your Turn - Draw a Card",
    description: "On your turn: Draw from the DECK or take from the DISCARD pile. If you draw from the deck, you have 2 options. If you take from discard, you MUST replace a card with it.",
  },
  {
    id: "replace",
    title: "Option 1: Replace a Card",
    description: "You can REPLACE any face-up OR face-down card with your drawn card, then discard the replaced card. This works for both deck draws and discard pile takes.",
  },
  {
    id: "flip",
    title: "Option 2: Discard & Flip (Deck Only)",
    description: "If you drew from the DECK (not discard), you can discard that card and then FLIP one of your face-down cards. Don't forget to flip a card if you choose this option!",
  },
  {
    id: "special",
    title: "Special Cards & Values",
    description: "Cards 0-12 = face value strokes. Card 0 is 'Mulligan' (0 strokes). Card -5 is 'Hole-in-One' (subtracts 5 strokes). Card 12 is 'Out of Bounds' (12 strokes).",
  },
  {
    id: "scoring",
    title: "Shaving Off Strokes!",
    description: "Matching cards in a COLUMN (top & bottom) = 0 strokes! Exception: Matching -5 cards still count as -5 each (-10 total). Get bonuses for multiple matching columns!",
  },
  {
    id: "bonuses",
    title: "Special Bonuses",
    description: "2 matching columns (4 cards) = -10 bonus! 3 matching columns (6 cards) = -15 bonus! 4 matching columns (8 cards) = -20 bonus! Four -5 cards = extra -10 bonus (-30 total)!",
  },
  {
    id: "ending",
    title: "Putting Out - Final Card",
    description: "When you have 1 card left, you can SKIP your turn to 'line up your putt.' When ANY player reveals their last card, ALL other players get ONE final turn, then score!",
  },
  {
    id: "ready",
    title: "You're Ready to Play!",
    description: "Each hand is a hole. Play 9 holes total. Add up scores after each hole. Lowest total score after 9 holes wins! May the best golfer win! ⛳",
  },
];

const Demo = () => {
  const [step, setStep] = useState(0);
  const navigate = useNavigate();
  const audio = useAudio();

  const currentStep = DEMO_STEPS[step];
  const isLastStep = step === DEMO_STEPS.length - 1;

  const handleNext = () => {
    audio.playClick();
    if (isLastStep) {
      audio.playSuccess();
      navigate("/game");
    } else {
      setStep(step + 1);
    }
  };

  const handleSkip = () => {
    audio.playClick();
    navigate("/game");
  };

  return (
    <div className="min-h-screen p-4 bg-gradient-to-br from-evening-navy via-background to-fairway-green/20">
      <div className="max-w-md mx-auto pt-8 space-y-6">
        <div className="flex items-center justify-center mb-4">
          <img 
            src={nineHoleLogo} 
            alt="Nine Hole" 
            className="w-12 h-12 sm:w-14 sm:h-14 object-contain" 
          />
        </div>

        <Card className="p-8 glass-panel space-y-6 min-h-[450px] flex flex-col justify-between">
          <div className="space-y-6">
            <div className="text-center space-y-3">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-fairway-green to-accent shadow-green-glow mb-4">
                <Sparkles className="w-10 h-10 text-premium-cream" />
              </div>
              <h2 className="text-4xl font-playfair font-bold elegant-text">{currentStep.title}</h2>
            </div>

            <p className="text-center text-lg text-muted-foreground leading-relaxed px-2">
              {currentStep.description}
            </p>

            {/* Visual representation based on step */}
            <div className="flex justify-center py-6">
              {step === 1 && (
                <div className="grid grid-cols-4 gap-2">
                  {[...Array(8)].map((_, i) => (
                    <div
                      key={i}
                      className={`w-12 h-16 bg-gradient-to-br from-fairway-green to-accent rounded-lg shadow-green-glow ${
                        i < 2 ? 'ring-2 ring-clubhouse-gold' : ''
                      }`}
                    />
                  ))}
                </div>
              )}
              {step === 6 && (
                <div className="text-center space-y-2">
                  <div className="text-5xl">📊</div>
                  <p className="text-xs text-muted-foreground">Matching columns = 0 points!</p>
                </div>
              )}
              {step === 7 && (
                <div className="text-center space-y-2">
                  <div className="text-5xl">🎁</div>
                  <p className="text-xs text-muted-foreground">Bonuses for multiple matches!</p>
                </div>
              )}
              {step === 9 && (
                <div className="text-7xl">🏌️⛳</div>
              )}
            </div>
          </div>

          {/* Progress dots */}
          <div className="space-y-6">
            <div className="flex justify-center gap-2">
              {DEMO_STEPS.map((_, i) => (
                <div
                  key={i}
                  className={`h-2 rounded-full transition-all ${
                    i === step
                      ? "w-8 bg-clubhouse-gold"
                      : i < step
                      ? "w-2 bg-clubhouse-gold/50"
                      : "w-2 bg-muted"
                  }`}
                />
              ))}
            </div>

            <Button
              onClick={handleNext}
              className="w-full h-16 text-xl btn-premium rounded-2xl"
            >
              {isLastStep ? "Start Playing!" : "Next"}
              <ArrowRight className="w-6 h-6 ml-2" />
            </Button>

            <Button
              onClick={handleSkip}
              variant="outline"
              className="w-full h-14 text-lg border-clubhouse-gold/50 text-clubhouse-gold hover:bg-clubhouse-gold/10 hover:border-clubhouse-gold rounded-2xl"
            >
              <X className="w-5 h-5 mr-2" />
              Skip the Demo
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Demo;
