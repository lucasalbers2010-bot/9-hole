// @ts-nocheck
import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Trophy, Timer, Settings, Volume2, VolumeX, Music, AlertCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { NineHoleCard } from "@/components/NineHoleCard";
import { GameLobbyWaiting } from "@/components/GameLobbyWaiting";
import nineHoleLogo from "@/assets/vintage-logo.png";
import victoryDog from "@/assets/victory-dog.jpg";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { cardPreloader } from "@/utils/cardPreloader";
import { ConnectionQualityIndicator } from "@/components/ConnectionQualityIndicator";
import { useUnifiedMultiplayer } from "@/hooks/useUnifiedMultiplayer";
import { MultiplayerTimeline } from "@/components/dev/MultiplayerTimeline";

// CANONICAL SOLO ENGINE IMPORTS
import { GameplayEngine } from "@/utils/GameplayEngine";
import type { GameCard } from "@/utils/gameConstants";
import { GAME_ANIMATIONS, GAME_RULES } from "@/utils/gameConstants";
import { useAudio } from "@/hooks/useAudio";
import { useHaptics } from "@/hooks/useHaptics";
import { validateGameState } from "@/utils/gameStateValidation";

const TURN_TIME_LIMIT = 45; // seconds

const MultiplayerGame = () => {
  const { gameId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const audio = useAudio();
  const haptics = useHaptics();
  
  // NETWORKING/SYNC STATE
  const [user, setUser] = useState<any>(null);
  const [gameRoom, setGameRoom] = useState<any>(null);
  const [gamePlayers, setGamePlayers] = useState<any[]>([]);
  const [myPlayerPosition, setMyPlayerPosition] = useState<number | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(TURN_TIME_LIMIT);
  
  // NO LOCAL gameState - USE ONLY syncedState from UnifiedMultiplayer
  
  // LOCAL GAMEPLAY STATE (mirrors Solo)
  const [drawnCard, setDrawnCard] = useState<GameCard | null>(null);
  const [selectedCardIndex, setSelectedCardIndex] = useState<number | null>(null);
  const [pendingPenaltyFlip, setPendingPenaltyFlip] = useState<boolean>(false);
  const [discardSelected, setDiscardSelected] = useState(false);
  
  // UI STATE
  const [loadingStep, setLoadingStep] = useState<string>("Initializing...");
  const [loadingFailed, setLoadingFailed] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [localMusicEnabled, setLocalMusicEnabled] = useState(audio.settings.music_enabled);
  const [localSoundsEnabled, setLocalSoundsEnabled] = useState(audio.settings.sounds_enabled);
  const [localMusicVolume, setLocalMusicVolume] = useState(audio.settings.music_volume);
  const [localSoundVolume, setLocalSoundVolume] = useState(audio.settings.sound_volume);
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const loadingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const initializingRef = useRef(false);

  // Unified Multiplayer Engine Hook (SINGLE SOURCE OF TRUTH)
  const {
    gameState: syncedState,
    isReady: engineReady,
    readinessFlags: engineFlags,
    submitAction,
    connectionQuality,
    connectionReady,
    engineInteractive,
    forceResync,
  } = useUnifiedMultiplayer({
    gameId: gameId || "",
    userId: user?.id,
    playerPosition: myPlayerPosition || undefined,
  });
  
  // Alias for readability (gameState = syncedState from engine)
  const gameState = syncedState;

  // ============= NETWORKING/SYNC FUNCTIONS =============
  
  const loadGame = async () => {
    setLoadingStep("Loading game data...");
    const { data, error } = await supabase
      .from("game_rooms")
      .select("*")
      .eq("id", gameId)
      .maybeSingle();

    if (error || !data) {
      if (import.meta.env.DEV) {
        console.error("❌ Failed to load game room:", error);
      }
      setLoadingStep("Error loading game");
      setLoadingFailed(true);
      return;
    }

    setGameRoom(data);
    setLoadingStep("Game loaded ✓");
  };

  const loadPlayers = async (userIdOverride?: string) => {
    const { data, error } = await supabase
      .from("game_players")
      .select("*")
      .eq("game_room_id", gameId)
      .order("player_position", { ascending: true });

    const uid = userIdOverride ?? user?.id;

    if (error) {
      if (import.meta.env.DEV) {
        console.error("❌ Failed to load players:", error);
      }
      return;
    }

    if (data && data.length > 0) {
      setGamePlayers(data);
      setLoadingStep("Players loaded ✓");
      if (uid) {
        const myPlayer = data.find((p) => p.user_id === uid);
        if (myPlayer) {
          setMyPlayerPosition(myPlayer.player_position);
        }
      }
    }
  };

  // NO LONGER NEEDED: Game state is now initialized server-side via start_game_v2 RPC
  // Engine hydrates from snapshot automatically on connect

  // ============= GAMEPLAY HANDLERS (SOLO ENGINE LOGIC) =============
  
  const getNextPlayer = (current: number): number => {
    const playerCount = gameState?.players_data?.length || 2;
    const nextPos = current + 1;
    return nextPos > playerCount ? 1 : nextPos;
  };

  const handleCardClick = async (index: number) => {
    // READY GATE: Block all input until fully ready (engineReady is the SINGLE source of truth)
    if (!engineInteractive) {
      if (import.meta.env.DEV) {
        console.log('🔒 Engine not interactive yet', engineFlags);
      }
      return;
    }
    
    if (!gameState || !myPlayerPosition) return;
    if (gameRoom?.status !== "active") return;

    const myPlayerData = gameState.players_data.find((p: any) => p.position === myPlayerPosition);
    if (!myPlayerData) return;
    const myCards = myPlayerData.cards;

    // SETUP PHASE (ORDERED SEQUENCE: P1 → P2)
    if (gameState.game_phase === "setup") {
      const setupStage = gameState.setup_stage || 'P1_FLIPS';
      
      // Check if it's this player's turn to flip
      if (setupStage === 'P1_FLIPS' && myPlayerPosition !== 1) {
        toast({
          title: "Player 1 is Setting Up",
          description: "Waiting for Player 1 to flip 2 cards...",
        });
        return;
      }
      
      if (setupStage === 'P2_FLIPS' && myPlayerPosition !== 2) {
        toast({
          title: "Player 2 is Setting Up", 
          description: "Waiting for Player 2 to flip 2 cards...",
        });
        return;
      }
      
      // CLIENT-SIDE GATING: Check if already at 2/2
      const currentFlipCount = myPlayerData.cards_flipped_count || 0;
      if (currentFlipCount >= 2) {
        const waitingFor = setupStage === 'P1_FLIPS' ? 'Player 2' : 'game to start';
        toast({
          title: "Setup Complete",
          description: `Waiting for ${waitingFor}...`,
        });
        return;
      }
      
      if (myCards[index].revealed) {
        if (import.meta.env.DEV) console.log('Card already revealed');
        return;
      }
      
      audio.playCardFlip();
      haptics.impact('light');
      
      const newCards = [...myCards];
      newCards[index] = { ...newCards[index], revealed: true, animating: 'flip' as const };
      
      // Optimistic update
      const newPlayersDataOptimistic = gameState.players_data.map((p: any) =>
        p.position === myPlayerPosition ? { ...p, cards: newCards } : p
      );
      setGameState((prev: any) => ({ ...prev, players_data: newPlayersDataOptimistic }));
      
      // Clear animation after EXACT SOLO TIMING
      requestAnimationFrame(() => {
        setTimeout(() => {
          const clearedCards = newCards.map((card, i) => 
            i === index ? { ...card, animating: null } : card
          );
          const newPlayersDataCleared = gameState.players_data.map((p: any) =>
            p.position === myPlayerPosition ? { ...p, cards: clearedCards } : p
          );
          setGameState((prev: any) => ({ ...prev, players_data: newPlayersDataCleared }));
        }, GAME_ANIMATIONS.cardFlip.duration);
      });
      
      const newFlippedCount = currentFlipCount + 1;
      
      const newPlayersData = gameState.players_data.map((p: any) =>
        p.position === myPlayerPosition 
          ? { ...p, cards: newCards.map(c => ({ ...c, animating: null })), cards_flipped_count: newFlippedCount } 
          : p
      );
      
      const allReady = newPlayersData.every((p: any) => (p.cards_flipped_count || 0) >= GAME_RULES.initialFlipCount);
      const nextPhase = allReady ? "playing" : "setup";
      const nextPlayer = newFlippedCount >= GAME_RULES.initialFlipCount ? getNextPlayer(myPlayerPosition) : myPlayerPosition;
      
      // SERVER-SIDE CALL via Unified Engine with authoritative validation
      try {
        const current = syncedState || gameState;
        await submitAction(
          'setup_flip',
          () => {}, // optimistic already applied above
          () => {
            // rollback optimistic update on rejection
            setGameState((prev: any) => ({ ...prev, players_data: gameState.players_data }));
          },
          {
            players_data: newPlayersData,
            deck: current.deck,
            discard_pile: current.discard_pile,
            current_player: nextPlayer,
            game_phase: nextPhase,
            card_index: index,
          }
        );
      } catch (err) {
        if (import.meta.env.DEV) console.error('setup_flip failed', err);
        // Avoid user-facing toast for transient issues; engine will recover
        await loadGameState();
      }
      
      return;
    }

    if (gameState.current_player !== myPlayerPosition) return;

    // PENALTY FLIP MODE (SOLO ENGINE LOGIC)
    if (pendingPenaltyFlip && !myCards[index].revealed) {
      audio.playCardFlip();
      haptics.impact('light');
      
      const newCards = [...myCards];
      newCards[index] = { ...newCards[index], revealed: true, animating: 'flip' as const };
      
      const newPlayersDataOptimistic = gameState.players_data.map((p: any) =>
        p.position === myPlayerPosition ? { ...p, cards: newCards } : p
      );
      setGameState((prev: any) => ({ ...prev, players_data: newPlayersDataOptimistic }));

      setTimeout(() => {
        const clearedCards = newCards.map((card, i) => 
          i === index ? { ...card, animating: null } : card
        );
        const newPlayersDataCleared = gameState.players_data.map((p: any) =>
          p.position === myPlayerPosition ? { ...p, cards: clearedCards } : p
        );
        setGameState((prev: any) => ({ ...prev, players_data: newPlayersDataCleared }));
        
        setPendingPenaltyFlip(false);
        setDrawnCard(null);
      }, GAME_ANIMATIONS.cardFlip.duration);

      const newPlayersData = gameState.players_data.map((p: any) =>
        p.position === myPlayerPosition ? { ...p, cards: newCards.map(c => ({ ...c, animating: null })) } : p
      );

      const nextPlayer = getNextPlayer(myPlayerPosition);

      const validated = validateGameState({
        playersData: newPlayersData,
        discardPile: gameState.discard_pile,
      });

      // UNIFIED ENGINE: penalty_flip action
      setTimeout(async () => {
        try {
          const current = syncedState || gameState;
          await submitAction(
            'penalty_flip',
            () => {}, // optimistic already applied
            () => {
              // rollback on rejection
              setGameState((prev: any) => ({ ...prev, players_data: gameState.players_data }));
            },
            {
              players_data: validated.playersData,
              deck: current.deck,
              discard_pile: validated.discardPile,
              current_player: nextPlayer,
              card_index: index,
            }
          );
        } catch (err) {
          if (import.meta.env.DEV) console.error('penalty_flip failed', err);
          await loadGameState();
        }
      }, GAME_ANIMATIONS.turnAdvance.delay);

      return;
    }

    // CARD REPLACEMENT (SOLO ENGINE LOGIC)
    if (gameState.game_phase === "playing" && drawnCard && !pendingPenaltyFlip) {
      // TURN VALIDATION: Only current player can act
      if (gameState.current_player !== myPlayerPosition) {
        toast({
          title: "Not Your Turn",
          description: "Please wait for your turn",
        });
        return;
      }
      
      if (!GameplayEngine.canReplaceCard(myCards, index, drawnCard)) {
        return;
      }
      
      audio.playCardPlace();
      haptics.impact('medium');
      
      const newCards = [...myCards];
      const replacedCard = newCards[index];
      newCards[index] = { ...drawnCard, revealed: true };
      
      const newPlayersData = gameState.players_data.map((p: any) =>
        p.position === myPlayerPosition ? { ...p, cards: newCards } : p
      );
      
      const newDiscardPile = [replacedCard, ...gameState.discard_pile];
      
      setGameState((prev: any) => ({
        ...prev,
        players_data: newPlayersData,
        discard_pile: newDiscardPile,
      }));
      
      setDrawnCard(null);
      setSelectedCardIndex(null);
      setDiscardSelected(false);

      const validated = validateGameState({
        playersData: newPlayersData,
        discardPile: newDiscardPile,
      });

      const shouldEnd = GameplayEngine.shouldEndRound(newCards);
      const nextPlayer = getNextPlayer(myPlayerPosition);

      // UNIFIED ENGINE: replace_card action
      const delay = shouldEnd ? GAME_ANIMATIONS.endRound.delay : GAME_ANIMATIONS.turnAdvance.delay;
      
      setTimeout(async () => {
        try {
          const current = syncedState || gameState;
          await submitAction(
            'replace_card',
            () => {}, // optimistic already applied
            () => {
              // rollback on rejection
              setGameState((prev: any) => ({
                ...prev,
                players_data: gameState.players_data,
                discard_pile: gameState.discard_pile,
              }));
              setDrawnCard(drawnCard); // restore drawn card
            },
            {
              players_data: validated.playersData,
              deck: current.deck,
              discard_pile: validated.discardPile,
              current_player: nextPlayer,
              card_index: index,
            }
          );
          audio.playYourTurn();
        } catch (err) {
          if (import.meta.env.DEV) console.error('replace_card failed', err);
          await loadGameState();
        }
      }, delay);
    }
  };

  const handleDrawCard = async () => {
    if (!engineInteractive) return;
    
    if (!gameState || !myPlayerPosition) return;
    if (gameState.game_phase !== 'playing') return;
    if (drawnCard) return;
    if (gameState.deck.length === 0) return;
    
    // TURN VALIDATION: Only current player can draw
    if (gameState.current_player !== myPlayerPosition) {
      toast({
        title: "Not Your Turn",
        description: "Please wait for your turn",
      });
      return;
    }
    
    // Cancel discard selection if switching to deck
    if (discardSelected && drawnCard) {
      audio.playClick();
      haptics.impact('light');
      const newDiscardPile = [drawnCard, ...gameState.discard_pile];
      setGameState((prev: any) => ({
        ...prev,
        discard_pile: newDiscardPile,
      }));
      setDrawnCard(null);
      setDiscardSelected(false);
      
      setTimeout(() => {
        if (gameState.deck.length > 0) {
          audio.playCardFlip();
          const card = { ...gameState.deck[0], animating: 'draw' as const };
          setDrawnCard(card);
          setGameState((prev: any) => ({
            ...prev,
            deck: prev.deck.slice(1),
          }));
          
          requestAnimationFrame(() => {
            setTimeout(() => {
              setDrawnCard((prev) => prev ? { ...prev, animating: null } : null);
            }, GAME_ANIMATIONS.cardDraw.duration);
          });
        }
      }, 150);
      return;
    }
    
    audio.playCardFlip();
    const card = { ...gameState.deck[0], animating: 'draw' as const };
    
    setDrawnCard(card);
    const newDeck = gameState.deck.slice(1);
    setGameState((prev: any) => ({
      ...prev,
      deck: newDeck,
    }));
    
    requestAnimationFrame(() => {
      setTimeout(() => {
        setDrawnCard((prev) => prev ? { ...prev, animating: null } : null);
      }, GAME_ANIMATIONS.cardDraw.duration);
    });
    
    // UNIFIED ENGINE: Persist draw_card action to server
    try {
      const current = syncedState || gameState;
      await submitAction(
        'draw_card',
        () => {}, // optimistic already applied
        () => {
          // rollback on rejection
          setGameState((prev: any) => ({
            ...prev,
            deck: gameState.deck,
          }));
          setDrawnCard(null);
        },
        {
          players_data: current.players_data,
          deck: newDeck,
          discard_pile: current.discard_pile,
          current_player: myPlayerPosition,
        }
      );
    } catch (err) {
      if (import.meta.env.DEV) console.error('draw_card failed', err);
      // Silently recover; engine will handle reconnect
    }
  };

  const handleDiscardClick = async () => {
    if (!engineInteractive) return;
    
    if (!gameState || !myPlayerPosition) return;
    if (gameState.game_phase !== 'playing') return;
    if (gameState.discard_pile.length === 0) return;
    
    // TURN VALIDATION: Only current player can select discard
    if (gameState.current_player !== myPlayerPosition) {
      toast({
        title: "Not Your Turn",
        description: "Please wait for your turn",
      });
      return;
    }
    
    if (discardSelected) {
      audio.playClick();
      haptics.impact('light');
      setDiscardSelected(false);
      return;
    }
    
    audio.playCardFlip();
    haptics.impact('medium');
    const card = { ...gameState.discard_pile[0], animating: 'draw' as const };
    
    setDrawnCard(card);
    setGameState((prev: any) => ({
      ...prev,
      discard_pile: prev.discard_pile.slice(1),
    }));
    setDiscardSelected(true);
    
    requestAnimationFrame(() => {
      setTimeout(() => {
        setDrawnCard((prev) => prev ? { ...prev, animating: null } : null);
      }, GAME_ANIMATIONS.cardDraw.duration);
    });
  };

  const handleDiscardDrawnCard = async () => {
    // READY GATE: Block all input until fully ready (use engineInteractive)
    if (!engineInteractive) return;
    
    if (!drawnCard || discardSelected) return;
    if (!gameState || !myPlayerPosition) return;
    
    audio.playCardPlace();
    haptics.impact('light');
    
    const animatedCard = { ...drawnCard, animating: 'move' as const };
    setDrawnCard(animatedCard);
    
    setTimeout(() => {
      setGameState((prev: any) => ({
        ...prev,
        discard_pile: [drawnCard, ...prev.discard_pile],
      }));
      setPendingPenaltyFlip(true);
      
      setTimeout(() => {
        setDrawnCard(null);
      }, 100);
    }, GAME_ANIMATIONS.cardMove.duration);
  };

  // ============= REALTIME SYNC (handled by Unified Engine) =============
  useEffect(() => {
    // Realtime connections are fully managed by the unified engine hook.
    // This effect intentionally does nothing to avoid double subscriptions.
    return;
  }, [gameId]);

  // ============= INITIALIZATION =============
  
  useEffect(() => {
    const initAuth = async () => {
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      if (currentUser) {
        setUser(currentUser);
        await Promise.all([
          loadGame(),
          loadPlayers(currentUser.id),
        ]);
      }
    };
    initAuth();
  }, [gameId]);

  useEffect(() => {
    if (user && gameRoom?.status === 'active') {
      loadGameState(user.id);
    }
  }, [user, gameRoom?.status]);
  
  // NO LOCAL READINESS COMPUTATION - engineReady is the SINGLE source of truth

  if (!gameRoom || gameRoom.status === 'waiting') {
    const isHost = user?.id === gameRoom?.host_user_id;
    return (
      <GameLobbyWaiting
        joinCode={gameRoom?.join_code || ""}
        currentPlayers={gamePlayers.length}
        maxPlayers={gameRoom?.max_players || 2}
        totalRounds={gameRoom?.total_rounds || 9}
        players={gamePlayers.map(() => ({ }))}
        isHost={!!isHost}
        onStartGame={isHost ? async () => {
          // AUTHORITATIVE START via start_game_v2 RPC (idempotent, server-side init)
          setLoadingStep("Starting game...");
          const { data, error } = await supabase.rpc('start_game_v2', {
            _game_room_id: gameId,
          });
          if (error) {
            console.error('[MultiplayerGame] Start failed', error);
            toast({ variant: 'destructive', title: 'Start failed', description: error.message });
          } else {
            console.log('[MultiplayerGame] Game started', data);
            toast({ title: 'Game started!', description: 'Setting up...' });
            // Engine will auto-hydrate from the new snapshot via realtime subscription
          }
        } : undefined}
      />
    );
  }

  if (!gameState || !myPlayerPosition) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary/5 flex items-center justify-center p-4">
        <Card className="w-full max-w-md p-8 space-y-6 text-center">
          <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
          <div className="space-y-2">
            <h2 className="text-2xl font-bold">{loadingStep}</h2>
            {loadingFailed && (
              <div className="flex items-center justify-center gap-2 text-destructive">
                <AlertCircle className="h-5 w-5" />
                <p className="text-sm">Failed to load game. Please try again.</p>
              </div>
            )}
          </div>
          {loadingFailed && (
            <Button onClick={() => navigate("/multiplayer-lobby")} variant="outline">
              Return to Lobby
            </Button>
          )}
        </Card>
      </div>
    );
  }

  const myPlayerData = gameState.players_data.find((p: any) => p.position === myPlayerPosition);
  if (!myPlayerData) return null;

  const isMyTurn = gameState.current_player === myPlayerPosition;
  const myCards = myPlayerData.cards || [];

  let gameMessage = "";
  if (gameState.game_phase === "setup") {
    const myFlipped = myPlayerData.cards_flipped_count || 0;
    const isMyGridLocked = myFlipped >= GAME_RULES.initialFlipCount;
    
    if (isMyGridLocked) {
      gameMessage = `Waiting for others... (You: ${myFlipped}/2 ✓)`;
    } else {
      gameMessage = `Flip ${GAME_RULES.initialFlipCount - myFlipped} more card${GAME_RULES.initialFlipCount - myFlipped === 1 ? '' : 's'} (${myFlipped}/2)`;
    }
  } else if (gameState.game_phase === "playing") {
    if (pendingPenaltyFlip) {
      gameMessage = "Penalty: Flip one of your cards";
    } else if (drawnCard) {
      if (discardSelected) {
        gameMessage = "Select a card to replace or discard";
      } else {
        gameMessage = "Select a card to replace or discard this card";
      }
    } else {
      gameMessage = isMyTurn ? "Your turn! Draw from deck or discard pile." : "Waiting for other players...";
    }
  } else {
    gameMessage = "Round complete!";
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary/5 p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/multiplayer-lobby")}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Leave Game
          </Button>
          
          <div className="flex items-center gap-4">
            <ConnectionQualityIndicator />
            {isMyTurn && (
              <Badge variant="default" className="gap-2">
                <Timer className="h-3 w-3" />
                Your Turn
              </Badge>
            )}
            
            <Sheet open={showSettings} onOpenChange={setShowSettings}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon">
                  <Settings className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent>
                <SheetHeader>
                  <SheetTitle>Game Settings</SheetTitle>
                  <SheetDescription>Adjust your audio preferences</SheetDescription>
                </SheetHeader>
                <div className="space-y-6 py-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="music-toggle" className="flex items-center gap-2">
                        <Music className="h-4 w-4" />
                        Music
                      </Label>
                      <Switch
                        id="music-toggle"
                        checked={localMusicEnabled}
                        onCheckedChange={(checked) => {
                          setLocalMusicEnabled(checked);
                          audio.toggleMusic(checked);
                        }}
                      />
                    </div>
                    {localMusicEnabled && (
                      <div className="space-y-2">
                        <Label className="text-sm text-muted-foreground">Volume</Label>
                        <Slider
                          value={[localMusicVolume]}
                          onValueChange={([value]) => {
                            setLocalMusicVolume(value);
                            audio.setMusicVolume(value);
                          }}
                          max={100}
                          step={1}
                        />
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="sounds-toggle" className="flex items-center gap-2">
                        <Volume2 className="h-4 w-4" />
                        Sound Effects
                      </Label>
                      <Switch
                        id="sounds-toggle"
                        checked={localSoundsEnabled}
                        onCheckedChange={(checked) => {
                          setLocalSoundsEnabled(checked);
                          audio.toggleSounds(checked);
                        }}
                      />
                    </div>
                    {localSoundsEnabled && (
                      <div className="space-y-2">
                        <Label className="text-sm text-muted-foreground">Volume</Label>
                        <Slider
                          value={[localSoundVolume]}
                          onValueChange={([value]) => {
                            setLocalSoundVolume(value);
                            audio.setSoundVolume(value);
                          }}
                          max={100}
                          step={1}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        {/* Logo */}
        <div className="flex justify-center">
          <img src={nineHoleLogo} alt="9-Hole Logo" className="h-16 md:h-20 object-contain" />
        </div>

        {/* Syncing Ribbon (shown when not connection-ready) */}
        {!connectionReady && gameState && (
          <div className="flex items-center justify-center gap-2 py-2 px-4 bg-muted/50 rounded-lg border border-border/50">
            <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Syncing table...</span>
          </div>
        )}

        {import.meta.env.DEV && (
          <MultiplayerTimeline
            flags={engineFlags}
            connectionReady={connectionReady}
            engineInteractive={engineInteractive}
            serverSeq={gameState?.server_seq}
            stateVersion={gameState?.state_version}
            stateHash={gameState?.state_hash}
            setupStage={gameState?.setup_stage}
            currentPlayer={gameState?.current_player}
          />
        )}
        <Card className={cn(
          "p-6 transition-all duration-300",
          isMyTurn && gameState.game_phase === 'playing' && "ring-2 ring-vintage-green/40 shadow-[0_0_30px_rgba(34,139,34,0.2)]"
        )}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium">Your Cards</h3>
            {gameState.game_phase === 'setup' && (
              <Badge variant="secondary" className="text-xs">
                {gameState.setup_stage === 'P1_FLIPS' && myPlayerPosition === 1 && `Player 1: ${myPlayerData.cards_flipped_count || 0}/2 flipped`}
                {gameState.setup_stage === 'P1_FLIPS' && myPlayerPosition === 2 && `Waiting for Player 1...`}
                {gameState.setup_stage === 'P2_FLIPS' && myPlayerPosition === 2 && `Player 2: ${myPlayerData.cards_flipped_count || 0}/2 flipped`}
                {gameState.setup_stage === 'P2_FLIPS' && myPlayerPosition === 1 && `Waiting for Player 2...`}
                {gameState.setup_stage === 'SETUP_COMPLETE' && `Game Starting...`}
              </Badge>
            )}
            {gameState.game_phase === 'playing' && (
              <Badge variant={isMyTurn ? "default" : "secondary"} className="text-xs">
                {isMyTurn ? "🎯 Your Turn" : "⏳ Opponent's Turn"}
              </Badge>
            )}
          </div>
          <div className={cn(
            "grid grid-cols-4 gap-3 max-w-2xl mx-auto transition-opacity duration-200",
            gameState.game_phase === 'setup' && (
              (gameState.setup_stage === 'P1_FLIPS' && myPlayerPosition === 2) ||
              (gameState.setup_stage === 'P2_FLIPS' && myPlayerPosition === 1) ||
              (myPlayerData.cards_flipped_count || 0) >= GAME_RULES.initialFlipCount
            ) && "opacity-60 pointer-events-none",
            !isMyTurn && gameState.game_phase === 'playing' && "opacity-60"
          )}>
            {myCards.map((card: GameCard, index: number) => (
              <NineHoleCard
                key={`my-card-${index}`}
                value={card.value}
                revealed={card.revealed}
                onClick={() => handleCardClick(index)}
                disabled={
                  (gameState.game_phase === 'setup' && (
                    (gameState.setup_stage === 'P1_FLIPS' && myPlayerPosition !== 1) ||
                    (gameState.setup_stage === 'P2_FLIPS' && myPlayerPosition !== 2) ||
                    ((myPlayerData.cards_flipped_count || 0) >= GAME_RULES.initialFlipCount) ||
                    card.revealed
                  )) ||
                  (gameState.game_phase === 'playing' && !isMyTurn) ||
                  gameState.game_phase === 'finished'
                }
                animating={card.animating}
              />
            ))}
          </div>
        </Card>

        {/* Deck and Discard - EXACT SOLO PARITY */}
        <Card className="p-6">
          {/* Game message */}
          {gameMessage && (
            <div className="mb-4 text-center">
              <Badge 
                variant="secondary" 
                className="glass-panel px-4 py-2 text-sm font-medium max-w-[90%] mx-auto"
              >
                {gameMessage}
              </Badge>
            </div>
          )}

          {/* Card piles - IDENTICAL TO SOLO */}
          <div className="flex justify-center items-center gap-6 sm:gap-8">
            {/* Discard Pile - Direct selection with toggle */}
            <div className="flex flex-col items-center gap-2">
              <span className="text-xs sm:text-sm font-medium text-muted-foreground">
                {drawnCard && !discardSelected && !pendingPenaltyFlip ? "👆 Tap to Discard" : discardSelected ? "✨ Selected" : "Discard"}
              </span>
              <div 
                className={`w-20 sm:w-24 md:w-28 transition-all duration-200 ${
                  discardSelected && drawnCard
                    ? 'ring-4 ring-vintage-green/80 shadow-[0_0_40px_rgba(34,139,34,0.6)] cursor-pointer hover:scale-110 active:scale-95'
                    : drawnCard && !pendingPenaltyFlip && !discardSelected
                    ? 'cursor-pointer hover:scale-110 active:scale-95 ring-2 ring-vintage-tan/60'
                    : isMyTurn && gameState.game_phase === 'playing' && !drawnCard && gameState.discard_pile.length > 0
                    ? 'cursor-pointer hover:scale-105 active:scale-95 ring-2 ring-vintage-green/40 hover:ring-vintage-green/60'
                    : 'cursor-not-allowed opacity-60'
                }`}
                onClick={() => {
                  if (drawnCard && !discardSelected && !pendingPenaltyFlip) {
                    handleDiscardDrawnCard();
                  } else if (isMyTurn && gameState.game_phase === 'playing' && gameState.discard_pile.length > 0) {
                    handleDiscardClick();
                  }
                }}
              >
                {gameState.discard_pile.length > 0 || (drawnCard && discardSelected) ? (
                  <div className="relative w-full h-full">
                    {discardSelected && drawnCard ? (
                      <div className="relative">
                        <div className="absolute -inset-2 bg-gradient-to-br from-vintage-green/30 via-vintage-tan/30 to-vintage-green/30 rounded-xl blur-md animate-pulse" />
                        <div className={`relative transition-all duration-250 ${
                          drawnCard.animating === 'draw' ? 'animate-card-flip' : ''
                        }`}>
                          <NineHoleCard
                            value={drawnCard.value}
                            revealed={true}
                            disabled={false}
                          />
                        </div>
                      </div>
                    ) : gameState.discard_pile.length > 0 ? (
                      <NineHoleCard
                        value={gameState.discard_pile[0].value}
                        revealed={true}
                        disabled={!(isMyTurn && gameState.game_phase === 'playing')}
                      />
                    ) : (
                      <div className="aspect-[2/3] w-full rounded-lg bg-vintage-tan/30 flex items-center justify-center text-vintage-green-dark text-xs border-2 border-dashed border-vintage-green/40">
                        Empty
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="aspect-[2/3] w-full rounded-lg bg-vintage-tan/30 flex items-center justify-center text-vintage-green-dark text-xs border-2 border-dashed border-vintage-green/40">
                    Empty
                  </div>
                )}
              </div>
              {drawnCard && !discardSelected && !pendingPenaltyFlip ? (
                <div className="text-[10px] text-vintage-tan font-medium text-center">
                  Discard here
                </div>
              ) : discardSelected ? (
                <div className="text-[10px] text-vintage-green font-medium text-center animate-pulse">
                  Tap to cancel
                </div>
              ) : (
                <Badge variant="outline" className="text-xs">
                  {gameState.discard_pile.length}
                </Badge>
              )}
            </div>

            {/* Deck - with drawn card flipped in place, disabled while discard is selected */}
            <div className="flex flex-col items-center gap-2">
              <span className="text-xs sm:text-sm font-medium text-muted-foreground">
                {drawnCard && !discardSelected ? (pendingPenaltyFlip ? "⚠️ Flip a card" : "✨ Drawn Card") : discardSelected ? "Deck" : "Deck"}
              </span>
              <div 
                className={`w-20 sm:w-24 md:w-28 relative ${
                  discardSelected
                    ? 'cursor-pointer hover:scale-105 transition-all duration-200 ring-2 ring-vintage-tan/40 hover:ring-vintage-tan/60'
                    : drawnCard && !discardSelected
                    ? 'ring-4 ring-vintage-green/60 shadow-[0_0_30px_rgba(34,139,34,0.4)] cursor-pointer hover:scale-105 transition-all duration-200'
                    : isMyTurn && gameState.game_phase === 'playing' && gameState.deck.length > 0
                    ? 'cursor-pointer hover:scale-105 transition-all duration-200'
                    : 'cursor-not-allowed opacity-60'
                }`}
                onClick={() => {
                  if (isMyTurn && gameState.game_phase === 'playing') {
                    handleDrawCard();
                  }
                }}
              >
                {drawnCard && !discardSelected ? (
                  // Drawn card flipped in place with highlight - EXACT SOLO STYLING
                  <div className="relative w-full h-full">
                    <div className="absolute -inset-3 bg-gradient-to-br from-vintage-green/30 via-vintage-tan/30 to-vintage-green/30 rounded-xl blur-lg" />
                    <div className={`relative transition-all duration-300 ${
                      drawnCard.animating === 'draw' ? 'animate-card-flip' : 
                      drawnCard.animating === 'move' ? 'card-move-to-discard' : ''
                    } hover:rotate-1`}>
                      <NineHoleCard
                        value={drawnCard.value}
                        revealed={true}
                      />
                    </div>
                  </div>
                ) : gameState.deck.length > 0 ? (
                  // Standard deck with stacked appearance - EXACT SOLO STYLING
                  <div className="relative w-full h-full">
                    <div className="absolute inset-0 bg-vintage-green/20 rounded-lg transform translate-x-1 translate-y-1" />
                    <div className="absolute inset-0 bg-vintage-green/30 rounded-lg transform translate-x-0.5 translate-y-0.5" />
                    <NineHoleCard value={0} revealed={false} />
                  </div>
                ) : (
                  <div className="aspect-[2/3] w-full rounded-lg bg-vintage-tan/30 flex items-center justify-center text-vintage-green-dark text-xs border-2 border-dashed border-vintage-green/40">
                    Empty
                  </div>
                )}
              </div>
              <Badge variant="outline" className="text-xs">
                {gameState.deck.length}
              </Badge>
              {discardSelected && (
                <div className="text-[10px] text-vintage-tan font-medium text-center">
                  Tap to cancel
                </div>
              )}
            </div>
          </div>
        </Card>

        {/* Other Players */}
        {gameState.players_data
          .filter((p: any) => p.position !== myPlayerPosition)
          .map((player: any) => (
            <Card key={`player-${player.position}`} className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium">Player {player.position}</h3>
                {gameState.current_player === player.position && (
                  <Badge variant="secondary" className="text-xs">Active</Badge>
                )}
              </div>
              <div className="grid grid-cols-4 gap-2 max-w-2xl mx-auto opacity-60">
                {player.cards.map((card: GameCard, index: number) => (
                  <NineHoleCard
                    key={`player-${player.position}-card-${index}`}
                    value={card.value}
                    revealed={card.revealed}
                    disabled={true}
                  />
                ))}
              </div>
            </Card>
          ))}
      </div>
    </div>
  );
};

export default MultiplayerGame;
