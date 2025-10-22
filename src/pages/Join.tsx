// @ts-nocheck - Database types regenerating
import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAudio } from "@/hooks/useAudio";
import { cn } from "@/lib/utils";

const Join = () => {
  const [searchParams] = useSearchParams();
  const [digits, setDigits] = useState<string[]>(["", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const audio = useAudio();
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Auto-populate code from URL parameter
  useEffect(() => {
    const code = searchParams.get("code");
    if (code) {
      const cleanCode = code.replace(/\D/g, '').slice(0, 5);
      const newDigits = cleanCode.padEnd(5, '').split('');
      setDigits(newDigits);
      
      toast({
        title: "Game Code Loaded!",
        description: "Click Join Game to enter the match",
      });
      
      // Focus last filled digit or first empty
      const focusIndex = cleanCode.length < 5 ? cleanCode.length : 4;
      setTimeout(() => inputRefs.current[focusIndex]?.focus(), 100);
    }
  }, [searchParams, toast]);

  const handleDigitChange = (index: number, value: string) => {
    audio.playClick();
    
    // Only allow digits
    const digit = value.replace(/\D/g, '').slice(-1);
    
    const newDigits = [...digits];
    newDigits[index] = digit;
    setDigits(newDigits);
    
    // Auto-focus next input
    if (digit && index < 4) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      // Move to previous input on backspace if current is empty
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 4) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    audio.playClick();
    
    const pastedText = e.clipboardData.getData('text');
    const cleanCode = pastedText.replace(/\D/g, '').slice(0, 5);
    const newDigits = cleanCode.padEnd(5, '').split('');
    setDigits(newDigits);
    
    // Focus last filled digit or first empty
    const focusIndex = cleanCode.length < 5 ? cleanCode.length : 4;
    inputRefs.current[focusIndex]?.focus();
  };

  const handleJoin = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setLoading(true);
    audio.playClick();

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/auth");
        return;
      }

      const code = digits.join('').trim();
      
      if (code.length !== 5) {
        throw new Error("Please enter a valid 5-digit game code");
      }

      // Use the secure join function with idempotency
      const { data: roomId, error } = await supabase.rpc('join_game_by_code', {
        _join_code: code
      });

      if (error) {
        audio.playError();
        if (error.message.includes('LOBBY_NOT_FOUND_OR_EXPIRED')) {
          throw new Error("This game code isn't active anymore");
        } else if (error.message.includes('LOBBY_FULL')) {
          throw new Error("This game is full (max 6 players)");
        } else if (error.message.includes('LOBBY_NOT_OPEN')) {
          throw new Error("This game has already started");
        }
        throw error;
      }

      audio.playSuccess();
      toast({
        title: "Joined!",
        description: "Entering game lobby...",
      });

      // Navigate to game
      navigate(`/multiplayer/game/${roomId}`);
    } catch (error: any) {
      audio.playError();
      if (import.meta.env.DEV) {
        console.error("Error joining game:", error);
      }
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to join game. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const isComplete = digits.every(d => d.length === 1);

  return (
    <div className="min-h-screen p-4 bg-gradient-to-br from-evening-navy via-background to-fairway-green/20">
      <div className="max-w-md mx-auto pt-8 space-y-6">
        <Button
          variant="ghost"
          onClick={() => {
            audio.playClick();
            navigate("/home");
          }}
          className="mb-4 text-premium-cream hover:text-clubhouse-gold"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>

        <Card className="p-8 glass-panel space-y-6 animate-fade-in">
          <div className="text-center space-y-3">
            <h2 className="text-4xl font-playfair font-bold elegant-text">Join Game</h2>
            <p className="text-muted-foreground text-base">
              Enter the 5-digit game code
            </p>
          </div>

          <form onSubmit={handleJoin} className="space-y-6">
            {/* 5 Separate Digit Inputs */}
            <div className="flex justify-center gap-2 sm:gap-3">
              {digits.map((digit, index) => (
                <Input
                  key={index}
                  ref={(el) => (inputRefs.current[index] = el)}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleDigitChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onPaste={handlePaste}
                  className={cn(
                    "w-12 h-16 sm:w-14 sm:h-20 text-center text-3xl sm:text-4xl font-mono font-bold",
                    "bg-gradient-to-r from-clubhouse-gold/10 to-clubhouse-gold/5",
                    "border-2 transition-all duration-200",
                    digit 
                      ? "border-clubhouse-gold/50 bg-clubhouse-gold/10 text-clubhouse-gold" 
                      : "border-border/30 text-muted-foreground",
                    "focus:border-clubhouse-gold focus:ring-2 focus:ring-clubhouse-gold/20",
                    "hover:border-clubhouse-gold/40"
                  )}
                  autoFocus={index === 0}
                />
              ))}
            </div>

            <div className="text-center text-xs text-muted-foreground">
              Paste a 5-digit code to auto-fill
            </div>

            <Button
              type="submit"
              className="w-full h-16 text-xl btn-premium rounded-2xl transition-all duration-300 hover:scale-105 active:scale-95"
              disabled={loading || !isComplete}
            >
              {loading ? "Joining..." : "Join Game"}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};

export default Join;
