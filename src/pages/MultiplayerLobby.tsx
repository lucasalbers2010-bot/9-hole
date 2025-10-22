import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAudio } from "@/hooks/useAudio";
import { ArrowLeft, Users, Copy, Check, Share2, MessageSquare, Mail } from "lucide-react";
import nineHoleLogo from "@/assets/vintage-logo.png";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

const MultiplayerLobby = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const audio = useAudio();
  const [user, setUser] = useState<any>(null);
  const [gameRooms, setGameRooms] = useState<any[]>([]);
  const [joinCode, setJoinCode] = useState("");
  const [copied, setCopied] = useState(false);
  const [totalRounds, setTotalRounds] = useState(9);
  const [maxPlayers, setMaxPlayers] = useState(2);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [selectedGameId, setSelectedGameId] = useState("");

  useEffect(() => {
    // Get current user
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) {
        navigate("/auth");
        return;
      }
      setUser(user);
      loadGameRooms();
    });

    // Subscribe to game room changes
    const channel = supabase
      .channel("game_rooms_changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "game_rooms",
        },
        () => {
          loadGameRooms();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadGameRooms = async () => {
    const { data, error } = await supabase
      .from("game_rooms")
      .select(`
        *,
        game_players (*)
      `)
      .in("status", ["waiting", "active"])
      .order("created_at", { ascending: false });

    if (!error && data) {
      setGameRooms(data);
    }
  };

  const createGame = async () => {
    if (!user) return;

    audio.playClick();

    const { data: room, error: roomError } = await supabase
      .from("game_rooms")
      .insert({
        host_user_id: user.id,
        total_rounds: totalRounds,
        max_players: maxPlayers,
        status: "waiting",
      })
      .select()
      .single();

    if (roomError || !room) {
      audio.playError();
      toast({
        title: "Error",
        description: "Failed to create game room",
        variant: "destructive",
      });
      return;
    }

    // Add host as player 1
    const { error: playerError } = await supabase
      .from("game_players")
      .insert({
        game_room_id: room.id,
        user_id: user.id,
        player_position: 1,
        is_ready: true,
      });

    if (playerError) {
      audio.playError();
      toast({
        title: "Error",
        description: "Failed to join game",
        variant: "destructive",
      });
      return;
    }

    audio.playSuccess();
    toast({
      title: "Game Created!",
      description: "Share the game ID with your friend",
    });

    loadGameRooms();
  };

  const joinGame = async (gameRoomId: string) => {
    if (!user) return;

    audio.playClick();

    try {
      const { data: room } = await supabase
        .from("game_rooms")
        .select("join_code")
        .eq("id", gameRoomId)
        .single();

      if (!room?.join_code) {
        audio.playError();
        toast({
          title: "Game Not Found",
          description: "This game is no longer available",
          variant: "destructive",
        });
        return;
      }

      // Use secure RPC function
      const { data: joinedRoomId, error } = await supabase.rpc('join_game_by_code', {
        _join_code: room.join_code
      });

      if (error) {
        audio.playError();
        if (error.message.includes('LOBBY_FULL')) {
          toast({
            title: "Lobby Full",
            description: "This game already has the maximum number of players",
            variant: "destructive",
          });
        } else {
          toast({
            title: "Join Failed",
            description: "Unable to join this game",
            variant: "destructive",
          });
        }
        return;
      }

      audio.playSuccess();
      toast({
        title: "Joined!",
        description: "Entering lobby..."
      });
      navigate(`/multiplayer/game/${joinedRoomId}`);
    } catch (error) {
      audio.playError();
      toast({
        title: "Error",
        description: "Failed to join game",
        variant: "destructive",
      });
    }
  };

  const joinByCode = async () => {
    const code = joinCode.trim();
    if (!code || code.length !== 5) {
      toast({
        variant: "destructive",
        title: "Invalid Code",
        description: "Please enter a valid 5-digit game code",
      });
      return;
    }

    audio.playClick();

    try {
      const { data: roomId, error } = await supabase.rpc('join_game_by_code', {
        _join_code: code
      });

      if (error) {
        if (error.message.includes('LOBBY_NOT_FOUND_OR_EXPIRED')) {
          throw new Error("This game code isn't active anymore");
        } else if (error.message.includes('LOBBY_FULL')) {
          throw new Error("This game is full");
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

      navigate(`/multiplayer/game/${roomId}`);
    } catch (error: any) {
      audio.playError();
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to join game",
      });
    }
  };

  const copyGameCode = (joinCode: string) => {
    navigator.clipboard.writeText(joinCode);
    setCopied(true);
    audio.playClick();
    toast({
      title: "Copied!",
      description: "Game code copied to clipboard",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const deleteGameRoom = async (roomId: string) => {
    try {
      const { error } = await supabase.rpc('archive_game_room', {
        _room_id: roomId
      });

      if (error) throw error;

      audio.playSuccess();
      toast({
        title: "Game Deleted",
        description: "Game room has been removed",
      });
      loadGameRooms();
    } catch (error: any) {
      audio.playError();
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to delete game room",
      });
    }
  };

  const shareGame = async (joinCode: string) => {
    audio.playClick();
    
    const shareUrl = `${window.location.origin}/join?code=${joinCode}`;
    const shareText = `Join my 9-Hole Golf game! 🏌️‍♂️\n\nGame Code: ${joinCode}\n\nClick here to join: ${shareUrl}`;
    
    // Try native share API first (works on mobile devices)
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Join my 9-Hole game!",
          text: shareText,
        });
        return;
      } catch (err) {
        console.log("Share cancelled or not supported");
      }
    }
    
    // Fallback: Show custom share dialog
    setSelectedGameId(joinCode);
    setShareDialogOpen(true);
  };

  const shareViaSMS = (joinCode: string) => {
    const shareUrl = `${window.location.origin}/join?code=${joinCode}`;
    const shareText = `Join my 9-Hole Golf game! 🏌️‍♂️\n\nGame Code: ${joinCode}\n\nClick here to join: ${shareUrl}`;
    const smsBody = encodeURIComponent(shareText);
    
    // iOS uses & separator, Android uses ?
    const smsUrl = /iPhone|iPad|iPod/i.test(navigator.userAgent)
      ? `sms:&body=${smsBody}`
      : `sms:?body=${smsBody}`;
    
    window.open(smsUrl, '_self');
    setShareDialogOpen(false);
    audio.playClick();
  };

  const shareViaEmail = (joinCode: string) => {
    const shareUrl = `${window.location.origin}/join?code=${joinCode}`;
    const subject = encodeURIComponent("Join my 9-Hole Golf game!");
    const body = encodeURIComponent(`Join my 9-Hole Golf game! 🏌️‍♂️\n\nGame Code: ${joinCode}\n\nClick here to join: ${shareUrl}`);
    
    window.open(`mailto:?subject=${subject}&body=${body}`, '_self');
    setShareDialogOpen(false);
    audio.playClick();
  };

  const copyShareLink = (joinCode: string) => {
    const shareUrl = `${window.location.origin}/join?code=${joinCode}`;
    const shareText = `Join my 9-Hole Golf game! 🏌️‍♂️\n\nGame Code: ${joinCode}\n\nClick here to join: ${shareUrl}`;
    
    navigator.clipboard.writeText(shareText);
    setShareDialogOpen(false);
    audio.playClick();
    toast({
      title: "Copied!",
      description: "Game invite copied to clipboard",
    });
  };

  return (
    <div className="min-h-screen p-4 bg-gradient-to-br from-evening-navy via-background to-fairway-green/20 pb-safe">
      <div className="max-w-4xl mx-auto pt-4 space-y-4 md:space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="flex items-center gap-2 sm:gap-3">
            <Button
              variant="ghost"
              onClick={() => {
                audio.playClick();
                navigate("/home");
              }}
              className="text-premium-cream hover:text-clubhouse-gold p-1 sm:p-2"
            >
              <ArrowLeft className="w-4 h-4 mr-1 sm:mr-2" />
              <span className="text-sm sm:text-base">Back</span>
            </Button>
            <img 
              src={nineHoleLogo} 
              alt="Nine Hole" 
              className="w-12 h-12 sm:w-16 sm:h-16 object-contain" 
            />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold elegant-text">Multiplayer Lobby</h1>
          <div className="w-20 hidden sm:block" />
        </div>

        {/* Create Game Section */}
        <Card className="glass-panel p-4 md:p-6">
          <h2 className="text-xl md:text-2xl font-bold elegant-text mb-4">Create New Game</h2>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-muted-foreground mb-2 block">
                Number of Players
              </label>
              <div className="grid grid-cols-5 gap-2">
                {[2, 3, 4, 5, 6].map((num) => (
                  <Button
                    key={num}
                    variant={maxPlayers === num ? "default" : "outline"}
                    className={maxPlayers === num ? "btn-gold" : "glass-panel"}
                    onClick={() => {
                      audio.playClick();
                      setMaxPlayers(num);
                    }}
                  >
                    {num}
                  </Button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-sm text-muted-foreground mb-2 block">
                Number of Rounds
              </label>
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                {[3, 4, 5, 6, 7, 8, 9].map((num) => (
                  <Button
                    key={num}
                    variant={totalRounds === num ? "default" : "outline"}
                    className={totalRounds === num ? "btn-gold" : "glass-panel"}
                    onClick={() => {
                      audio.playClick();
                      setTotalRounds(num);
                    }}
                  >
                    {num}
                  </Button>
                ))}
              </div>
            </div>
            <Button onClick={createGame} className="btn-premium w-full">
              <Users className="w-4 h-4 mr-2" />
              Create Game Room
            </Button>
          </div>
        </Card>

        {/* Join by Code */}
        <Card className="glass-panel p-4 md:p-6">
          <h2 className="text-xl md:text-2xl font-bold elegant-text mb-4">Join by Game Code</h2>
          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              type="text"
              placeholder="Enter 5-digit code"
              value={joinCode}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, '').slice(0, 5);
                setJoinCode(value);
              }}
              maxLength={5}
              className="bg-input/50 border-border/50 flex-1 text-center text-2xl tracking-widest font-mono"
            />
            <Button 
              onClick={joinByCode} 
              className="btn-gold whitespace-nowrap"
              disabled={joinCode.length !== 5}
            >
              Join Game
            </Button>
          </div>
        </Card>

        {/* Available Games */}
        <Card className="glass-panel p-4 md:p-6">
          <h2 className="text-xl md:text-2xl font-bold elegant-text mb-4">Your Games</h2>
          <div className="space-y-3">
            {gameRooms.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No active games. Create one to get started!
              </p>
            ) : (
              gameRooms.map((room) => {
                const isHost = room.host_user_id === user?.id;
                const playerCount = room.game_players?.length || 0;
                const maxPlayers = room.max_players || 2;
                const canJoin = playerCount < maxPlayers && !isHost;
                const joinCode = room.join_code || '00000';

                return (
                  <div
                    key={room.id}
                    className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 glass-panel rounded-lg gap-3 animate-fade-in"
                  >
                    <div className="flex-1 w-full sm:w-auto">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <Badge variant={room.status === "waiting" ? "secondary" : "default"}>
                          {room.status}
                        </Badge>
                        {isHost && (
                          <Badge variant="outline" className="text-vintage-tan border-vintage-tan/40">
                            Host
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">
                        {playerCount}/{maxPlayers} Players • {room.total_rounds} Rounds
                      </p>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-2 bg-gradient-to-r from-clubhouse-gold/10 to-clubhouse-gold/5 px-3 py-2 rounded-lg border border-clubhouse-gold/20">
                          <code className="text-2xl font-mono tracking-widest text-clubhouse-gold font-bold">
                            {joinCode}
                          </code>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyGameCode(joinCode)}
                            className="h-6 w-6 p-0 hover:bg-clubhouse-gold/20"
                            title="Copy Game Code"
                          >
                            {copied ? (
                              <Check className="w-4 h-4 text-green-500" />
                            ) : (
                              <Copy className="w-4 h-4 text-clubhouse-gold" />
                            )}
                          </Button>
                        </div>
                        {isHost && playerCount < maxPlayers && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => shareGame(joinCode)}
                            className="h-8 w-8 p-0"
                            title="Share Game"
                          >
                            <Share2 className="w-4 h-4 text-brand-cyan" />
                          </Button>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2 self-end sm:self-auto">
                      {canJoin && (
                        <Button
                          onClick={() => joinGame(room.id)}
                          className="btn-gold"
                          size="sm"
                        >
                          Join
                        </Button>
                      )}
                      {isHost && room.status === "active" && (
                        <Button
                          onClick={() => navigate(`/multiplayer/game/${room.id}`)}
                          className="btn-premium"
                          size="sm"
                        >
                          Resume
                        </Button>
                      )}
                      {isHost && room.status === "waiting" && playerCount >= maxPlayers && (
                        <Button
                          onClick={() => navigate(`/multiplayer/game/${room.id}`)}
                          className="btn-premium"
                          size="sm"
                        >
                          Start
                        </Button>
                      )}
                      {isHost && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            if (confirm("Are you sure you want to delete this game?")) {
                              deleteGameRoom(room.id);
                            }
                          }}
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                          title="Delete Game"
                        >
                          Delete
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        {/* Share Dialog */}
        <Dialog open={shareDialogOpen} onOpenChange={setShareDialogOpen}>
          <DialogContent className="sm:max-w-md glass-panel">
            <DialogHeader>
              <DialogTitle className="text-xl font-playfair elegant-text">
                Share Game
              </DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Choose how you'd like to share this game
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 mt-4">
              <Button
                onClick={() => shareViaSMS(selectedGameId)}
                className="w-full btn-premium flex items-center justify-center gap-3"
              >
                <MessageSquare className="w-5 h-5" />
                Share via Text/iMessage
              </Button>
              <Button
                onClick={() => shareViaEmail(selectedGameId)}
                variant="outline"
                className="w-full glass-panel flex items-center justify-center gap-3"
              >
                <Mail className="w-5 h-5" />
                Share via Email
              </Button>
              <Button
                onClick={() => copyShareLink(selectedGameId)}
                variant="outline"
                className="w-full glass-panel flex items-center justify-center gap-3"
              >
                <Copy className="w-5 h-5" />
                Copy Link
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default MultiplayerLobby;
