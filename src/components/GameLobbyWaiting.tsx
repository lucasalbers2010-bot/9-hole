import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, Copy, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAudio } from "@/hooks/useAudio";
import nineHoleLogo from "@/assets/vintage-logo.png";

interface GameLobbyWaitingProps {
  joinCode: string;
  currentPlayers: number;
  maxPlayers: number;
  totalRounds: number;
  players: Array<{ display_name?: string; email?: string }>;
  isHost: boolean;
  onStartGame?: () => void;
}

export const GameLobbyWaiting = ({
  joinCode,
  currentPlayers,
  maxPlayers,
  totalRounds,
  players,
  isHost,
  onStartGame,
}: GameLobbyWaitingProps) => {
  const { toast } = useToast();
  const audio = useAudio();
  const [copied, setCopied] = useState(false);

  const copyCode = () => {
    navigator.clipboard.writeText(joinCode);
    setCopied(true);
    audio.playClick();
    toast({
      title: "Copied!",
      description: "Game code copied to clipboard",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const canStart = currentPlayers >= 2 && currentPlayers === maxPlayers;
  const [isStarting, setIsStarting] = useState(false);

  // Play sound when new player joins
  useEffect(() => {
    if (currentPlayers > 1) {
      audio.playSuccess();
    }
  }, [currentPlayers]);

  // Auto-start when lobby is full (not host, wait for host's trigger)
  useEffect(() => {
    if (canStart && !isHost && !isStarting) {
      setIsStarting(true);
    }
  }, [canStart, isHost, isStarting]);

  return (
    <div className="min-h-screen p-4 bg-gradient-to-br from-evening-navy via-background to-fairway-green/20 flex items-center justify-center">
      <Card className="glass-panel p-8 max-w-2xl w-full space-y-8 animate-fade-in">
        {/* Logo */}
        <div className="flex justify-center">
          <img 
            src={nineHoleLogo} 
            alt="Nine Hole" 
            className="w-24 h-24 object-contain animate-scale-in" 
          />
        </div>

        {/* Title */}
        <div className="text-center space-y-2">
          <h2 className="text-4xl font-playfair font-bold elegant-text">Game Lobby</h2>
          <p className="text-muted-foreground">
            {canStart 
              ? "Ready to start!" 
              : `Waiting for ${maxPlayers - currentPlayers} more ${maxPlayers - currentPlayers === 1 ? 'player' : 'players'}...`
            }
          </p>
        </div>

        {/* Game Code Display */}
        <div className="space-y-3">
          <p className="text-sm text-center text-muted-foreground">Share this code with friends:</p>
          <div 
            onClick={copyCode}
            className="bg-gradient-to-r from-clubhouse-gold/20 to-clubhouse-gold/10 p-6 rounded-2xl border-2 border-clubhouse-gold/30 cursor-pointer hover:scale-105 transition-transform duration-300 active:scale-95"
          >
            <div className="flex items-center justify-center gap-4">
              <code className="text-6xl font-mono tracking-[0.3em] text-clubhouse-gold font-bold animate-pulse">
                {joinCode}
              </code>
              {copied ? (
                <Check className="w-8 h-8 text-green-500" />
              ) : (
                <Copy className="w-8 h-8 text-clubhouse-gold" />
              )}
            </div>
          </div>
        </div>

        {/* Game Info */}
        <div className="flex justify-center gap-6">
          <Badge variant="outline" className="text-lg px-4 py-2">
            <Users className="w-4 h-4 mr-2" />
            {currentPlayers}/{maxPlayers} Players
          </Badge>
          <Badge variant="outline" className="text-lg px-4 py-2">
            {totalRounds} Rounds
          </Badge>
        </div>

        {/* Players List */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold text-center elegant-text">Players</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {players.map((player, idx) => (
              <div 
                key={idx}
                className="glass-panel p-4 rounded-lg flex items-center gap-3 animate-fade-in"
                style={{ animationDelay: `${idx * 100}ms` }}
              >
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-clubhouse-gold to-clubhouse-gold/50 flex items-center justify-center text-white font-bold animate-pulse">
                  {(player.display_name || player.email || 'Player')[0].toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {player.display_name || player.email?.split('@')[0] || `Player ${idx + 1}`}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {idx === 0 ? 'Host' : 'Player'}
                  </p>
                </div>
              </div>
            ))}
            {/* Empty player slots */}
            {Array.from({ length: maxPlayers - currentPlayers }).map((_, idx) => (
              <div 
                key={`empty-${idx}`}
                className="glass-panel p-4 rounded-lg flex items-center gap-3 opacity-50"
              >
                <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                  <Users className="w-5 h-5 text-muted-foreground" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-muted-foreground">Waiting for player...</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        {isHost && canStart && onStartGame && (
          <div className="space-y-3">
            <Button 
              onClick={onStartGame}
              className="w-full h-14 text-xl btn-premium rounded-2xl transition-all duration-300 hover:scale-105 animate-pulse"
            >
              Start Game Now
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              All players ready • Tap to begin
            </p>
          </div>
        )}

        {!canStart && !isStarting && (
          <div className="text-center space-y-2">
            <div className="flex justify-center gap-2">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="w-2 h-2 bg-clubhouse-gold rounded-full animate-pulse"
                  style={{ animationDelay: `${i * 0.2}s` }}
                />
              ))}
            </div>
            <p className="text-sm text-muted-foreground">
              Waiting for {maxPlayers - currentPlayers} more {maxPlayers - currentPlayers === 1 ? 'player' : 'players'}...
            </p>
          </div>
        )}

        {isStarting && (
          <div className="text-center space-y-2 animate-fade-in">
            <div className="w-16 h-16 mx-auto rounded-full bg-clubhouse-gold/20 flex items-center justify-center animate-pulse">
              <div className="w-12 h-12 rounded-full bg-clubhouse-gold/40 flex items-center justify-center">
                <div className="w-8 h-8 rounded-full bg-clubhouse-gold animate-pulse" />
              </div>
            </div>
            <p className="text-lg font-semibold text-clubhouse-gold">
              Game Starting...
            </p>
            <p className="text-sm text-muted-foreground">
              Get ready to play!
            </p>
          </div>
        )}
      </Card>
    </div>
  );
};
