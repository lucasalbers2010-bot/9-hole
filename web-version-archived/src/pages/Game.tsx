import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAudio } from "@/hooks/useAudio";
import { useHaptics } from "@/hooks/useHaptics";
import { useDragDrop } from "@/hooks/useDragDrop";
import { useAnimationFrame } from "@/hooks/useAnimationFrame";
import { throttleToFrame } from "@/utils/mobileOptimizations";
import { ArrowLeft, RotateCcw, Trophy, Settings, Volume2, VolumeX, Music } from "lucide-react";
import { NineHoleCard } from "@/components/NineHoleCard";
import { ShuffleFlourish } from "@/components/ShuffleFlourish";
import { DeckPile } from "@/components/DeckPile";
import { DiscardPile } from "@/components/DiscardPile";
import { GAME_ANIMATIONS, DECK_COMPOSITION, CARD_VALUES } from "@/utils/gameConstants";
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
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { supabase } from "@/integrations/supabase/client";

// Card values: 0-12 and -5
const CARD_VALUES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, -5];

interface GameCard {
  value: number;
  revealed: boolean;
  animating?: 'flip' | 'move' | 'draw' | null;
}

const Game = () => {
  const navigate = useNavigate();
  const audio = useAudio();
  const haptics = useHaptics();
  const dragDrop = useDragDrop();
  
  const [playerCards, setPlayerCards] = useState<GameCard[]>([]);
  const [aiCards, setAICards] = useState<GameCard[]>([]);
  const [deck, setDeck] = useState<GameCard[]>([]);
  const [discardPile, setDiscardPile] = useState<GameCard[]>([]);
  const [drawnCard, setDrawnCard] = useState<GameCard | null>(null);
  const [gamePhase, setGamePhase] = useState<'setup' | 'playing' | 'finished'>('setup');
  const [currentPlayer, setCurrentPlayer] = useState<'player' | 'ai'>('player');
  const [selectedCardIndex, setSelectedCardIndex] = useState<number | null>(null);
  const [pendingPenaltyFlip, setPendingPenaltyFlip] = useState<boolean>(false);
  const [playerScore, setPlayerScore] = useState<number>(0);
  const [aiScore, setAIScore] = useState<number>(0);
  const [message, setMessage] = useState("Click any 2 cards to start!");
  const [totalRounds, setTotalRounds] = useState<number>(1);
  const [currentRound, setCurrentRound] = useState<number>(1);
  const [playerRoundsWon, setPlayerRoundsWon] = useState<number>(0);
  const [aiRoundsWon, setAIRoundsWon] = useState<number>(0);
  const [showRoundSetup, setShowRoundSetup] = useState<boolean>(true);
  const [draggedCardIndex, setDraggedCardIndex] = useState<number | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [localMusicEnabled, setLocalMusicEnabled] = useState(audio.settings.music_enabled);
  const [localSoundsEnabled, setLocalSoundsEnabled] = useState(audio.settings.sounds_enabled);
  const [localMusicVolume, setLocalMusicVolume] = useState(audio.settings.music_volume);
  const [localSoundVolume, setLocalSoundVolume] = useState(audio.settings.sound_volume);
  const [cardsFlippedCount, setCardsFlippedCount] = useState(0);
  const [quickPlay, setQuickPlay] = useState(false);
  const [autoRunEnabled, setAutoRunEnabled] = useState(false);
  const [lastActivityTime, setLastActivityTime] = useState(Date.now());
  const [isConnected, setIsConnected] = useState(true);
  const [discardSelected, setDiscardSelected] = useState(false);
  const [showShuffleFlourish, setShowShuffleFlourish] = useState(false);
  const [dealingCards, setDealingCards] = useState(false);
  const [deckPosition, setDeckPosition] = useState({ x: 0, y: 0 });
  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);
  const connectionTimerRef = useRef<NodeJS.Timeout | null>(null);
  const autoPlayTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Track activity and reset inactivity timer
  const recordActivity = useCallback(() => {
    setLastActivityTime(Date.now());
    setIsConnected(true);
    
    // Clear existing timers
    if (inactivityTimerRef.current) {
      clearTimeout(inactivityTimerRef.current);
    }
    if (connectionTimerRef.current) {
      clearTimeout(connectionTimerRef.current);
    }
    
    // Set 2-minute timer for auto-run activation
    inactivityTimerRef.current = setTimeout(() => {
      if (!autoRunEnabled && gamePhase === 'playing') {
        setAutoRunEnabled(true);
        setMessage("Auto-run activated due to inactivity");
        audio.playClick();
      }
    }, 2 * 60 * 1000); // 2 minutes
    
    // Set 5-minute timer for disconnection
    connectionTimerRef.current = setTimeout(() => {
      setIsConnected(false);
      setMessage("Disconnected due to inactivity");
    }, 5 * 60 * 1000); // 5 minutes
  }, [autoRunEnabled, gamePhase, audio]);

  // Initialize game and unlock audio on first user interaction
  useEffect(() => {
    startNewGame();
    recordActivity();
  }, []);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
      if (connectionTimerRef.current) clearTimeout(connectionTimerRef.current);
      if (autoPlayTimeoutRef.current) clearTimeout(autoPlayTimeoutRef.current);
    };
  }, []);

  // Auto-play logic when auto-run is enabled
  useEffect(() => {
    if (autoRunEnabled && currentPlayer === 'player' && gamePhase === 'playing' && !drawnCard) {
      // Auto-play: draw a card after a short delay
      autoPlayTimeoutRef.current = setTimeout(() => {
        if (!drawnCard && deck.length > 0) {
          handleDrawCard(false);
          
          // After drawing, auto-replace with lowest revealed card or random unrevealed
          setTimeout(() => {
            const unrevealedIndices = playerCards
              .map((card, idx) => (!card.revealed ? idx : -1))
              .filter(idx => idx !== -1);
            
            if (unrevealedIndices.length > 0) {
              // Replace a random unrevealed card
              const randomIdx = unrevealedIndices[Math.floor(Math.random() * unrevealedIndices.length)];
              handleCardClick(randomIdx, true);
            } else {
              // All revealed, find highest value card
              let highestIdx = 0;
              let highestValue = playerCards[0].value;
              playerCards.forEach((card, idx) => {
                if (card.value > highestValue) {
                  highestValue = card.value;
                  highestIdx = idx;
                }
              });
              handleCardClick(highestIdx, true);
            }
          }, 1000);
        }
      }, 1500);
    }
    
    return () => {
      if (autoPlayTimeoutRef.current) clearTimeout(autoPlayTimeoutRef.current);
    };
  }, [autoRunEnabled, currentPlayer, gamePhase, drawnCard, deck, playerCards]);

  // Unlock iOS audio on first mount
  useEffect(() => {
    const handleFirstInteraction = () => {
      audio.unlockAudio();
      document.removeEventListener('touchstart', handleFirstInteraction);
      document.removeEventListener('click', handleFirstInteraction);
    };
    
    document.addEventListener('touchstart', handleFirstInteraction);
    document.addEventListener('click', handleFirstInteraction);
    
    return () => {
      document.removeEventListener('touchstart', handleFirstInteraction);
      document.removeEventListener('click', handleFirstInteraction);
    };
  }, []);

  const createDeck = (): GameCard[] => {
    const deck: GameCard[] = [];
    // Create deck sized for 6 players: 10 of each value 0-12, and 6 copies of -5
    CARD_VALUES.forEach(value => {
      const count = value === -5 ? 6 : 10; // 6 hole-in-one cards, 10 of everything else (136 cards total)
      for (let i = 0; i < count; i++) {
        deck.push({
          value,
          revealed: false
        });
      }
    });
    return shuffleDeck(deck);
  };

  const shuffleDeck = (deck: GameCard[]): GameCard[] => {
    const shuffled = [...deck];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  };

  const startNewGame = () => {
    audio.playCardShuffle();
    const newDeck = createDeck();
    
    // Deal 8 cards to each player
    const pCards = newDeck.slice(0, 8);
    const aCards = newDeck.slice(8, 16);
    const remainingDeck = newDeck.slice(16);
    
    // AI automatically flips 2 random cards
    const aiIndices = [0, 1, 2, 3, 4, 5, 6, 7];
    for (let i = 0; i < 2; i++) {
      const randIdx = Math.floor(Math.random() * aiIndices.length);
      const cardIdx = aiIndices[randIdx];
      aCards[cardIdx].revealed = true;
      aiIndices.splice(randIdx, 1);
    }
    
    setPlayerCards(pCards);
    setAICards(aCards);
    setDeck(remainingDeck.slice(1));
    setDiscardPile([remainingDeck[0]]);
    setDrawnCard(null);
    setGamePhase('setup'); // Start in setup phase for manual card selection
    setCurrentPlayer('player');
    setSelectedCardIndex(null);
    setCardsFlippedCount(0);
    setMessage("Teeing Off! Click any 2 of your cards to flip them");
    setCurrentRound(1);
    setPlayerRoundsWon(0);
    setAIRoundsWon(0);
    setShowRoundSetup(true);
  };

  const startRound = () => {
    audio.playCardShuffle();

    // Step 1: Show shuffle flourish animation
    setShowShuffleFlourish(true);

    // Step 2: After shuffle completes, deal cards with stagger
    setTimeout(() => {
      setShowShuffleFlourish(false);
      setDealingCards(true);

      const newDeck = createDeck();

      // Deal 8 cards to each player
      const pCards = newDeck.slice(0, 8).map((card, index) => ({
        ...card,
        // Add deal animation with staggered delay
        animating: 'flip' as const,
      }));
      const aCards = newDeck.slice(8, 16).map((card, index) => ({
        ...card,
        animating: 'flip' as const,
      }));
      const remainingDeck = newDeck.slice(16);

      // AI automatically flips 2 random cards
      const aiIndices = [0, 1, 2, 3, 4, 5, 6, 7];
      for (let i = 0; i < 2; i++) {
        const randIdx = Math.floor(Math.random() * aiIndices.length);
        const cardIdx = aiIndices[randIdx];
        aCards[cardIdx].revealed = true;
        aiIndices.splice(randIdx, 1);
      }

      setPlayerCards(pCards);
      setAICards(aCards);
      setDeck(remainingDeck.slice(1));
      setDiscardPile([remainingDeck[0]]);
      setDrawnCard(null);
      setGamePhase('setup');

      // Step 3: Clear deal animations after all cards have landed
      // 8 cards with 50ms stagger + 600ms animation duration
      const totalDealTime = (8 * GAME_ANIMATIONS.cardDeal.staggerDelay) + GAME_ANIMATIONS.cardDeal.arcDuration;
      setTimeout(() => {
        setDealingCards(false);
        setPlayerCards(prev => prev.map(c => ({ ...c, animating: null })));
        setAICards(prev => prev.map(c => ({ ...c, animating: null })));
      }, totalDealTime);
    }, GAME_ANIMATIONS.shuffle.totalDuration);

    // Total time: 350ms shuffle + dealing time
    setGamePhase('setup');
    setCurrentPlayer('player');
    setSelectedCardIndex(null);
    setCardsFlippedCount(0);
    setMessage("Teeing Off! Click any 2 of your cards to flip them");
  };

  const handleCardClick = useCallback(throttleToFrame((index: number, isPlayer: boolean) => {
    if (!isPlayer || currentPlayer !== 'player') return;
    
    recordActivity();

    // PENALTY FLIP MODE: After discarding drawn card, must flip one of your cards
    if (pendingPenaltyFlip && !playerCards[index].revealed) {
      audio.playCardFlip();
      haptics.impact('light');
      
      const newCards = [...playerCards];
      newCards[index] = { ...newCards[index], revealed: true, animating: 'flip' };
      setPlayerCards(newCards);
      
      setPendingPenaltyFlip(false);
      setDrawnCard(null);
      setMessage("AI's turn");
      
      setTimeout(() => {
        newCards[index] = { ...newCards[index], animating: null };
        setPlayerCards([...newCards]);
        setCurrentPlayer('ai');
        aiTurn();
      }, 350);
      return;
    }

    // Setup phase - allow flipping initial 2 cards
    if (gamePhase === 'setup') {
      if (playerCards[index].revealed) return; // Already flipped
      if (cardsFlippedCount >= 2) return; // Already flipped 2 cards
      
      audio.playCardFlip();
      haptics.impact('light');
      
      const newCards = [...playerCards];
      newCards[index] = { ...newCards[index], revealed: true, animating: 'flip' as const };
      setPlayerCards(newCards);
      
      // Use requestAnimationFrame for smooth animation clearing
      requestAnimationFrame(() => {
        setTimeout(() => {
          setPlayerCards(prev => prev.map((card, i) => 
            i === index ? { ...card, animating: null } : card
          ));
        }, 300);
      });
      
      const newCount = cardsFlippedCount + 1;
      setCardsFlippedCount(newCount);
      
      if (newCount === 2) {
        // Both cards flipped - now ready to play
        setGamePhase('playing');
        setMessage("Tip: Draw from deck for 2 options, or take discard to replace a card");
      } else {
        setMessage("Flip 1 more card to start");
      }
      return;
    }

    // INSTANT CARD SWAP: Tap any card when holding drawn card  
    if (gamePhase === 'playing' && drawnCard && !pendingPenaltyFlip) {
      // Replace card with drawn card
      if (selectedCardIndex === index) {
        setSelectedCardIndex(null);
        return;
      }
      
      audio.playCardPlace();
      haptics.impact('medium');
      const newCards = [...playerCards];
      const replacedCard = newCards[index];
      newCards[index] = { ...drawnCard, revealed: true };
      setPlayerCards(newCards);
      
      // Discard replaced card
      setDiscardPile([replacedCard, ...discardPile]);
      setDrawnCard(null);
      setSelectedCardIndex(null);
      setDiscardSelected(false); // Clear discard selection state
      
      // Check if this was the last card - trigger end game
      const revealedCount = newCards.filter(c => c.revealed).length;
      if (revealedCount === 8) {
        setMessage("You revealed all cards! AI gets one final turn...");
        setTimeout(() => {
          setCurrentPlayer('ai');
          aiFinalTurn();
        }, 1000);
      } else {
        // End turn normally
        setTimeout(() => {
          setCurrentPlayer('ai');
          audio.playYourTurn(); // Play notification for AI turn
          aiTurn();
        }, 500);
      }
    } else if (gamePhase === 'playing' && !drawnCard && !playerCards[index].revealed) {
      // Select unrevealed card to flip
      setSelectedCardIndex(index);
    }
  }), [currentPlayer, gamePhase, cardsFlippedCount, playerCards, drawnCard, audio, haptics, pendingPenaltyFlip, selectedCardIndex, discardPile]);

  const handleDiscardClick = () => {
    if (currentPlayer !== 'player' || gamePhase !== 'playing') {
      setMessage("Wait for your turn");
      return;
    }
    
    if (discardPile.length === 0) return;
    
    // If discard is already selected, toggle it off
    if (discardSelected) {
      audio.playClick();
      haptics.impact('light');
      setDiscardSelected(false);
      setMessage("Draw from deck or flip a card to continue");
      return;
    }
    
    // Select the discard pile card (with highlight)
    audio.playCardFlip();
    haptics.impact('medium');
    const card = { ...discardPile[0], animating: 'draw' as const };
    setDrawnCard(card);
    setDiscardPile(discardPile.slice(1));
    setDiscardSelected(true);
    
    // Use RAF for smoother animation timing
    requestAnimationFrame(() => {
      setTimeout(() => {
        setDrawnCard(prev => prev ? { ...prev, animating: null } : null);
      }, 300);
    });
    
    setMessage("Tap a card to replace it, or tap discard again to cancel");
  };

  const handleDrawCard = useCallback((fromDiscard: boolean) => {
    // If discard is selected, cancel it and then draw from deck
    if (discardSelected && drawnCard) {
      audio.playClick();
      haptics.impact('light');
      // Return the discard card back to pile
      setDiscardPile([drawnCard, ...discardPile]);
      setDrawnCard(null);
      setDiscardSelected(false);
      // Small delay before drawing from deck
      setTimeout(() => {
        if (deck.length > 0) {
          recordActivity();
          audio.playCardFlip();
          const card = { ...deck[0], animating: 'draw' as const };
          setDrawnCard(card);
          setDeck(deck.slice(1));
          
          requestAnimationFrame(() => {
            setTimeout(() => {
              setDrawnCard(prev => prev ? { ...prev, animating: null } : null);
            }, 300);
          });
          
          setMessage("Choose a card to replace or discard this card");
        }
      }, 150);
      return;
    }
    
    if (drawnCard) return;
    
    recordActivity();
    
    if (deck.length > 0) {
      // Drawing from deck gives 2 options
      audio.playCardFlip();
      const card = { ...deck[0], animating: 'draw' as const };
      setDrawnCard(card);
      setDeck(deck.slice(1));
      
      // Use RAF for smoother animation timing
      requestAnimationFrame(() => {
        setTimeout(() => {
          setDrawnCard(prev => prev ? { ...prev, animating: null } : null);
        }, 300);
      });
      
      setMessage("Choose a card to replace or discard this card");
    }
  }, [drawnCard, discardPile, deck, audio, discardSelected, haptics]);

  const handleDiscardDrawnCard = () => {
    if (!drawnCard) return;
    
    recordActivity();
    audio.playCardPlace();
    haptics.impact('light');
    
    const animatedCard = { ...drawnCard, animating: 'move' as const };
    setDrawnCard(animatedCard);
    
    setTimeout(() => {
      setDiscardPile([drawnCard, ...discardPile]);
      setPendingPenaltyFlip(true);
      setMessage("Penalty: Flip one of your cards");
      
      setTimeout(() => {
        setDrawnCard(null);
      }, 100);
    }, 300);
  };

  const handleSkipTurn = () => {
    // Skip turn is only allowed when player has exactly 1 unrevealed card ("lining up final putt")
    const unrevealedCount = playerCards.filter(c => !c.revealed).length;
    if (unrevealedCount !== 1) {
      setMessage("You can only skip when you have 1 face-down card left (lining up your final putt)!");
      return;
    }
    
    // Draw a card then immediately discard it
    if (deck.length === 0 && discardPile.length === 0) {
      setMessage("No cards to draw!");
      return;
    }
    
    audio.playCardFlip();
    let skippedCard: GameCard;
    
    if (deck.length > 0) {
      skippedCard = deck[0];
      setDeck(deck.slice(1));
    } else {
      skippedCard = discardPile[0];
      setDiscardPile(discardPile.slice(1));
    }
    
    // Immediately discard the drawn card
    setTimeout(() => {
      audio.playCardPlace();
      setDiscardPile([skippedCard, ...discardPile]);
      setMessage("Lining up your final putt... AI's turn");
      
      setTimeout(() => {
        setCurrentPlayer('ai');
        aiTurn();
      }, 500);
    }, 400);
  };

  const handleFlipSelected = useCallback(() => {
    if (selectedCardIndex === null) return;
    
    audio.playCardFlip();
    haptics.impact('light');
    const newCards = [...playerCards];
    newCards[selectedCardIndex].animating = 'flip';
    setPlayerCards([...newCards]);
    
    // Use RAF for precise timing
    requestAnimationFrame(() => {
      setTimeout(() => {
        newCards[selectedCardIndex].revealed = true;
        newCards[selectedCardIndex].animating = null;
        setPlayerCards([...newCards]);
        setSelectedCardIndex(null);
        
        // Check if this was the last card - trigger end game
        const revealedCount = newCards.filter(c => c.revealed).length;
        if (revealedCount === 8) {
          setMessage("You revealed all cards! AI gets one final turn...");
          requestAnimationFrame(() => {
            setTimeout(() => {
              setCurrentPlayer('ai');
              aiFinalTurn();
            }, 800);
          });
        } else {
          requestAnimationFrame(() => {
            setCurrentPlayer('ai');
            aiTurn();
          });
        }
      }, 300);
    });
  }, [selectedCardIndex, playerCards, audio, haptics]);

  // AI's final turn when player reveals last card
  const aiFinalTurn = () => {
    setMessage("AI taking final turn...");
    
    setTimeout(() => {
      const newAICards = [...aiCards];
      const topDiscard = discardPile[0];
      let aiDrawnCard: GameCard;
      let newDiscardPile = [...discardPile];
      let newDeck = [...deck];
      
      if (topDiscard && topDiscard.value <= 5 && newDiscardPile.length > 0) {
        audio.playCardFlip();
        aiDrawnCard = topDiscard;
        newDiscardPile = newDiscardPile.slice(1);
        setDiscardPile(newDiscardPile);
      } else if (newDeck.length > 0) {
        audio.playCardFlip();
        aiDrawnCard = newDeck[0];
        newDeck = newDeck.slice(1);
        setDeck(newDeck);
      } else {
        // No cards to draw, end game immediately
        setTimeout(() => endGame(), 500);
        return;
      }
      
      // Find best card to replace
      let replaceIndex = -1;
      let highestValue = -1;
      
      for (let i = 0; i < newAICards.length; i++) {
        if (!newAICards[i].revealed) {
          replaceIndex = i;
          break;
        } else if (newAICards[i].value > highestValue) {
          highestValue = newAICards[i].value;
          replaceIndex = i;
        }
      }
      
      setTimeout(() => {
        if (replaceIndex >= 0 && aiDrawnCard.value < (newAICards[replaceIndex].revealed ? newAICards[replaceIndex].value : 7)) {
          audio.playCardPlace();
          const replacedCard = newAICards[replaceIndex];
          newAICards[replaceIndex] = { ...aiDrawnCard, revealed: true, animating: 'flip' };
          setAICards([...newAICards]);
          
          setTimeout(() => {
            newAICards[replaceIndex].animating = null;
            setAICards([...newAICards]);
            setDiscardPile([replacedCard, ...newDiscardPile]);
            setTimeout(() => endGame(), 1000);
          }, 600);
        } else {
          audio.playCardPlace();
          setDiscardPile([aiDrawnCard, ...newDiscardPile]);
          
          // Flip any remaining unrevealed cards
          const hasUnrevealed = newAICards.some(c => !c.revealed);
          if (hasUnrevealed) {
            const unrevealedIndex = newAICards.findIndex(c => !c.revealed);
            if (unrevealedIndex >= 0) {
              setTimeout(() => {
                audio.playCardFlip();
                newAICards[unrevealedIndex].revealed = true;
                setAICards([...newAICards]);
                setTimeout(() => endGame(), 1000);
              }, 500);
            } else {
              setTimeout(() => endGame(), 1000);
            }
          } else {
            setTimeout(() => endGame(), 1000);
          }
        }
      }, 1500);
    }, 2000);
  };

  const aiTurn = () => {
    const thinkTime = quickPlay ? 500 : 3000;
    const drawDelay = quickPlay ? 250 : 500;
    const placeDelay = quickPlay ? 500 : 3500;
    
    setMessage("AI is thinking...");
    
    // Step 1: Think
    setTimeout(() => {
      setMessage("AI is drawing a card...");
      
      // Step 2: Draw card
      setTimeout(() => {
        const newAICards = [...aiCards];
        const topDiscard = discardPile[0];
        let aiDrawnCard: GameCard;
        let newDiscardPile = [...discardPile];
        let newDeck = [...deck];
        
        if (topDiscard && topDiscard.value <= 5) {
          audio.playCardFlip();
          aiDrawnCard = topDiscard;
          newDiscardPile = newDiscardPile.slice(1);
          setDiscardPile(newDiscardPile);
        } else if (newDeck.length > 0) {
          audio.playCardFlip();
          aiDrawnCard = newDeck[0];
          newDeck = newDeck.slice(1);
          setDeck(newDeck);
        } else {
          setCurrentPlayer('player');
          setMessage("Your turn!");
          return;
        }
        
        // Find highest value unrevealed card or highest revealed card to replace
        let replaceIndex = -1;
        let highestValue = -1;
        
        for (let i = 0; i < newAICards.length; i++) {
          if (!newAICards[i].revealed) {
            replaceIndex = i;
            break;
          } else if (newAICards[i].value > highestValue) {
            highestValue = newAICards[i].value;
            replaceIndex = i;
          }
        }
        
        // Step 3: Place or discard card
        setTimeout(() => {
          const placeTime = quickPlay ? 250 : 500;
          
          if (replaceIndex >= 0 && aiDrawnCard.value < (newAICards[replaceIndex].revealed ? newAICards[replaceIndex].value : 7)) {
            setMessage("AI is placing a card...");
            
            setTimeout(() => {
              audio.playCardPlace();
              haptics.impact('light');
              const replacedCard = newAICards[replaceIndex];
              newAICards[replaceIndex] = { ...aiDrawnCard, revealed: true, animating: 'flip' };
              setAICards([...newAICards]);
              
              setTimeout(() => {
                newAICards[replaceIndex].animating = null;
                setAICards([...newAICards]);
                setDiscardPile([replacedCard, ...newDiscardPile]);
                
                // Check if game should end
                const aiRevealedCount = newAICards.filter(c => c.revealed).length;
                if (aiRevealedCount === 8) {
                  setTimeout(() => endGame(), 1000);
                } else {
                  setTimeout(() => {
                    setCurrentPlayer('player');
                    audio.playYourTurn(); // Notify player it's their turn
                    setMessage("Your turn! Draw a card, flip a card, or skip your turn");
                  }, 1000);
                }
               }, 600);
             }, placeTime);
           } else {
            setMessage("AI is discarding the card...");
            
            setTimeout(() => {
              audio.playCardPlace();
              setDiscardPile([aiDrawnCard, ...newDiscardPile]);
              
              // Check if game should end
              const aiRevealedCount = newAICards.filter(c => c.revealed).length;
              if (aiRevealedCount === 8) {
                setTimeout(() => endGame(), 1000);
              } else {
                setTimeout(() => {
                  setCurrentPlayer('player');
                  audio.playYourTurn(); // Notify player it's their turn
                  setMessage("Your turn! Draw a card, flip a card, or skip your turn");
                }, 1000);
              }
            }, 500);
          }
        }, 3500);
      }, 3500);
    }, 3000);
  };

  const endGame = () => {
    // Reveal all cards
    const finalPlayerCards = playerCards.map(c => ({ ...c, revealed: true }));
    const finalAICards = aiCards.map(c => ({ ...c, revealed: true }));
    
    setPlayerCards(finalPlayerCards);
    setAICards(finalAICards);
    
    // Calculate scores
    const pScore = calculateScore(finalPlayerCards);
    const aScore = calculateScore(finalAICards);
    
    setPlayerScore(pScore);
    setAIScore(aScore);
    setGamePhase('finished');
    
    // Update round wins
    let newPlayerWins = playerRoundsWon;
    let newAIWins = aiRoundsWon;
    
    if (pScore < aScore) {
      audio.playSuccess();
      haptics.celebrate();
      newPlayerWins++;
      setPlayerRoundsWon(newPlayerWins);
      setMessage(`Round ${currentRound} - You win! 🎉`);
    } else if (pScore > aScore) {
      audio.playError();
      haptics.notification('error');
      newAIWins++;
      setAIRoundsWon(newAIWins);
      setMessage(`Round ${currentRound} - AI wins!`);
    } else {
      setMessage(`Round ${currentRound} - It's a tie!`);
    }
  };

  const startNextRound = () => {
    if (currentRound < totalRounds) {
      setCurrentRound(currentRound + 1);
      startRound();
    }
  };

  const calculateScore = (cards: GameCard[]): number => {
    let score = 0;
    const columns = [
      [cards[0], cards[4]],
      [cards[1], cards[5]],
      [cards[2], cards[6]],
      [cards[3], cards[7]]
    ];
    
    // Official Play Nine Rules: Matching cards in same column = 0 points
    for (const col of columns) {
      if (col[0].value === col[1].value) {
        // ALL matching columns cancel out (including Hole-in-One)
        score += 0;
      } else {
        score += col[0].value + col[1].value;
      }
    }
    
    return score;
  };

  const calculateCurrentScore = (cards: GameCard[]): number => {
    let score = 0;
    const columns = [
      [cards[0], cards[4]],
      [cards[1], cards[5]],
      [cards[2], cards[6]],
      [cards[3], cards[7]]
    ];
    
    // Official Play Nine Rules: Only count revealed cards
    for (const col of columns) {
      if (col[0].revealed && col[1].revealed) {
        if (col[0].value === col[1].value) {
          // ALL matching columns cancel out (including Hole-in-One)
          score += 0;
        } else {
          score += col[0].value + col[1].value;
        }
      } else if (col[0].revealed) {
        score += col[0].value;
      } else if (col[1].revealed) {
        score += col[1].value;
      }
    }
    
    return score;
  };

  // Drag and drop handlers
  const handleCardDragStart = (e: React.DragEvent, cardIndex: number) => {
    if (currentPlayer !== 'player' || gamePhase === 'finished' || !drawnCard) return;
    
    setDraggedCardIndex(cardIndex);
    dragDrop.onDragStart(e, { type: 'playerCard', index: cardIndex });
  };

  const handleCardDragEnd = (e: React.DragEvent) => {
    dragDrop.onDragEnd(e);
    setDraggedCardIndex(null);
  };

  const handleDiscardDrop = (data: any) => {
    if (data.type === 'drawnCard' && drawnCard) {
      // Discard the drawn card
      handleDiscardDrawnCard();
    }
  };

  const handleCardDrop = (data: any, targetIndex: number) => {
    if (data.type === 'drawnCard' && drawnCard) {
      // Replace card at targetIndex with drawn card
      if (!playerCards[targetIndex].revealed && gamePhase === 'playing' && currentPlayer === 'player') {
        audio.playCardPlace();
        haptics.impact('medium');
        const newCards = [...playerCards];
        const replacedCard = newCards[targetIndex];
        newCards[targetIndex] = { ...drawnCard, revealed: true };
        setPlayerCards(newCards);
        
        // Discard replaced card
        setDiscardPile([replacedCard, ...discardPile]);
        setDrawnCard(null);
        setSelectedCardIndex(null);
        
        // Check if this was the last card - trigger end game
        const revealedCount = newCards.filter(c => c.revealed).length;
        if (revealedCount === 8) {
          setMessage("You revealed all cards! AI gets one final turn...");
          setTimeout(() => {
            setCurrentPlayer('ai');
            aiFinalTurn();
          }, 1000);
        } else {
          // End turn normally
          setTimeout(() => {
            setCurrentPlayer('ai');
            aiTurn();
          }, 500);
        }
      }
    } else if (data.type === 'discardCard' && viewingDiscard) {
      // Take discard card and replace target
      handleTakeDiscardCard();
    }
  };

  const handleDrawnCardDragStart = (e: React.DragEvent) => {
    if (!drawnCard) return;
    dragDrop.onDragStart(e, { type: 'drawnCard' });
  };

  const handleDiscardCardDragStart = (e: React.DragEvent) => {
    if (!viewingDiscard || discardPile.length === 0) return;
    dragDrop.onDragStart(e, { type: 'discardCard' });
  };

  const handleSaveSettings = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from("users")
      .update({
        music_volume: localMusicVolume,
        sound_volume: localSoundVolume,
        sounds_enabled: localSoundsEnabled,
        music_enabled: localMusicEnabled,
      })
      .eq("id", user.id);

    audio.updateSettings({
      music_volume: localMusicVolume,
      sound_volume: localSoundVolume,
      sounds_enabled: localSoundsEnabled,
      music_enabled: localMusicEnabled,
    });

    setShowSettings(false);
    audio.playSuccess();
  };

  return (
    <div className="min-h-screen p-2 sm:p-4 bg-gradient-to-br from-evening-navy via-background to-fairway-green/20 pb-safe">
      {/* Shuffle Flourish Animation Overlay */}
      {showShuffleFlourish && (
        <ShuffleFlourish
          deckPosition={deckPosition}
          onComplete={() => setShowShuffleFlourish(false)}
          trigger={showShuffleFlourish}
        />
      )}

      {showRoundSetup ? (
        <div className="max-w-2xl mx-auto pt-8 sm:pt-20">
          <Card className="glass-panel p-6 sm:p-8">
            <h2 className="text-2xl sm:text-3xl font-bold elegant-text text-center mb-4 sm:mb-6">Select Number of Rounds</h2>
            <p className="text-center text-muted-foreground mb-6 sm:mb-8 text-sm sm:text-base">Choose how many rounds you'd like to play</p>
            <div className="grid grid-cols-3 gap-2 sm:gap-4 mb-6 sm:mb-8">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                <Button
                  key={num}
                  variant={totalRounds === num ? "default" : "outline"}
                  className={totalRounds === num ? "btn-gold" : "glass-panel"}
                  onClick={() => setTotalRounds(num)}
                  size="lg"
                >
                  <span className="hidden sm:inline">{num} {num === 1 ? 'Round' : 'Rounds'}</span>
                  <span className="sm:hidden">{num}</span>
                </Button>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
              <Button
                variant="ghost"
                onClick={() => navigate("/home")}
                className="flex-1 text-premium-cream hover:text-clubhouse-gold"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <Button
                onClick={() => setShowRoundSetup(false)}
                className="flex-1 btn-premium"
              >
                Start Game
              </Button>
            </div>
          </Card>
        </div>
      ) : (
        <div className="max-w-6xl mx-auto pt-2 sm:pt-4 space-y-3 sm:space-y-4">
          {/* Floating Settings Button */}
          <Sheet open={showSettings} onOpenChange={setShowSettings}>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="fixed top-4 right-4 z-50 w-12 h-12 rounded-full glass-panel shadow-lg border-clubhouse-gold/50 hover:border-clubhouse-gold hover:shadow-gold-glow transition-all"
                onClick={() => audio.playClick()}
              >
                <Settings className="w-5 h-5 text-clubhouse-gold" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[90vw] sm:w-[400px] bg-gradient-to-br from-evening-navy via-background to-fairway-green/20 border-clubhouse-gold/30">
              <SheetHeader>
                <SheetTitle className="text-2xl font-playfair elegant-text">Game Settings</SheetTitle>
                <SheetDescription>Adjust audio and gameplay settings</SheetDescription>
              </SheetHeader>
              
              <div className="space-y-6 mt-6">
                {/* Music Controls */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="music-toggle" className="text-base flex items-center gap-2">
                      <Music className="w-4 h-4 text-clubhouse-gold" />
                      Background Music
                    </Label>
                    <Switch
                      id="music-toggle"
                      checked={localMusicEnabled}
                      onCheckedChange={setLocalMusicEnabled}
                    />
                  </div>
                  
                  {localMusicEnabled && (
                    <div className="space-y-2 pl-6 animate-in slide-in-from-top-2">
                      <Label className="text-sm text-muted-foreground">Volume</Label>
                      <Slider
                        value={[localMusicVolume]}
                        onValueChange={([value]) => setLocalMusicVolume(value)}
                        max={100}
                        step={1}
                        className="w-full"
                      />
                      <div className="text-xs text-muted-foreground text-right">{localMusicVolume}%</div>
                    </div>
                  )}
                </div>

                {/* Sound Effects Controls */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="sounds-toggle" className="text-base flex items-center gap-2">
                      {localSoundsEnabled ? <Volume2 className="w-4 h-4 text-clubhouse-gold" /> : <VolumeX className="w-4 h-4 text-muted-foreground" />}
                      Sound Effects
                    </Label>
                    <Switch
                      id="sounds-toggle"
                      checked={localSoundsEnabled}
                      onCheckedChange={setLocalSoundsEnabled}
                    />
                  </div>
                  
                  {localSoundsEnabled && (
                    <div className="space-y-2 pl-6 animate-in slide-in-from-top-2">
                      <Label className="text-sm text-muted-foreground">Volume</Label>
                      <Slider
                        value={[localSoundVolume]}
                        onValueChange={([value]) => setLocalSoundVolume(value)}
                        max={100}
                        step={1}
                        className="w-full"
                      />
                      <div className="text-xs text-muted-foreground text-right">{localSoundVolume}%</div>
                    </div>
                  )}
                </div>

                <Button
                  onClick={handleSaveSettings}
                  className="w-full btn-premium mt-6"
                >
                  Save Changes
                </Button>
              </div>
            </SheetContent>
          </Sheet>

          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <Button
                variant="ghost"
                onClick={() => navigate("/home")}
                className="text-vintage-cream hover:text-vintage-green p-1 sm:p-2"
              >
                <ArrowLeft className="w-4 h-4 mr-1 sm:mr-2" />
                <span className="text-sm sm:text-base">Quit</span>
              </Button>
              <img 
                src={nineHoleLogo} 
                alt="Nine Hole" 
                className="w-12 h-12 sm:w-16 sm:h-16 object-contain" 
              />
            </div>
            <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
              <div className="flex items-center gap-2 glass-panel px-3 py-2 rounded-lg border border-vintage-green/30">
                <Label htmlFor="quick-play" className="text-xs sm:text-sm text-vintage-green-dark cursor-pointer">
                  Quick Play
                </Label>
                <Switch
                  id="quick-play"
                  checked={quickPlay}
                  onCheckedChange={setQuickPlay}
                />
              </div>
              <div className={`flex items-center gap-2 glass-panel px-3 py-2 rounded-lg border transition-all ${
                autoRunEnabled 
                  ? 'border-clubhouse-gold/70 bg-clubhouse-gold/10 shadow-gold-glow' 
                  : 'border-vintage-green/30'
              }`}>
                <Label htmlFor="auto-run" className="text-xs sm:text-sm text-vintage-green-dark cursor-pointer">
                  Auto-Run {autoRunEnabled && '🤖'}
                </Label>
                <Switch
                  id="auto-run"
                  checked={autoRunEnabled}
                  onCheckedChange={(checked) => {
                    setAutoRunEnabled(checked);
                    recordActivity();
                    audio.playClick();
                    if (checked) {
                      setMessage("Auto-run enabled - Game will play automatically");
                    } else {
                      setMessage("Auto-run disabled - Manual control resumed");
                    }
                  }}
                />
              </div>
              {!isConnected && (
                <Badge variant="destructive" className="text-xs sm:text-sm animate-pulse">
                  Disconnected
                </Badge>
              )}
              <Badge variant="outline" className="text-sm sm:text-lg px-2 sm:px-4 py-1 sm:py-2 bg-vintage-cream/90 text-vintage-green-dark border-vintage-green/40">
                Round {currentRound} / {totalRounds}
              </Badge>
              <Badge className="text-sm sm:text-lg px-2 sm:px-4 py-1 sm:py-2 bg-vintage-green text-vintage-cream">
                You: {playerRoundsWon} - AI: {aiRoundsWon}
              </Badge>
              <Button
                variant="outline"
                onClick={startNewGame}
                className="glass-panel border-vintage-green/30 hover:bg-vintage-green/10"
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                New Game
              </Button>
            </div>
          </div>

        {/* AI Player */}
        <Card className="glass-panel p-2 sm:p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-vintage-tan flex items-center justify-center text-sm sm:text-base">
                ⛳
              </div>
              <span className="font-semibold elegant-text text-sm sm:text-base">AI Opponent</span>
            </div>
            {gamePhase === 'finished' && (
              <Badge variant={aiScore < playerScore ? "default" : "secondary"} className="text-sm sm:text-lg px-2 sm:px-3">
                {aiScore} pts
              </Badge>
            )}
          </div>
          {/* Top row of AI cards */}
          <div className="grid grid-cols-4 gap-1">
            {aiCards.slice(0, 4).map((card, i) => (
              <div key={i} className={dealingCards && card.animating === 'flip' ? `card-delay-${i + 8} animate-card-deal` : ''}>
              <NineHoleCard
                value={card.value}
                revealed={card.revealed}
                disabled={true}
              />
              </div>
            ))}
          </div>
          {/* Column Scores */}
          {gamePhase === 'finished' && (
            <div className="grid grid-cols-4 gap-1 my-1">
              {[0, 1, 2, 3].map((colIndex) => {
                const col1 = aiCards[colIndex];
                const col2 = aiCards[colIndex + 4];
                const colScore = col1.value === col2.value ? 0 : col1.value + col2.value;
                return (
                  <div key={colIndex} className="text-center">
                    <Badge variant="secondary" className="font-bold text-xs">
                      {colScore}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
          {/* Bottom row of AI cards */}
          <div className="grid grid-cols-4 gap-1">
            {aiCards.slice(4, 8).map((card, i) => (
              <div key={i + 4} className={dealingCards && card.animating === 'flip' ? `card-delay-${i + 12} animate-card-deal` : ''}>
              <NineHoleCard
                value={card.value}
                revealed={card.revealed}
                disabled={true}
              />
              </div>
            ))}
          </div>
          {/* AI Current Score */}
          <div className="mt-2 text-center">
            <Badge variant="outline" className="text-sm sm:text-lg px-3 py-1 bg-vintage-cream/90 text-vintage-green-dark border-vintage-green/40">
              Current Score: {calculateCurrentScore(aiCards)}
            </Badge>
          </div>
        </Card>

          {/* Game Status */}
        <Card className="glass-panel p-2 sm:p-4 text-center">
          <div className="space-y-2 sm:space-y-3">
            {/* AI Turn Status - Enhanced UI */}
            {currentPlayer === 'ai' && gamePhase === 'playing' && (
              <div className="space-y-4 p-4 bg-gradient-to-br from-vintage-green/10 via-vintage-tan/20 to-vintage-green/10 rounded-xl border-2 border-vintage-green/30 animate-in fade-in-50 zoom-in-95 duration-500">
                <div className="flex items-center justify-center gap-3">
                  <div className="w-3 h-3 bg-vintage-green rounded-full animate-pulse" />
                  <p className="text-lg font-bold elegant-text text-vintage-green-dark">{message}</p>
                  <div className="w-3 h-3 bg-vintage-green rounded-full animate-pulse animation-delay-300" />
                </div>
                
                {/* Animated thinking dots */}
                <div className="flex items-center justify-center gap-2">
                  <div className="w-2 h-2 bg-vintage-green/60 rounded-full animate-bounce" />
                  <div className="w-2 h-2 bg-vintage-green/60 rounded-full animate-bounce animation-delay-150" />
                  <div className="w-2 h-2 bg-vintage-green/60 rounded-full animate-bounce animation-delay-300" />
                </div>
                
                {/* AI action preview - subtle hint */}
                <p className="text-sm text-muted-foreground italic">
                  {message.includes('thinking') && "🤔 Analyzing the best move..."}
                  {message.includes('drawing') && "🎴 Selecting a card from the pile..."}
                  {message.includes('placing') && "🎯 Making the strategic play..."}
                  {message.includes('discarding') && "♻️ Choosing to pass on this card..."}
                </p>
              </div>
            )}
            
            {/* Player Turn Status */}
            {currentPlayer === 'player' && gamePhase === 'playing' && (
              <div>
                <p className="text-sm sm:text-lg font-semibold elegant-text">{message}</p>
                {!drawnCard && (
                  <p className="text-xs text-muted-foreground mt-2">
                    {playerCards.filter(c => !c.revealed).length === 1 
                      ? "💡 Tip: You can skip your turn to 'line up your final putt' or draw a card"
                      : "💡 Tip: Click deck to draw or view discard pile. Drag cards to where you want them!"}
                  </p>
                )}
              </div>
            )}
            
            {/* Draw and Discard Piles */}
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
                      : currentPlayer === 'player' && gamePhase === 'playing' && !drawnCard && discardPile.length > 0
                      ? 'cursor-pointer hover:scale-105 active:scale-95 ring-2 ring-vintage-green/40 hover:ring-vintage-green/60'
                      : 'cursor-not-allowed opacity-60'
                  }`}
                  onClick={() => {
                    if (drawnCard && !discardSelected && !pendingPenaltyFlip) {
                      handleDiscardDrawnCard();
                    } else if (currentPlayer === 'player' && gamePhase === 'playing' && discardPile.length > 0) {
                      handleDiscardClick();
                    }
                  }}
                  onDragOver={drawnCard ? dragDrop.onDragOver : undefined}
                  onDrop={drawnCard ? (e) => dragDrop.onDrop(e, handleDiscardDrop) : undefined}
                >
                  {discardSelected && drawnCard ? (
                    // Show drawn card when discard is selected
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
                  ) : (
                    // Organic discard pile with randomized card stacking
                    <DiscardPile
                      cards={discardPile}
                      onClick={() => {
                        if (drawnCard && !discardSelected && !pendingPenaltyFlip) {
                          handleDiscardDrawnCard();
                        } else if (currentPlayer === 'player' && gamePhase === 'playing' && discardPile.length > 0) {
                          handleDiscardClick();
                        }
                      }}
                      selected={discardSelected}
                      disabled={!(currentPlayer === 'player' && gamePhase === 'playing')}
                      label={drawnCard && !discardSelected && !pendingPenaltyFlip ? "Discard here" : discardSelected ? "Tap to cancel" : "Discard"}
                      badge={!drawnCard && !discardSelected && (
                        <Badge variant="outline" className="text-xs">
                          {discardPile.length}
                        </Badge>
                      )}
                    />
                  )}
                </div>
              </div>

              {/* Deck - with drawn card flipped in place, disabled while discard is selected */}
              <div className="flex flex-col items-center gap-2">
                <div
                  className={`w-20 sm:w-24 md:w-28 relative ${
                    discardSelected
                      ? 'cursor-pointer hover:scale-105 transition-all duration-200 ring-2 ring-vintage-tan/40 hover:ring-vintage-tan/60'
                      : drawnCard && !discardSelected
                      ? 'ring-4 ring-vintage-green/60 shadow-[0_0_30px_rgba(34,139,34,0.4)] cursor-pointer hover:scale-105 transition-all duration-200'
                      : currentPlayer === 'player' && gamePhase === 'playing' && deck.length > 0
                      ? 'cursor-pointer hover:scale-105 transition-all duration-200'
                      : 'cursor-not-allowed opacity-60'
                  }`}
                  onClick={() => {
                    if (currentPlayer === 'player' && gamePhase === 'playing') {
                      handleDrawCard(false);
                    }
                  }}
                >
                  {drawnCard && !discardSelected ? (
                    // Drawn card flipped in place with highlight
                    <div className="relative w-full h-full">
                      <div className="absolute -inset-3 bg-gradient-to-br from-vintage-green/30 via-vintage-tan/30 to-vintage-green/30 rounded-xl blur-lg" />
                      <div className={`relative transition-all duration-300 ${
                        drawnCard.animating === 'draw' ? 'animate-card-flip' :
                        drawnCard.animating === 'move' ? 'card-move-to-discard' : ''
                      } hover:rotate-1`}>
                        <NineHoleCard
                          value={drawnCard.value}
                          revealed={true}
                          draggable={true}
                          onDragStart={handleDrawnCardDragStart}
                          onDragEnd={dragDrop.onDragEnd}
                          isDragging={dragDrop.isDragging}
                          label={drawnCard && !discardSelected ? (pendingPenaltyFlip ? "⚠️ Flip a card" : "✨ Drawn Card") : undefined}
                        />
                      </div>
                    </div>
                  ) : (
                    // Dynamic deck pile with visual depletion
                    <DeckPile
                      cardsRemaining={deck.length}
                      totalCards={DECK_COMPOSITION.standard * CARD_VALUES.length + DECK_COMPOSITION.holeInOne}
                      onClick={() => {
                        if (currentPlayer === 'player' && gamePhase === 'playing') {
                          handleDrawCard(false);
                        }
                      }}
                      disabled={!(currentPlayer === 'player' && gamePhase === 'playing' && deck.length > 0)}
                      label={discardSelected ? "Tap to cancel" : "Deck"}
                      badge={(
                        <Badge variant="outline" className="text-xs">
                          {deck.length}
                        </Badge>
                      )}
                    />
                  )}
                </div>
              </div>
            </div>

            {currentPlayer === 'player' && gamePhase === 'playing' && !drawnCard && (
              <div className="flex flex-col gap-2">
                {selectedCardIndex !== null && (
                  <Button onClick={handleFlipSelected} className="btn-premium w-full max-w-xs mx-auto text-sm sm:text-base">
                    Flip Selected Card
                  </Button>
                )}
                {playerCards.filter(c => !c.revealed).length === 1 && (
                  <Button 
                    onClick={handleSkipTurn} 
                    variant="outline"
                    className="glass-panel w-full max-w-xs mx-auto text-sm sm:text-base"
                  >
                    ⏭️ Skip Turn (Line Up Putt)
                  </Button>
                )}
                <p className="text-xs text-muted-foreground text-center">
                  {playerCards.filter(c => !c.revealed).length === 1 
                    ? "💡 Skip to line up your final putt, or draw a card"
                    : "💡 Draw from deck = 2 options | Take discard = must replace"}
                </p>
              </div>
            )}
            {drawnCard && !pendingPenaltyFlip && !discardSelected && (
              <p className="text-xs text-center text-muted-foreground">
                💡 Tap discard to discard • Tap your cards to use
              </p>
            )}
            {discardSelected && (
              <p className="text-xs text-center text-vintage-green font-medium animate-pulse">
                💡 Tap a card to replace it • Tap discard or deck to cancel
              </p>
            )}
            {pendingPenaltyFlip && (
              <div className="text-center text-vintage-tan font-semibold text-sm animate-pulse">
                ⚠️ Tap a face-down card to flip
              </div>
            )}
          </div>
        </Card>

        {/* Player */}
        <Card className="glass-panel p-2 sm:p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-vintage-green flex items-center justify-center text-sm sm:text-base">
                🏌️
              </div>
              <span className="font-semibold elegant-text text-sm sm:text-base">You</span>
            </div>
            {gamePhase === 'finished' && (
              <Badge variant={playerScore < aiScore ? "default" : "secondary"} className="text-lg px-3 bg-vintage-green text-vintage-cream">
                {playerScore} points {playerScore < aiScore && <Trophy className="w-4 h-4 ml-1 inline" />}
              </Badge>
            )}
          </div>
          {/* Player Current Score */}
          <div className="mb-2 text-center">
            <Badge variant="outline" className="text-sm sm:text-lg px-3 py-1 bg-vintage-cream/90 text-vintage-green-dark border-vintage-green/40">
              Current Score: {calculateCurrentScore(playerCards)}
            </Badge>
          </div>
          {/* Top row of player cards */}
          <div className="grid grid-cols-4 gap-1">
            {playerCards.slice(0, 4).map((card, i) => (
              <div
                key={i}
                className={dealingCards && card.animating === 'flip' ? `card-delay-${i} animate-card-deal` : ''}
                onDragOver={drawnCard && !card.revealed ? dragDrop.onDragOver : undefined}
                onDrop={drawnCard && !card.revealed ? (e) => dragDrop.onDrop(e, (data) => handleCardDrop(data, i)) : undefined}
              >
                <NineHoleCard
                  value={card.value}
                  revealed={card.revealed}
                  onClick={() => handleCardClick(i, true)}
                  selected={selectedCardIndex === i}
                  animating={card.animating}
                  disabled={currentPlayer !== 'player' || gamePhase === 'finished'}
                  draggable={drawnCard && !card.revealed}
                  onDragStart={(e) => handleCardDragStart(e, i)}
                  onDragEnd={handleCardDragEnd}
                  isDragging={draggedCardIndex === i}
                  enableTouchHighlight={gamePhase === 'setup' && !card.revealed && cardsFlippedCount < 2}
                />
              </div>
            ))}
          </div>
          {/* Column Scores */}
          {gamePhase === 'finished' && (
            <div className="grid grid-cols-4 gap-1 my-1">
              {[0, 1, 2, 3].map((colIndex) => {
                const col1 = playerCards[colIndex];
                const col2 = playerCards[colIndex + 4];
                const colScore = col1.value === col2.value ? 0 : col1.value + col2.value;
                return (
                  <div key={colIndex} className="text-center">
                    <Badge variant="secondary" className="font-bold text-xs">
                      {colScore}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
          {/* Bottom row of player cards */}
          <div className="grid grid-cols-4 gap-1">
            {playerCards.slice(4, 8).map((card, i) => (
              <div
                key={i + 4}
                className={dealingCards && card.animating === 'flip' ? `card-delay-${i + 4} animate-card-deal` : ''}
                onDragOver={drawnCard && !card.revealed ? dragDrop.onDragOver : undefined}
                onDrop={drawnCard && !card.revealed ? (e) => dragDrop.onDrop(e, (data) => handleCardDrop(data, i + 4)) : undefined}
              >
                <NineHoleCard
                  value={card.value}
                  revealed={card.revealed}
                  onClick={() => handleCardClick(i + 4, true)}
                  selected={selectedCardIndex === i + 4}
                  animating={card.animating}
                  disabled={currentPlayer !== 'player' || gamePhase === 'finished'}
                  draggable={drawnCard && !card.revealed}
                  onDragStart={(e) => handleCardDragStart(e, i + 4)}
                  onDragEnd={handleCardDragEnd}
                  isDragging={draggedCardIndex === i + 4}
                  enableTouchHighlight={gamePhase === 'setup' && !card.revealed && cardsFlippedCount < 2}
                />
              </div>
            ))}
          </div>
        </Card>

          {gamePhase === 'finished' && (
            <div className="text-center space-y-4 sm:space-y-6">
              {currentRound < totalRounds ? (
                <>
                  {/* Round Victory Display */}
                  {playerScore !== aiScore && (
                    <Card className="glass-panel p-6 sm:p-8 mb-4">
                      <div className="flex flex-col items-center gap-4 animate-scale-in">
                        <img 
                          src={victoryDog} 
                          alt="Victory celebration" 
                          className="w-48 h-48 sm:w-64 sm:h-64 object-cover rounded-lg shadow-lg"
                        />
                        <h3 className="text-2xl sm:text-3xl font-bold elegant-text text-vintage-tan">
                          {playerScore < aiScore ? "You" : "AI"}
                        </h3>
                        <p className="text-xl sm:text-2xl font-bold elegant-text">You&apos;re Number One!</p>
                      </div>
                    </Card>
                  )}
                  <p className="text-lg sm:text-xl elegant-text">Get ready for the next round!</p>
                  <Button onClick={startNextRound} className="btn-premium text-lg px-8">
                    Next Round ({currentRound + 1} / {totalRounds})
                  </Button>
                </>
              ) : (
                <>
                  {/* Match Victory Display */}
                  {playerRoundsWon !== aiRoundsWon && (
                    <Card className="glass-panel p-6 sm:p-8 mb-4">
                      <div className="flex flex-col items-center gap-4 animate-scale-in">
                        <img 
                          src={victoryDog} 
                          alt="Victory celebration" 
                          className="w-48 h-48 sm:w-64 sm:h-64 object-cover rounded-lg shadow-lg"
                        />
                        <h3 className="text-2xl sm:text-3xl font-bold elegant-text text-vintage-tan">
                          {playerRoundsWon > aiRoundsWon ? "You" : "AI"}
                        </h3>
                        <p className="text-xl sm:text-2xl font-bold elegant-text">You&apos;re Number One!</p>
                      </div>
                    </Card>
                  )}
                  <Card className="glass-panel p-4 sm:p-6 mb-4">
                    <h3 className="text-xl sm:text-2xl font-bold elegant-text mb-4">Final Results</h3>
                    <div className="flex flex-col sm:flex-row justify-center gap-4 sm:gap-8 text-lg sm:text-xl">
                      <div className={playerRoundsWon > aiRoundsWon ? "text-clubhouse-gold font-bold" : ""}>
                        You: {playerRoundsWon} {playerRoundsWon > aiRoundsWon && <Trophy className="w-6 h-6 inline ml-2" />}
                      </div>
                      <div className={aiRoundsWon > playerRoundsWon ? "text-sunset-amber font-bold" : ""}>
                        AI: {aiRoundsWon} {aiRoundsWon > playerRoundsWon && <Trophy className="w-6 h-6 inline ml-2" />}
                      </div>
                    </div>
                    {playerRoundsWon === aiRoundsWon && (
                      <p className="text-xl mt-4">Match Tied!</p>
                    )}
                  </Card>
                  <Button onClick={() => navigate("/home")} className="btn-gold text-lg px-8">
                    Return Home
                  </Button>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Game;
