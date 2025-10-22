// @ts-nocheck
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ArrowLeft, Star, Lock, Trophy, Heart, Home as HomeIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAudio } from "@/hooks/useAudio";
import doxyCharacter from "@/assets/doxy-character.png";
import doxyHomecoming from "@/assets/doxy-homecoming.png";
import journeyMap from "@/assets/journey-map.png";

const LEVELS = Array.from({ length: 20 }, (_, i) => ({
  level: i + 1,
  difficulty: i < 3 ? "Easy" : i < 7 ? "Medium" : i < 13 ? "Hard" : i < 18 ? "Very Hard" : "Expert",
  aiDifficulty: Math.min(Math.floor(i / 2) + 1, 10),
  stars: Math.min(Math.floor(i / 4) + 1, 5),
}));

const Journey = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const audio = useAudio();
  const [currentLevel, setCurrentLevel] = useState(1);
  const [showRoundSelection, setShowRoundSelection] = useState(false);
  const [selectedLevel, setSelectedLevel] = useState<number | null>(null);
  const [selectedRounds, setSelectedRounds] = useState(4);
  const [showVictory, setShowVictory] = useState(false);

  const handleLevelClick = (level: number) => {
    if (level > currentLevel) {
      toast({
        title: "Level Locked",
        description: `Complete level ${currentLevel} first!`,
      });
      return;
    }
    setSelectedLevel(level);
    setShowRoundSelection(true);
  };

  const startLevel = () => {
    audio.playCardShuffle();
    setShowRoundSelection(false);
    // Navigate to game with AI difficulty based on level
    navigate("/game");
  };

  const completeLevel = () => {
    if (selectedLevel === 20) {
      setShowVictory(true);
      audio.playSuccess();
    } else {
      setCurrentLevel(Math.max(currentLevel, (selectedLevel || 0) + 1));
      toast({
        title: "Level Complete!",
        description: "Birkin is getting closer to home!",
      });
    }
  };

  // Position levels along the winding path like in the map
  const getPathPosition = (index: number) => {
    // Positions that follow the winding S-curve path in the map
    // Bottom to top, winding left-right
    const positions = [
      { x: 10, y: 95 }, { x: 20, y: 90 }, { x: 30, y: 88 }, { x: 40, y: 85 },
      { x: 50, y: 80 }, { x: 60, y: 77 }, { x: 70, y: 75 }, { x: 75, y: 70 },
      { x: 72, y: 65 }, { x: 65, y: 62 }, { x: 55, y: 58 }, { x: 45, y: 55 },
      { x: 35, y: 52 }, { x: 28, y: 47 }, { x: 35, y: 42 }, { x: 45, y: 38 },
      { x: 55, y: 35 }, { x: 65, y: 28 }, { x: 72, y: 22 }, { x: 75, y: 15 }
    ];
    return positions[index] || { x: 50, y: 50 };
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-b from-sky-300 via-sky-200 to-green-100 p-4 pb-safe">
      {/* Journey Map Background */}
      <div className="absolute inset-0 flex items-center justify-center overflow-hidden pointer-events-none">
        <img 
          src={journeyMap} 
          alt="Journey Map" 
          className="w-full h-full object-cover opacity-100"
        />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto space-y-6 pt-4">
        <Button
          variant="ghost"
          onClick={() => navigate("/home")}
          className="text-evening-navy hover:text-clubhouse-gold bg-premium-cream/90 hover:bg-premium-cream backdrop-blur"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>

        {/* Header */}
        <div className="text-center space-y-2 bg-premium-cream/90 backdrop-blur rounded-2xl p-6 shadow-elegant">
          <div className="inline-flex items-center justify-center gap-3 mb-3">
            <img 
              src={doxyCharacter} 
              alt="Birkin the Doxy" 
              className="w-16 h-16 sm:w-20 sm:h-20 animate-bounce drop-shadow-lg"
            />
            <HomeIcon className="w-10 h-10 text-clubhouse-gold animate-pulse" />
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-playfair font-bold text-evening-navy">
            Birkin's Journey Home
          </h1>
          <p className="text-sm sm:text-base md:text-lg text-evening-navy/80 max-w-2xl mx-auto">
            Help Birkin the Doxy navigate through 20 challenging levels to find their way home!
          </p>
          <Badge className="text-base px-4 py-2 bg-clubhouse-gold text-evening-navy border-none">
            Level {currentLevel} / 20
          </Badge>
        </div>

        {/* Winding Path with Levels */}
        <Card className="bg-transparent border-none shadow-none p-6 relative" style={{ minHeight: '600px' }}>
          {/* Level Nodes positioned absolutely over the map */}
          <div className="relative w-full" style={{ height: '500px' }}>
            {LEVELS.map((levelData, index) => {
              const position = getPathPosition(index);
              const isUnlocked = levelData.level <= currentLevel;
              const isCurrent = levelData.level === currentLevel;
              const isComplete = levelData.level < currentLevel;
              const isHome = levelData.level === 20;

              return (
                <div
                  key={levelData.level}
                  className="absolute"
                  style={{
                    left: `${position.x}%`,
                    top: `${position.y}%`,
                    transform: 'translate(-50%, -50%)'
                  }}
                >
                  <button
                    onClick={() => handleLevelClick(levelData.level)}
                    disabled={!isUnlocked}
                    className={`
                      w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-full transition-all duration-300 relative
                      ${isCurrent 
                        ? 'bg-gradient-to-br from-vintage-tan to-vintage-accent shadow-vintage ring-4 ring-vintage-tan/50 scale-125 animate-pulse' 
                        : isComplete
                        ? 'bg-gradient-to-br from-vintage-green to-vintage-green-soft shadow-lg hover:scale-110'
                        : isUnlocked
                        ? 'bg-gradient-to-br from-vintage-beige to-vintage-tan shadow-vintage hover:scale-110'
                        : 'bg-muted/50 cursor-not-allowed opacity-40'
                      }
                    `}
                  >
                    {/* Level Number */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      {isHome ? (
                        <HomeIcon className="w-6 h-6 sm:w-7 sm:h-7 text-vintage-cream" />
                      ) : isComplete ? (
                        <Trophy className="w-5 h-5 sm:w-6 sm:h-6 text-vintage-cream" />
                      ) : !isUnlocked ? (
                        <Lock className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground" />
                      ) : (
                        <span className="text-sm sm:text-base md:text-lg font-bold text-vintage-green-dark">
                          {levelData.level}
                        </span>
                      )}
                    </div>

                    {/* Birkin on current level */}
                    {isCurrent && (
                      <img
                        src={doxyCharacter}
                        alt="Birkin"
                        className="absolute -top-10 sm:-top-12 left-1/2 -translate-x-1/2 w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 animate-bounce drop-shadow-lg"
                      />
                    )}
                  </button>

                  {/* Level info tooltip */}
                  {isUnlocked && (
                    <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 opacity-0 hover:opacity-100 transition-opacity pointer-events-none z-10 whitespace-nowrap">
                      <div className="bg-background/95 backdrop-blur px-3 py-1.5 rounded-lg shadow-elegant border border-vintage-green/50">
                        <p className="text-xs font-semibold text-vintage-cream">Level {levelData.level}</p>
                        <p className="text-xs text-vintage-tan">{levelData.difficulty}</p>
                        <div className="flex gap-0.5 justify-center mt-0.5">
                          {[...Array(levelData.stars)].map((_, i) => (
                            <Star
                              key={i}
                              className="w-2.5 h-2.5 fill-vintage-tan text-vintage-tan"
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Progress Message */}
          <div className="mt-4 text-center bg-background/80 backdrop-blur rounded-xl p-3">
            <p className="text-sm sm:text-base md:text-lg elegant-text">
              {currentLevel === 20 
                ? "🏠 You've reached home! Birkin is so happy!" 
                : `🐾 ${20 - currentLevel} levels until Birkin reaches home!`}
            </p>
          </div>
        </Card>

        {/* Motivational Card */}
        {currentLevel < 20 && (
          <Card className="glass-panel p-4 text-center border-vintage-green/50 bg-vintage-cream/90 backdrop-blur">
            <p className="text-base font-semibold text-vintage-green-dark flex items-center justify-center gap-2">
              <Heart className="w-5 h-5 text-red-500 fill-red-500 animate-pulse" />
              Keep going! Birkin is waiting at home!
              <Heart className="w-5 h-5 text-red-500 fill-red-500 animate-pulse" />
            </p>
          </Card>
        )}
      </div>

      {/* Round Selection Dialog */}
      <Dialog open={showRoundSelection} onOpenChange={setShowRoundSelection}>
        <DialogContent className="glass-panel max-w-md">
          <div className="space-y-6">
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-playfair font-bold elegant-text">
                Level {selectedLevel}
              </h2>
              <Badge variant="outline" className="text-base">
                {LEVELS[selectedLevel! - 1]?.difficulty}
              </Badge>
              <div className="flex justify-center gap-1 mt-2">
                {[...Array(LEVELS[selectedLevel! - 1]?.stars || 0)].map((_, i) => (
                  <Star key={i} className="w-5 h-5 fill-vintage-tan text-vintage-tan" />
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-center text-muted-foreground">
                Select number of rounds (4-9)
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[4, 5, 6, 7, 8, 9].map((num) => (
                  <Button
                    key={num}
                    variant={selectedRounds === num ? "default" : "outline"}
                    className={selectedRounds === num ? "btn-gold" : "glass-panel"}
                    onClick={() => setSelectedRounds(num)}
                  >
                    {num}
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                variant="ghost"
                onClick={() => setShowRoundSelection(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={startLevel}
                className="flex-1 btn-premium"
              >
                Start Level
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Victory Dialog */}
      <Dialog open={showVictory} onOpenChange={setShowVictory}>
        <DialogContent className="glass-panel max-w-2xl p-0 overflow-hidden">
          <div className="relative">
            {/* Homecoming Image */}
            <div className="relative w-full aspect-[4/3] overflow-hidden">
              <img
                src={doxyHomecoming}
                alt="Birkin's Homecoming"
                className="w-full h-full object-cover animate-scale-in"
              />
              {/* Confetti overlay */}
              <div className="absolute inset-0 flex items-center justify-center">
                {[...Array(30)].map((_, i) => (
                  <div
                    key={i}
                    className="absolute w-2 h-2 bg-clubhouse-gold rounded-full animate-fade-in"
                    style={{
                      left: `${Math.random() * 100}%`,
                      top: `${Math.random() * 100}%`,
                      animationDelay: `${Math.random() * 2}s`,
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Victory Text */}
            <div className="p-6 sm:p-8 space-y-4 text-center bg-gradient-to-t from-background to-transparent">
              <Trophy className="w-16 h-16 mx-auto text-clubhouse-gold animate-pulse" />
              <h2 className="text-3xl sm:text-4xl font-playfair font-bold elegant-text text-clubhouse-gold">
                Welcome Home, Birkin! 🏠
              </h2>
              <p className="text-lg text-premium-cream">
                You've completed all 20 levels of the journey!
              </p>
              <div className="flex items-center justify-center gap-2">
                <Heart className="w-8 h-8 text-red-500 fill-red-500 animate-pulse" />
                <Heart className="w-10 h-10 text-red-500 fill-red-500 animate-pulse delay-100" />
                <Heart className="w-8 h-8 text-red-500 fill-red-500 animate-pulse delay-200" />
              </div>
              <Button
                onClick={() => {
                  setShowVictory(false);
                  navigate("/home");
                }}
                className="btn-premium w-full sm:w-auto"
                size="lg"
              >
                Back to Home
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Journey;
