/**
 * useGameplayEngine - React hook for gameplay logic
 * Provides consistent gameplay behavior across all modes
 */

import { useState, useCallback, useRef, useEffect } from "react";
import { GameplayEngine } from "@/utils/GameplayEngine";
import { GameCard, GAME_ANIMATIONS, GAME_RULES } from "@/utils/gameConstants";
import { useAudio } from "./useAudio";
import { useHaptics } from "./useHaptics";

export interface GameplayState {
  playerCards: GameCard[];
  opponentCards: GameCard[];
  deck: GameCard[];
  discardPile: GameCard[];
  drawnCard: GameCard | null;
  selectedCardIndex: number | null;
  pendingPenaltyFlip: boolean;
  discardSelected: boolean;
  cardsFlippedCount: number;
  gamePhase: 'setup' | 'playing' | 'finished';
  currentPlayer: 'player' | 'opponent';
}

export interface GameplayActions {
  // Card interactions
  handleCardClick: (index: number) => void;
  handleDrawCard: () => void;
  handleDiscardClick: () => void;
  handleDiscardDrawnCard: () => void;
  
  // Game flow
  startNewGame: () => void;
  endTurn: () => void;
  
  // Getters
  canReplaceCard: (index: number) => boolean;
  canSkipTurn: () => boolean;
  calculateCurrentScore: (cards: GameCard[]) => number;
  calculateFinalScore: (cards: GameCard[]) => number;
}

export function useGameplayEngine() {
  const audio = useAudio();
  const haptics = useHaptics();
  
  const [state, setState] = useState<GameplayState>({
    playerCards: [],
    opponentCards: [],
    deck: [],
    discardPile: [],
    drawnCard: null,
    selectedCardIndex: null,
    pendingPenaltyFlip: false,
    discardSelected: false,
    cardsFlippedCount: 0,
    gamePhase: 'setup',
    currentPlayer: 'player',
  });

  /**
   * Start a new game
   */
  const startNewGame = useCallback(() => {
    audio.playCardShuffle();
    
    const { playerCards, deck, discardPile } = GameplayEngine.dealCards(2);
    
    // Auto-flip opponent's initial cards
    const autoFlippedOpponent = GameplayEngine.autoFlipInitialCards(playerCards[1]);
    
    setState({
      playerCards: playerCards[0],
      opponentCards: autoFlippedOpponent,
      deck,
      discardPile,
      drawnCard: null,
      selectedCardIndex: null,
      pendingPenaltyFlip: false,
      discardSelected: false,
      cardsFlippedCount: 0,
      gamePhase: 'setup',
      currentPlayer: 'player',
    });
  }, [audio]);

  /**
   * Handle card click (initial flip or replacement)
   */
  const handleCardClick = useCallback((index: number) => {
    if (state.currentPlayer !== 'player') return;

    // PENALTY FLIP MODE
    if (state.pendingPenaltyFlip && !state.playerCards[index].revealed) {
      audio.playCardFlip();
      haptics.impact('light');
      
      const newCards = [...state.playerCards];
      newCards[index] = { ...newCards[index], revealed: true, animating: 'flip' };
      
      setState(prev => ({ ...prev, playerCards: newCards }));
      
      setTimeout(() => {
        newCards[index] = { ...newCards[index], animating: null };
        setState(prev => ({
          ...prev,
          playerCards: [...newCards],
          pendingPenaltyFlip: false,
          drawnCard: null,
          currentPlayer: 'opponent',
        }));
      }, GAME_ANIMATIONS.cardFlip.duration);
      return;
    }

    // SETUP PHASE - Initial flip
    if (state.gamePhase === 'setup') {
      if (!GameplayEngine.canFlipInitialCard(state.playerCards, index, state.cardsFlippedCount)) {
        return;
      }
      
      audio.playCardFlip();
      haptics.impact('light');
      
      const newCards = [...state.playerCards];
      newCards[index] = { ...newCards[index], revealed: true, animating: 'flip' };
      
      setState(prev => ({ ...prev, playerCards: newCards }));
      
      requestAnimationFrame(() => {
        setTimeout(() => {
          setState(prev => ({
            ...prev,
            playerCards: prev.playerCards.map((card, i) =>
              i === index ? { ...card, animating: null } : card
            ),
          }));
        }, GAME_ANIMATIONS.cardFlip.duration);
      });
      
      const newCount = state.cardsFlippedCount + 1;
      setState(prev => ({ ...prev, cardsFlippedCount: newCount }));
      
      if (newCount === GAME_RULES.initialFlipCount) {
        setState(prev => ({ ...prev, gamePhase: 'playing' }));
      }
      return;
    }

    // PLAYING PHASE - Replace with drawn card
    if (state.gamePhase === 'playing' && state.drawnCard && !state.pendingPenaltyFlip) {
      if (!GameplayEngine.canReplaceCard(state.playerCards, index, state.drawnCard)) {
        return;
      }
      
      audio.playCardPlace();
      haptics.impact('medium');
      
      const newCards = [...state.playerCards];
      const replacedCard = newCards[index];
      newCards[index] = { ...state.drawnCard, revealed: true };
      
      setState(prev => ({
        ...prev,
        playerCards: newCards,
        discardPile: [replacedCard, ...prev.discardPile],
        drawnCard: null,
        selectedCardIndex: null,
        discardSelected: false,
      }));
      
      // Check if round should end
      if (GameplayEngine.shouldEndRound(newCards)) {
        setTimeout(() => {
          setState(prev => ({ ...prev, gamePhase: 'finished' }));
        }, GAME_ANIMATIONS.endRound.delay);
      } else {
        setTimeout(() => {
          setState(prev => ({ ...prev, currentPlayer: 'opponent' }));
        }, GAME_ANIMATIONS.turnAdvance.delay);
      }
    } else if (state.gamePhase === 'playing' && !state.drawnCard && !state.playerCards[index].revealed) {
      setState(prev => ({ ...prev, selectedCardIndex: index }));
    }
  }, [state, audio, haptics]);

  /**
   * Handle drawing from deck
   */
  const handleDrawCard = useCallback(() => {
    // Cancel discard selection if switching to deck
    if (state.discardSelected && state.drawnCard) {
      audio.playClick();
      haptics.impact('light');
      setState(prev => ({
        ...prev,
        discardPile: [prev.drawnCard!, ...prev.discardPile],
        drawnCard: null,
        discardSelected: false,
      }));
      
      setTimeout(() => {
        if (state.deck.length > 0) {
          audio.playCardFlip();
          const card = { ...state.deck[0], animating: 'draw' as const };
          setState(prev => ({
            ...prev,
            drawnCard: card,
            deck: prev.deck.slice(1),
          }));
          
          requestAnimationFrame(() => {
            setTimeout(() => {
              setState(prev => ({
                ...prev,
                drawnCard: prev.drawnCard ? { ...prev.drawnCard, animating: null } : null,
              }));
            }, GAME_ANIMATIONS.cardDraw.duration);
          });
        }
      }, 150);
      return;
    }
    
    if (state.drawnCard || state.deck.length === 0) return;
    
    audio.playCardFlip();
    const card = { ...state.deck[0], animating: 'draw' as const };
    
    setState(prev => ({
      ...prev,
      drawnCard: card,
      deck: prev.deck.slice(1),
    }));
    
    requestAnimationFrame(() => {
      setTimeout(() => {
        setState(prev => ({
          ...prev,
          drawnCard: prev.drawnCard ? { ...prev.drawnCard, animating: null } : null,
        }));
      }, GAME_ANIMATIONS.cardDraw.duration);
    });
  }, [state, audio, haptics]);

  /**
   * Handle discard pile click (select/deselect)
   */
  const handleDiscardClick = useCallback(() => {
    if (state.currentPlayer !== 'player' || state.gamePhase !== 'playing') return;
    if (state.discardPile.length === 0) return;
    
    // Toggle off
    if (state.discardSelected) {
      audio.playClick();
      haptics.impact('light');
      setState(prev => ({ ...prev, discardSelected: false }));
      return;
    }
    
    // Select discard
    audio.playCardFlip();
    haptics.impact('medium');
    const card = { ...state.discardPile[0], animating: 'draw' as const };
    
    setState(prev => ({
      ...prev,
      drawnCard: card,
      discardPile: prev.discardPile.slice(1),
      discardSelected: true,
    }));
    
    requestAnimationFrame(() => {
      setTimeout(() => {
        setState(prev => ({
          ...prev,
          drawnCard: prev.drawnCard ? { ...prev.drawnCard, animating: null } : null,
        }));
      }, GAME_ANIMATIONS.cardDraw.duration);
    });
  }, [state, audio, haptics]);

  /**
   * Handle discarding the drawn card (triggers penalty flip)
   */
  const handleDiscardDrawnCard = useCallback(() => {
    if (!state.drawnCard || state.discardSelected) return;
    
    audio.playCardPlace();
    haptics.impact('light');
    
    const animatedCard = { ...state.drawnCard, animating: 'move' as const };
    setState(prev => ({ ...prev, drawnCard: animatedCard }));
    
    setTimeout(() => {
      setState(prev => ({
        ...prev,
        discardPile: [prev.drawnCard!, ...prev.discardPile],
        pendingPenaltyFlip: true,
      }));
      
      setTimeout(() => {
        setState(prev => ({ ...prev, drawnCard: null }));
      }, 100);
    }, GAME_ANIMATIONS.cardMove.duration);
  }, [state, audio, haptics]);

  /**
   * End player turn
   */
  const endTurn = useCallback(() => {
    setState(prev => ({ ...prev, currentPlayer: 'opponent' }));
  }, []);

  /**
   * Check if can replace card
   */
  const canReplaceCard = useCallback((index: number) => {
    return GameplayEngine.canReplaceCard(state.playerCards, index, state.drawnCard);
  }, [state.playerCards, state.drawnCard]);

  /**
   * Check if can skip turn
   */
  const canSkipTurn = useCallback(() => {
    return GameplayEngine.canSkipTurn(state.playerCards);
  }, [state.playerCards]);

  /**
   * Calculate current score
   */
  const calculateCurrentScore = useCallback((cards: GameCard[]) => {
    return GameplayEngine.calculateCurrentScore(cards);
  }, []);

  /**
   * Calculate final score
   */
  const calculateFinalScore = useCallback((cards: GameCard[]) => {
    return GameplayEngine.calculateScore(cards);
  }, []);

  return {
    state,
    actions: {
      handleCardClick,
      handleDrawCard,
      handleDiscardClick,
      handleDiscardDrawnCard,
      startNewGame,
      endTurn,
      canReplaceCard,
      canSkipTurn,
      calculateCurrentScore,
      calculateFinalScore,
    },
  };
}
