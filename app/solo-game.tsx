/**
 * Solo Game - Play Nine-style gameplay
 * 1 Human vs 1 AI opponent (simplified v1)
 * Follow Play Nine interaction patterns: tap deck → flip, tap card → replace
 */

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Pressable, Animated, useWindowDimensions, InteractionManager, Easing, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import Card from './components/Card';
import ScoreCard from './components/ScoreCard';
import ScreenBackground from './components/ScreenBackground';
import CenterToast from './components/CenterToast';
import {
  GameCard,
  createDeck,
  isHandComplete,
  getCardDisplay,
} from './lib/scoring';
import { computeLiveStrokes, computeFinalScore, revealAllCardsForScoring } from '../lib/game/score';
import {
  Difficulty,
  getAIDecision,
  createAIMemory,
  updateAIMemory,
  AIMemory,
} from './lib/ai';
import { getAIThinkDelay, LAYOUT, CARD_COLORS, ANIM } from './lib/anim';
import { pickAIName } from '../lib/game/names';
import { useGameStore, __storeId } from '../lib/state/gameStore';
import { getBoardLayout, BoardLayout, SIGN_TOP_OFFSET, MIN_BOTTOM_GUTTER, HEADER_H } from '../lib/layout';
import { type, fonts } from '../lib/theme/typography';

type GamePhase = 'setup' | 'playing' | 'hole_complete' | 'game_complete';
type CurrentPlayer = 'human' | 'ai';
type UIMode = 'IDLE' | 'HOLDING_DRAWN' | 'FORCED_FLIP';
type HoleFlow = 'DEAL_STARTER' | 'DEAL_OPPONENT' | 'PLAY_TURN';

// Golf sign image for title background (transparent)
const GolfSign = require('../assets/images/Golf_sign-no background.png');

// All layout constants now centralized in lib/layout.ts
// Use getBoardLayout() to get all positioning values

// BackButton component - always tappable, highest z-index
function BackButton() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const handleBack = () => {
    if (__DEV__) {
      console.log('[BACK] Button pressed');
    }
    try {
      // @ts-ignore - canGoBack may not be in types
      if (router.canGoBack?.()) {
        router.back();
      } else {
        router.replace('/');
      }
    } catch {
      router.replace('/');
    }
  };

  return (
    <Pressable
      onPress={handleBack}
      hitSlop={16}
      accessibilityRole="button"
      accessibilityLabel="Go back"
      style={{
        position: 'absolute',
        top: insets.top + 8,
        left: 12,
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        pointerEvents: 'auto',
      }}
    >
      <Text style={{ color: '#F2C84B', fontSize: 24, fontWeight: '600' }}>
        ←
      </Text>
    </Pressable>
  );
}

// ScoreboardButton component - mirrors BackButton on the right side
function ScoreboardButton({ onPress }: { onPress: () => void }) {
  const insets = useSafeAreaInsets();

  const handleScoreboard = () => {
    if (__DEV__) {
      console.log('[SCOREBOARD] Button pressed');
    }
    onPress();
  };

  return (
    <Pressable
      onPress={handleScoreboard}
      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      accessibilityRole="button"
      accessibilityLabel="View scorecard"
      style={{
        position: 'absolute',
        top: insets.top + 8,
        right: 12,
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        pointerEvents: 'auto',
      }}
    >
      <Text style={{
        color: '#FFD54F',
        fontSize: 26,
        fontWeight: '600',
        textShadowColor: 'rgba(0, 0, 0, 0.5)',
        textShadowOffset: { width: 1, height: 1 },
        textShadowRadius: 2,
      }}>
        ☰
      </Text>
    </Pressable>
  );
}

export default function SoloGame() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const windowDims = useWindowDimensions();

  // AI name - stable per match
  const aiName = useRef(pickAIName()).current;

  // Log store ID on mount for debugging
  useEffect(() => {
    if (__DEV__) {
      console.log('[STORE ID]', __storeId, 'file=SoloGame');
    }
  }, []);

  // Deterministic layout - enhanced with all positioning from centralized spec
  const layout = useMemo(
    () => getBoardLayout(windowDims, insets, titleBottomY, opponentHeaderTopY),
    [windowDims.width, windowDims.height, insets.top, insets.bottom, titleBottomY, opponentHeaderTopY]
  );

  // Dev-time layout guards - catch future UI breaks early
  useEffect(() => {
    if (!__DEV__) return;

    // Guard: Bottom gutter validation
    if (layout.gutterBottom < MIN_BOTTOM_GUTTER) {
      console.warn(
        `[LAYOUT GUARD] ⚠️ Bottom gutter too small: ${layout.gutterBottom}px < ${MIN_BOTTOM_GUTTER}px. ` +
        `Content may be clipped by device home indicator.`
      );
    }

    // Guard: Content overflow check
    const gridH = 2 * layout.cardH + layout.gapV;
    const totalBoardHeight =
      layout.contentTop +
      layout.headerAI +
      gridH +  // AI grid
      layout.pilesH +
      layout.headerYOU +
      gridH +  // YOU grid
      (6 * layout.gapV) + // 6 spacers
      layout.gutterBottom;

    if (totalBoardHeight > windowDims.height) {
      console.warn(
        `[LAYOUT GUARD] ⚠️ Content overflow detected: ${Math.round(totalBoardHeight)}px > ${windowDims.height}px. ` +
        `Cards may be clipped or scroll may be required.`
      );
    }

    // Guard: Negative content top (too aggressive overlap)
    if (layout.contentTop < 0) {
      console.warn(
        `[LAYOUT GUARD] ⚠️ Content top is negative: ${layout.contentTop}px. ` +
        `Content overlaps too aggressively with header.`
      );
    }

    // Info: Layout spec summary
    console.log('[LAYOUT SPEC v1]', {
      contentTop: layout.contentTop,
      signTop: layout.signTop,
      gradientY: layout.gradientY,
      gradientH: layout.gradientH,
      cardSize: `${layout.cardW}×${layout.cardH}`,
      gutterBottom: layout.gutterBottom,
      totalBoardHeight: Math.round(totalBoardHeight),
      availableHeight: windowDims.height,
      overflow: totalBoardHeight > windowDims.height,
    });
  }, [layout, windowDims.height]);

  // Game state
  const [gamePhase, setGamePhase] = useState<GamePhase>('setup');
  const [currentPlayer, setCurrentPlayer] = useState<CurrentPlayer>('human');
  const [currentHole, setCurrentHole] = useState(1);
  const totalHoles = 9;
  const difficulty: Difficulty = 'CLUBHOUSE_TEES'; // Default difficulty

  // Cards
  const [humanCards, setHumanCards] = useState<GameCard[]>([]);
  const [aiCards, setAICards] = useState<GameCard[]>([]);
  const [deck, setDeck] = useState<GameCard[]>([]);
  const [discardPile, setDiscardPile] = useState<GameCard[]>([]);
  const [drawnCard, setDrawnCard] = useState<GameCard | null>(null);
  const [drawnFrom, setDrawnFrom] = useState<'deck' | 'discard' | null>(null);
  const [deckTopCardFlipped, setDeckTopCardFlipped] = useState(false); // Play Nine: deck shows drawn card

  // Selection state
  const [selectedCardIndex, setSelectedCardIndex] = useState<number | null>(null);
  const [humanFlippedCount, setHumanFlippedCount] = useState(0);
  const [discardSelected, setDiscardSelected] = useState(false); // Play Nine: discard glow selection

  // Scores (real-time only - hole totals are in Zustand store)
  const [currentHumanScore, setCurrentHumanScore] = useState<number>(0); // Real-time score
  const [currentAIScore, setCurrentAIScore] = useState<number>(0); // Real-time score

  // AI memory
  const aiMemory = useRef<AIMemory>(createAIMemory());

  // Score animation
  const humanScoreScale = useRef(new Animated.Value(1)).current;
  const aiScoreScale = useRef(new Animated.Value(1)).current;

  // Draw card animation
  const drawnCardScale = useRef(new Animated.Value(1)).current;
  const drawnCardOpacity = useRef(new Animated.Value(1)).current;

  // Turn state (for draw → discard rule)
  const [mustFlipOnDiscard, setMustFlipOnDiscard] = useState(false);
  const [uiMode, setUIMode] = useState<UIMode>('IDLE'); // UI state machine

  // Deal phase state
  const [holeFlow, setHoleFlow] = useState<HoleFlow>('DEAL_STARTER');
  const [startingPlayer, setStartingPlayer] = useState<CurrentPlayer>('human');
  const [dealFlipsHuman, setDealFlipsHuman] = useState(0);
  const [dealFlipsAI, setDealFlipsAI] = useState(0);

  // Final round state (one more turn after first player finishes)
  type PlayerType = 'human' | 'ai';
  interface FinalRoundState {
    active: boolean;
    triggeredBy?: PlayerType;
    pending: PlayerType[];
    showCenterToast?: boolean;
  }
  const [finalRound, setFinalRound] = useState<FinalRoundState>({
    active: false,
    triggeredBy: undefined,
    pending: [],
    showCenterToast: false,
  });

  // Ref to store latest finalRound state (breaks closure dependency chain)
  const finalRoundRef = useRef(finalRound);

  // Refs to store latest card state (breaks closure dependency chain)
  const humanCardsRef = useRef<GameCard[]>([]);
  const aiCardsRef = useRef<GameCard[]>([]);

  // Close guards for idempotent hole close
  const [closingHole, setClosingHole] = useState(false);
  const [uiLocked, setUiLocked] = useState(false);

  // UI state
  const [message, setMessage] = useState('Tap 2 cards to flip and start');
  const [showScoreCard, setShowScoreCard] = useState(false);

  // Layout measurements for background positioning
  const [titleBottomY, setTitleBottomY] = useState(90);
  const [opponentHeaderTopY, setOpponentHeaderTopY] = useState(270);

  // Title measurements for responsive sign sizing
  const [titleDimensions, setTitleDimensions] = useState({ width: 140, height: 40 });

  // Animate score update (refined: gentle pulse, no harsh pop)
  const animateScoreUpdate = (isHuman: boolean) => {
    const scaleAnim = isHuman ? humanScoreScale : aiScoreScale;
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: ANIM.SCORE_POP_SCALE, // 8% larger (subtle)
        duration: ANIM.SCORE_POP_DURATION, // 250ms (slower)
        easing: ANIM.EASING.scorePop,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        speed: 6,        // Gentle spring back
        bounciness: 4,   // Minimal bounce
        useNativeDriver: true,
      }),
    ]).start();
  };

  // Defensive: ensure hand is always 8 cards with no undefined slots
  const EMPTY_CARD: GameCard = { value: 0, revealed: false };
  const ensure8 = (hand: GameCard[]) => {
    if (hand.length !== 8) {
      console.warn(`⚠️ Hand has ${hand.length} cards, expected 8. Padding with empty cards.`);
    }
    return Array.from({ length: 8 }, (_, i) => hand[i] ?? EMPTY_CARD);
  };

  // Dev logging for sign dimensions on mount (using centralized layout)
  useEffect(() => {
    if (__DEV__) {
      const SIGN_W = 418;
      const SIGN_H = 165;
      const SIGN_TITLE_FONT_SIZE = 28;
      console.log(`[SIGN] size=${SIGN_W}x${SIGN_H} font=${SIGN_TITLE_FONT_SIZE} top=${layout.signTop}`);
    }
  }, [layout.signTop]);

  // Keep ref in sync with latest finalRound state (breaks closure dependency chain)
  useEffect(() => {
    finalRoundRef.current = finalRound;
  }, [finalRound]);

  // Sync humanCards state to ref (avoids stale closures)
  useEffect(() => {
    humanCardsRef.current = humanCards;
  }, [humanCards]);

  // Sync aiCards state to ref (avoids stale closures)
  useEffect(() => {
    aiCardsRef.current = aiCards;
  }, [aiCards]);

  // Update real-time scores whenever cards change (using new Play Nine scoring rules)
  useEffect(() => {
    const newHumanScore = computeLiveStrokes(ensure8(humanCards));
    if (newHumanScore !== currentHumanScore) {
      setCurrentHumanScore(newHumanScore);
      animateScoreUpdate(true);
    }
  }, [humanCards]);

  useEffect(() => {
    const newAIScore = computeLiveStrokes(ensure8(aiCards));
    if (newAIScore !== currentAIScore) {
      setCurrentAIScore(newAIScore);
      animateScoreUpdate(false);
    }
  }, [aiCards]);

  // Authoritative watcher: single source of truth for hole closure
  // When final round is active and no pending turns remain, close the hole
  useEffect(() => {
    if (__DEV__) {
      console.log('[WATCHER] Effect fired', {
        finalRoundActive: finalRound.active,
        pendingLength: finalRound.pending.length,
        closingHole,
      });
    }

    if (!finalRound.active) return;
    if (finalRound.pending.length !== 0) return;
    if (closingHole) return; // idempotent guard

    if (__DEV__) {
      console.log('[WATCHER] ✅ Conditions met: Final round complete (pending=[]), triggering closeHoleNow');
    }

    // No delay - close immediately when conditions are met
    closeHoleNow();
  }, [finalRound.active, finalRound.pending.length, closingHole, closeHoleNow]);

  // Initialize hole
  const startNewHole = useCallback(() => {
    const newDeck = createDeck();

    // Deal 8 cards to each player - ALL UNREVEALED
    const humanHand = newDeck.slice(0, 8);
    const aiHand = newDeck.slice(8, 16);
    const remainingDeck = newDeck.slice(16);

    // Dev logging: Track initial deal
    if (__DEV__) {
      console.log('[INITIAL DEAL]', {
        humanHand: humanHand.map((c, i) => `[${i}]id=${c.id.slice(-8)} val=${c.value} rev=${c.revealed}`),
        aiHand: aiHand.map((c, i) => `[${i}]id=${c.id.slice(-8)} val=${c.value} rev=${c.revealed}`)
      });
    }

    // Determine starting player (alternates by hole)
    const starter: CurrentPlayer = currentHole % 2 === 1 ? 'human' : 'ai';

    setHumanCards(humanHand);
    setAICards(aiHand);
    setDeck(remainingDeck.slice(1));
    setDiscardPile([remainingDeck[0]]);
    setDrawnCard(null);
    setDrawnFrom(null);
    setDeckTopCardFlipped(false);
    setSelectedCardIndex(null);
    setHumanFlippedCount(0);
    setDiscardSelected(false);
    setCurrentHumanScore(0);
    setCurrentAIScore(0);
    setGamePhase('setup');

    // Initialize deal phase
    setStartingPlayer(starter);
    setCurrentPlayer(starter);
    setHoleFlow('DEAL_STARTER');
    setDealFlipsHuman(0);
    setDealFlipsAI(0);
    setUIMode('IDLE');
    setMustFlipOnDiscard(false);

    // Reset final round state for new hole
    setFinalRound({ active: false, triggeredBy: undefined, pending: [], showCenterToast: false });
    setClosingHole(false);
    setUiLocked(false);

    setMessage(starter === 'human' ? 'You start - Flip 2 cards' : 'AI starts - flipping 2 cards...');
    setShowScoreCard(false);
  }, [currentHole]);

  // Initialize game
  useEffect(() => {
    startNewHole();
  }, []);

  // Deal phase: flip one card during initial deal
  const dealFlipOne = (index: number) => {
    if (holeFlow !== 'DEAL_STARTER' && holeFlow !== 'DEAL_OPPONENT') return;

    const isHumanTurn = currentPlayer === 'human';
    const hand = isHumanTurn ? humanCards : aiCards;

    // Can't flip if already revealed or out of bounds
    if (!hand[index] || hand[index].revealed) return;

    // Flip the card
    const newHand = [...hand];
    newHand[index] = { ...newHand[index], revealed: true };

    if (isHumanTurn) {
      setHumanCards(newHand);
      const newCount = dealFlipsHuman + 1;
      setDealFlipsHuman(newCount);

      // Check if human finished 2 flips
      if (newCount >= 2) {
        if (holeFlow === 'DEAL_STARTER') {
          // Starter finished, opponent's turn
          setCurrentPlayer('ai');
          setHoleFlow('DEAL_OPPONENT');
          setMessage('AI flipping 2 cards...');
        } else {
          // Both finished, start real play with starter
          setCurrentPlayer(startingPlayer);
          setHoleFlow('PLAY_TURN');
          setGamePhase('playing');
          setMessage(startingPlayer === 'human' ? 'Your turn - Draw or take Discard' : "AI's turn...");
        }
      } else {
        setMessage(`Flip ${2 - newCount} more card${2 - newCount > 1 ? 's' : ''}`);
      }
    } else {
      setAICards(newHand);
      const newCount = dealFlipsAI + 1;
      setDealFlipsAI(newCount);

      // Check if AI finished 2 flips
      if (newCount >= 2) {
        if (holeFlow === 'DEAL_STARTER') {
          // Starter finished, opponent's turn
          setCurrentPlayer('human');
          setHoleFlow('DEAL_OPPONENT');
          setMessage('Your turn - Flip 2 cards');
        } else {
          // Both finished, start real play with starter
          setCurrentPlayer(startingPlayer);
          setHoleFlow('PLAY_TURN');
          setGamePhase('playing');
          setMessage(startingPlayer === 'human' ? 'Your turn - Draw or take Discard' : "AI's turn...");
        }
      }
    }
  };

  // AI deal automation: flip 2 random cards when it's AI's turn during deal
  useEffect(() => {
    if (currentPlayer !== 'ai') return;
    if (holeFlow !== 'DEAL_STARTER' && holeFlow !== 'DEAL_OPPONENT') return;
    if (dealFlipsAI >= 2) return; // Already finished

    const flipNextAICard = () => {
      // Find unrevealed AI cards
      const unrevealedIndices = aiCards
        .map((card, idx) => (card && !card.revealed ? idx : -1))
        .filter(idx => idx !== -1);

      if (unrevealedIndices.length === 0) return;

      // Pick random unrevealed card
      const randomIdx = unrevealedIndices[Math.floor(Math.random() * unrevealedIndices.length)];
      dealFlipOne(randomIdx);
    };

    // Flip with short delay for visual feedback
    const timer = setTimeout(flipNextAICard, 400);
    return () => clearTimeout(timer);
  }, [currentPlayer, holeFlow, dealFlipsAI, aiCards]);

  // Helper: Count face-down cards for a player
  const getFaceDownCount = (cards: GameCard[]): number => {
    return cards.filter(card => !card.revealed).length;
  };

  // Helper: Clear turn state after discard + optional flip
  const clearTurnAfterDiscard = () => {
    if (drawnCard) {
      setDiscardPile([drawnCard, ...discardPile]);
    }
    setDrawnCard(null);
    setDrawnFrom(null);
    setDeckTopCardFlipped(false);
    setMustFlipOnDiscard(false);
    setUIMode('IDLE');
    // Reset animations
    drawnCardScale.setValue(1);
    drawnCardOpacity.setValue(1);
    setMessage("AI's turn...");
    setCurrentPlayer('ai');
    setTimeout(executeAITurn, 800);
  };

  // Handle card tap during setup (flip initial 2 cards via deal phase)
  const handleSetupCardTap = (index: number) => {
    // During deal phase, only human can flip their own cards
    if (currentPlayer !== 'human') return;
    if (holeFlow !== 'DEAL_STARTER' && holeFlow !== 'DEAL_OPPONENT') return;

    dealFlipOne(index);
  };

  // Draw from deck (Play Nine: card flips ON deck, not separate UI)
  const handleDrawDeck = () => {
    if (gamePhase !== 'playing' || currentPlayer !== 'human') return;
    if (holeFlow !== 'PLAY_TURN') return; // Block during deal phase
    if (drawnCard) return; // Already drawn
    if (discardSelected) return; // Can't draw if discard is selected
    if (uiMode !== 'IDLE') return; // Can't draw when holding or in forced flip
    if (deck.length === 0) return;

    const drawn = deck[0];
    drawn.revealed = true; // Reveal the card for display on deck
    setDrawnCard(drawn);
    setDrawnFrom('deck');
    setDeckTopCardFlipped(true); // Show card face-up on deck
    setDeck(deck.slice(1));
    setMustFlipOnDiscard(true); // Set flag for draw → discard rule
    setUIMode('HOLDING_DRAWN');

    // Animate card draw (scale to 120%)
    drawnCardScale.setValue(1);
    Animated.spring(drawnCardScale, {
      toValue: ANIM.DRAW_SCALE, // 1.2
      friction: 8,
      tension: 100,
      useNativeDriver: true,
    }).start();

    setMessage('Replace a card or tap Discard');
  };

  // Tap discard pile (Play Nine: show glow, then select grid card)
  const handleTapDiscard = () => {
    if (gamePhase !== 'playing' || currentPlayer !== 'human') return;
    if (holeFlow !== 'PLAY_TURN') return; // Block during deal phase
    if (discardPile.length === 0) return;

    // If card already drawn from deck, discard it (draw → discard rule)
    if (drawnCard && drawnFrom === 'deck' && mustFlipOnDiscard) {
      const faceDownCount = getFaceDownCount(humanCards);

      if (faceDownCount > 1) {
        // Must flip one hidden card before ending turn
        setUIMode('FORCED_FLIP');
        setMessage('Flip a hidden card to complete your discard');
        return;
      }

      // faceDownCount === 1 or 0: allow skip (handled by Skip button in UI)
      // This case continues to allow discard without forced flip
      clearTurnAfterDiscard();
      return;
    }

    // Legacy path: discard drawn card without forced flip (from discard pile)
    if (drawnCard && drawnFrom === 'deck') {
      setDiscardPile([drawnCard, ...discardPile]);
      setDrawnCard(null);
      setDrawnFrom(null);
      setDeckTopCardFlipped(false);
      setMessage("AI's turn...");
      setCurrentPlayer('ai');
      setTimeout(executeAITurn, 800);
      return;
    }

    // Toggle discard selection (Play Nine: cyan glow)
    if (discardSelected) {
      // Cancel selection
      setDiscardSelected(false);
      setMessage('Tap deck or discard to draw');
    } else {
      // Select discard pile
      setDiscardSelected(true);
      setMessage('Tap a card in your grid to swap with discard');
    }
  };

  // Replace a card in human's hand
  const handleCardTap = (index: number) => {
    if (gamePhase === 'setup') {
      handleSetupCardTap(index);
      return;
    }

    if (gamePhase !== 'playing' || currentPlayer !== 'human') return;

    // Handle forced flip mode (draw → discard rule)
    if (uiMode === 'FORCED_FLIP') {
      // Only allow flipping face-down cards
      if (humanCards[index].revealed) {
        return; // Can't flip already revealed cards
      }

      // Flip the card
      const newCards = [...humanCards];
      newCards[index] = { ...newCards[index], revealed: true };
      setHumanCards(newCards);

      // Clear turn after forced flip
      clearTurnAfterDiscard();
      return;
    }

    // Play Nine: Handle discard selection first
    if (discardSelected && discardPile.length > 0) {
      const newCards = [...humanCards];
      const replacedCard = newCards[index];
      const discardCard = discardPile[0];

      newCards[index] = { ...discardCard, revealed: true };
      setHumanCards(newCards);

      // Swap: discard card goes to grid, grid card goes to discard (always reveal)
      setDiscardPile([{ ...replacedCard, revealed: true }, ...discardPile.slice(1)]);
      setDiscardSelected(false);

      // Use centralized turn-end logic
      handleTurnEnd('human', newCards);
      return;
    }

    // Play Nine: Handle deck draw
    if (!drawnCard) return;

    // Replace card with drawn card
    const newCards = [...humanCards];
    const replacedCard = newCards[index];
    newCards[index] = { ...drawnCard, revealed: true };
    setHumanCards(newCards);

    // Add replaced card to discard (always reveal)
    setDiscardPile([{ ...replacedCard, revealed: true }, ...discardPile]);
    setDrawnCard(null);
    setDrawnFrom(null);
    setDeckTopCardFlipped(false);
    setMustFlipOnDiscard(false); // Clear flag when placing card (not discarding)
    setUIMode('IDLE'); // Reset UI mode
    // Reset animations
    drawnCardScale.setValue(1);
    drawnCardOpacity.setValue(1);

    // Use centralized turn-end logic
    handleTurnEnd('human', newCards);
  };

  // AI turn logic - now async and returns a promise
  // Wrapped in useCallback to ensure latest handleTurnEnd is always used
  const executeAITurn = useCallback(async () => {
    const decision = getAIDecision(difficulty, aiCards, discardPile[0] || null, aiMemory.current);

    if (__DEV__) {
      console.log('[AI TURN START]', {
        decision,
        finalRound: finalRound.active,
        pending: finalRound.pending,
      });
    }

    // Wait for AI think delay
    await new Promise(resolve => setTimeout(resolve, getAIThinkDelay(difficulty)));

    // AI draws card
    let drawn: GameCard;
    if (decision.action === 'draw_discard' && discardPile.length > 0) {
      drawn = discardPile[0];
      setDiscardPile(discardPile.slice(1));
    } else {
      if (deck.length === 0) {
        // No cards left, end turn
        setCurrentPlayer('human');
        setMessage('Your turn - tap deck or discard');
        return;
      }
      drawn = deck[0];
      setDeck(deck.slice(1));
    }

    // Wait for draw animation
    await new Promise(resolve => setTimeout(resolve, 400));

    // AI replaces card
    const newAICards = [...aiCards];
    const targetSlot = decision.targetSlot ?? 0;
    const replacedCard = newAICards[targetSlot];
    newAICards[targetSlot] = { ...drawn, revealed: true };
    setAICards(newAICards);

    // Add replaced card to discard
    setDiscardPile([replacedCard, ...discardPile]);

    // Wait for replace animation and state to settle
    await new Promise(resolve => requestAnimationFrame(() =>
      InteractionManager.runAfterInteractions(resolve)
    ));

    if (__DEV__) {
      console.log('[AI TURN COMPLETE]', {
        newCards: newAICards.map(c => `${c.value}${c.revealed ? '✓' : '✗'}`),
        handComplete: isHandComplete(newAICards),
      });
    }

    // ALWAYS call handleTurnEnd after AI work is complete
    handleTurnEnd('ai', newAICards);
  }, [difficulty, aiCards, discardPile, deck, setDiscardPile, setDeck, setAICards, setCurrentPlayer, setMessage, handleTurnEnd]);

  // Wrapper to run AI turn with error handling
  const runAITurn = useCallback(async () => {
    setUiLocked(true);
    try {
      await executeAITurn();
    } catch (error) {
      if (__DEV__) {
        console.error('[AI TURN ERROR]', error);
      }
    } finally {
      setUiLocked(false);
    }
  }, [executeAITurn, setUiLocked]);

  // Final round helper: get other player
  const getOtherPlayer = (player: PlayerType): PlayerType => {
    return player === 'human' ? 'ai' : 'human';
  };

  // Final round helper: count face-down cards
  const faceDownCount = (player: PlayerType): number => {
    const cards = player === 'human' ? humanCards : aiCards;
    return cards.filter(card => !card.revealed).length;
  };

  // Bullet-proof idempotent hole close sequence
  // Wrapped in useCallback to prevent stale closures in effects
  const closeHoleNow = useCallback(async () => {
    if (closingHole) {
      if (__DEV__) {
        console.log('[CLOSE HOLE] Already closing, skipping duplicate call');
      }
      return;
    }

    if (__DEV__) {
      console.log('[CLOSE HOLE] Starting idempotent close sequence');
    }

    setClosingHole(true);
    setUiLocked(true);

    try {
      // Let any in-flight animations/state finish
      await new Promise<void>(r => requestAnimationFrame(() => r()));
      await new Promise<void>(r => InteractionManager.runAfterInteractions(() => r()));

      // 1) Snapshot current hands from refs (refs always have latest state)
      const humanNow = humanCardsRef.current;
      const aiNow = aiCardsRef.current;

      if (__DEV__) {
        console.log('[CLOSE HOLE] Hands snapshot (from refs)', {
          humanLength: humanNow.length,
          aiLength: aiNow.length,
          human: humanNow.map(c => `${c.value}${c.revealed ? '✓' : '✗'}`),
          ai: aiNow.map(c => `${c.value}${c.revealed ? '✓' : '✗'}`),
        });
      }

      // 2) Reveal all remaining face-down cards (pure mapping, immutable)
      const revealAll = (cards: GameCard[]): GameCard[] =>
        cards.map(c => c ? { ...c, revealed: true } : c);

      if (__DEV__) {
        const humanUnrevealed = humanNow.filter(c => !c.revealed).length;
        const aiUnrevealed = aiNow.filter(c => !c.revealed).length;
        console.log('[CLOSE HOLE] Before reveal', {
          humanUnrevealed,
          aiUnrevealed,
        });
      }

      const humanRevealed = revealAll(ensure8(humanNow));
      const aiRevealed = revealAll(ensure8(aiNow));

      setHumanCards(humanRevealed);
      setAICards(aiRevealed);

      if (__DEV__) {
        console.log('[CLOSE HOLE] Cards revealed', {
          human: humanRevealed.map(c => `${c.value}✓`),
          ai: aiRevealed.map(c => `${c.value}✓`),
        });
      }

      // Wait for card flip animations to complete (visual feedback for user)
      // Card flip animation takes ~300ms, so wait 800ms to ensure user sees all flips
      await new Promise<void>(r => setTimeout(() => r(), 800));

      // 3) Score using single source of truth
      const youScore = computeFinalScore(humanRevealed);
      const aiScore = computeFinalScore(aiRevealed);

      if (__DEV__) {
        console.log('[CLOSE HOLE] Scores computed', { youScore, aiScore });
      }

      // 4) Atomic write (Zustand store)
      const holeIdx = currentHole - 1;
      useGameStore.getState().commitHoleScore(holeIdx, youScore, aiScore);

      if (__DEV__) {
        const { humanHoleScores, aiHoleScores } = useGameStore.getState();
        console.log('[CLOSE HOLE] Scores committed to store', {
          holeIdx,
          storeYou: humanHoleScores[holeIdx],
          storeAI: aiHoleScores[holeIdx],
        });
      }

      // 5) Reset finalRound state
      setFinalRound({ active: false, triggeredBy: undefined, pending: [], showCenterToast: false });

      // Update UI state
      setGamePhase('hole_complete');
      setShowScoreCard(true);

      const winner = youScore < aiScore ? 'You' : youScore > aiScore ? 'AI' : 'Tie';
      setMessage(`Hole ${currentHole} complete! ${winner} win${winner !== 'AI' ? '' : 's'}! (You: ${youScore}, AI: ${aiScore})`);

      // Small delay so store update is visible to ScoreCard
      await new Promise<void>(r => setTimeout(() => r(), 60));

      if (__DEV__) {
        console.log('[CLOSE HOLE] Hole complete - scorecard overlay displayed');
      }

      // ScoreCard overlay is already visible via setShowScoreCard(true) above
      // No navigation needed - ScoreCard is a component, not a route

    } catch (err) {
      if (__DEV__) {
        console.error('[CLOSE HOLE ERROR]', err);
      }
      // Error occurred, but ScoreCard overlay should still be visible from setShowScoreCard(true)
      // No navigation needed
    } finally {
      setUiLocked(false);
      setClosingHole(false);
    }
  }, [
    closingHole,
    setClosingHole,
    setUiLocked,
    setHumanCards,
    setAICards,
    currentHole,
    setFinalRound,
    setGamePhase,
    setShowScoreCard,
    setMessage,
    router,
  ]);

  // Final round helper: handle turn end logic
  // Wrapped in useCallback, reads from ref to avoid stale closures
  const handleTurnEnd = useCallback((currentPlayer: PlayerType, updatedCards: GameCard[]) => {
    const isHandNowComplete = isHandComplete(updatedCards);

    // Read latest finalRound state from ref (breaks closure dependency chain)
    const fr = finalRoundRef.current;

    if (__DEV__) {
      console.log('[TURN END]', {
        player: currentPlayer,
        complete: isHandNowComplete,
        finalRoundActive: fr.active,
        finalRoundPending: fr.pending,
        finalRoundTriggeredBy: fr.triggeredBy,
      });

      // Detect stale state warning (should never happen with ref)
      if (currentPlayer === 'ai' && isHandNowComplete && !fr.active) {
        console.warn('[TURN END] ⚠️  POSSIBLE STALE STATE: AI completed hand but finalRound.active=false');
      }
    }

    // Trigger final round if this is the first completion
    if (!fr.active && isHandNowComplete) {
      const otherPlayer = getOtherPlayer(currentPlayer);

      setFinalRound({
        active: true,
        triggeredBy: currentPlayer,
        pending: [otherPlayer],
        showCenterToast: true,
      });
      setMessage('FINAL TURN');

      if (__DEV__) {
        console.log('[FINAL ROUND TRIGGERED]', {
          by: currentPlayer,
          pending: [otherPlayer],
        });
      }

      // Auto-hide toast after 2 seconds
      setTimeout(() => {
        setFinalRound(prev => ({ ...prev, showCenterToast: false }));
      }, 2000);

      // Give the other player their final turn
      setTimeout(() => {
        setCurrentPlayer(otherPlayer);
        if (otherPlayer === 'ai') {
          runAITurn(); // Use async wrapper
        } else {
          setMessage('Your final turn - tap deck or discard');
        }
      }, 1500);
      return;
    }

    // If final round is active
    if (fr.active) {
      const otherPlayer = getOtherPlayer(currentPlayer);

      // If current player just finished their pending final turn
      if (fr.pending.includes(currentPlayer)) {
        // Use functional update to avoid stale closures
        setFinalRound(fr => {
          if (!fr.active) return fr;
          if (!fr.pending.includes(currentPlayer)) return fr;
          const newPending = fr.pending.filter(p => p !== currentPlayer);

          if (__DEV__) {
            console.log('[FINAL TURN COMPLETED]', {
              player: currentPlayer,
              remainingPending: newPending,
              willTriggerClose: newPending.length === 0,
            });
          }

          return { ...fr, pending: newPending };
        });

        // Early return - authoritative watcher effect will handle the close
        // when pending becomes []
        return;
      }

      // If there are still pending turns, give the next player their turn
      if (fr.pending.includes(otherPlayer)) {
        setTimeout(() => {
          setCurrentPlayer(otherPlayer);
          if (otherPlayer === 'ai') {
            runAITurn(); // Use async wrapper
          } else {
            setMessage('Your final turn - tap deck or discard');
          }
        }, 800);
        return;
      }

      // If triggering player somehow acts again (shouldn't happen), skip their turn
      if (currentPlayer === fr.triggeredBy) {
        if (__DEV__) {
          console.warn('[FINAL ROUND] Triggering player tried to act again, skipping');
        }
        return;
      }
    }

    // Normal turn rotation (no final round logic applies)
    if (!isHandNowComplete) {
      const otherPlayer = getOtherPlayer(currentPlayer);
      setTimeout(() => {
        setCurrentPlayer(otherPlayer);
        if (otherPlayer === 'ai') {
          setTimeout(() => runAITurn(), 800);
        } else {
          setMessage('Your turn - tap deck or discard');
        }
      }, 800);
    }
  }, [setFinalRound, setMessage, setCurrentPlayer, runAITurn]);

  // Dev test button handler - instantly show scorecard with current state
  const handleDevTest = () => {
    if (__DEV__) {
      const { humanHoleScores, aiHoleScores } = useGameStore.getState();
      console.log('[DEV TEST] Current store state:', {
        humanHoleScores,
        aiHoleScores,
        storeId: __storeId
      });
      setShowScoreCard(true);
    }
  };

  // End hole and calculate scores (Play Nine: show ScoreCard)
  // Accept optional card arrays to avoid state timing issues
  const endHole = (humanCardsOverride?: GameCard[], aiCardsOverride?: GameCard[]) => {
    // Use provided cards or fall back to state
    const currentHumanCards = humanCardsOverride || humanCards;
    const currentAICards = aiCardsOverride || aiCards;

    // Hole index validation (holes are 1-based for display, 0-based for array indexing)
    const holeIdx = currentHole - 1; // Convert 1-based to 0-based

    if (__DEV__) {
      // Validate hole index is within bounds
      if (holeIdx < 0 || holeIdx >= totalHoles) {
        console.error(`[SCORING ERROR] Invalid hole index: ${holeIdx} (currentHole=${currentHole}, totalHoles=${totalHoles})`);
      }

      // IMMEDIATE STATE CAPTURE - log raw state before ANY processing
      console.log('[ENDHOLE ENTRY - RAW STATE]', {
        hole: currentHole,
        usingOverride: !!humanCardsOverride,
        humanCardsRaw: currentHumanCards.map((c, i) => `[${i}]=${c.value}${c.revealed?'✓':'✗'}`),
        aiCardsRaw: currentAICards.map((c, i) => `[${i}]=${c.value}${c.revealed?'✓':'✗'}`),
        humanCardCount: currentHumanCards.length,
        aiCardCount: currentAICards.length
      });
    }

    // 1) Reveal all cards for scoring (ensures deterministic final score)
    const finalAI = revealAllCardsForScoring(ensure8(currentAICards));
    const finalYOU = revealAllCardsForScoring(ensure8(currentHumanCards));

    // Dev logging: Show exact card values before scoring
    if (__DEV__) {
      console.log('[BEFORE SCORING - YOUR HAND]', {
        cards: finalYOU.map((c, i) => ({
          index: i,
          value: c?.value,
          revealed: c?.revealed,
          column: Math.floor(i / 4) === 0 ? 'top' : 'bottom',
          columnIndex: i % 4
        }))
      });
    }

    // 2) Compute final scores using live stroke logic (SINGLE SOURCE OF TRUTH)
    // Use computeLiveStrokes on fully-revealed hands to match what user sees
    const aiScore = computeLiveStrokes(finalAI);
    const youScore = computeLiveStrokes(finalYOU);

    // Update UI state with revealed hands
    setAICards(finalAI);
    setHumanCards(finalYOU);

    // 3) Atomic store write (replace-by-index, both players committed together)
    const commitHoleScore = useGameStore.getState().commitHoleScore;
    commitHoleScore(holeIdx, youScore, aiScore);

    // 4) Verify write immediately before navigation (dev only)
    if (__DEV__) {
      const { humanHoleScores, aiHoleScores } = useGameStore.getState();
      const writtenYou = humanHoleScores[holeIdx];
      const writtenAI = aiHoleScores[holeIdx];

      console.log('[VERIFY BEFORE NAV]', {
        holeIdx,
        computedYou: youScore,
        computedAI: aiScore,
        writtenYou,
        writtenAI,
        storeId: __storeId
      });

      // Verify exact match
      if (writtenYou !== youScore || writtenAI !== aiScore) {
        console.error('[SCORING ERROR] Write verification failed!', {
          computed: { you: youScore, ai: aiScore },
          written: { you: writtenYou, ai: writtenAI }
        });
      } else {
        console.log(`✅ [SCORING OK] Hole ${currentHole}: Store write verified`);
      }
    }

    setGamePhase('hole_complete');
    setShowScoreCard(true); // Show Play Nine style score card

    const winner = youScore < aiScore ? 'You' : youScore > aiScore ? 'AI' : 'Tie';
    setMessage(`Hole ${currentHole} complete! ${winner} win${winner !== 'AI' ? '' : 's'}! (You: ${youScore}, AI: ${aiScore})`);

    // 5) Navigate only after interactions (guarantees React painted)
    InteractionManager.runAfterInteractions(() => {
      // ScoreCard will read from store on focus
    });
  };

  // Continue to next hole
  const continueToNextHole = () => {
    if (currentHole < totalHoles) {
      setCurrentHole(currentHole + 1);
      startNewHole();
    } else {
      endGame();
    }
  };

  // End game
  const endGame = () => {
    // Read from store (single source of truth)
    const { humanHoleScores, aiHoleScores } = useGameStore.getState();
    const humanTotal = humanHoleScores.filter(s => typeof s === 'number').reduce((sum, score) => sum + score, 0);
    const aiTotal = aiHoleScores.filter(s => typeof s === 'number').reduce((sum, score) => sum + score, 0);

    if (__DEV__) {
      console.log('[END GAME]', {
        humanScores: humanHoleScores,
        aiScores: aiHoleScores,
        humanTotal,
        aiTotal
      });
    }

    setGamePhase('game_complete');
    const winner = humanTotal < aiTotal ? 'You won' : humanTotal > aiTotal ? 'AI won' : 'Tie game';
    setMessage(`${winner}! Final: You ${humanTotal}, AI ${aiTotal}`);
  };

  // Create dynamic styles that use responsive layout
  const dynamicStyles = useMemo(() => ({
    humanCard: {
      width: layout.cardW,
      height: layout.cardH,
      borderRadius: LAYOUT.CARD_RADIUS,
      borderWidth: 2,
      borderColor: '#D4AF37',
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
    },
    aiCard: {
      width: layout.cardW,
      height: layout.cardH,
      borderRadius: LAYOUT.CARD_RADIUS,
      borderWidth: 2,
      borderColor: '#666',
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
    },
    pile: {
      width: layout.pileW,
      height: layout.pileH,
      borderRadius: LAYOUT.CARD_RADIUS,
      borderWidth: 2,
      borderColor: '#D4AF37',
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
      backgroundColor: '#1a1a1a',
    },
    cardText: {
      fontSize: layout.fontSize,
      fontWeight: 'bold' as const,
      color: '#fff',
    },
    pileText: {
      fontSize: layout.pileFontSize,
      fontWeight: 'bold' as const,
      color: '#fff',
    },
    row: {
      flexDirection: 'row' as const,
      justifyContent: 'center' as const,
      gap: layout.gapH,
      marginBottom: layout.gapV,
    },
    cardGrid: {
      gap: layout.gapV,
    },
  }), [layout]);

  return (
    <View style={{ flex: 1, backgroundColor: '#0b0f0b' }} pointerEvents="box-none">
      {/* Background must be at root so it ignores board side gutters */}
      <ScreenBackground
        titleBottomY={titleBottomY}
        opponentHeaderTopY={opponentHeaderTopY}
      />

      {/* Hide Expo Router header */}
      <Stack.Screen options={{ headerShown: false }} />

      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        {/* Play Nine Style ScoreCard - reads directly from store */}
        {showScoreCard && (
          <ScoreCard
            currentHole={currentHole}
            totalHoles={totalHoles}
            playerName="Lucas Albers"
            aiName={aiName}
            onContinue={continueToNextHole}
          />
        )}

        {/* Header with centered sign and title */}
        <View style={styles.header} pointerEvents="box-none">
          <View style={[styles.titleContainer, { top: layout.signTop }]}>
            <Image source={GolfSign} style={styles.golfSign} />
            <Text style={styles.holeText}>Hole {currentHole}</Text>
          </View>
        </View>

        {/* Game Board - NO SCROLL, intrinsic fit */}
        <View style={[styles.boardContainer, { paddingTop: layout.contentTop, paddingHorizontal: layout.sideMargin, paddingBottom: layout.gutterBottom }]}>

        {/* AI Grid (Top) */}
        <View style={styles.playerSection}>
          {/* Top spacer for symmetry */}
          <View style={{ height: layout.gapV }} />
          <View
            testID="aiHeader"
            style={styles.headerBlock}
            onLayout={(e) => {
              e.target.measure((x, y, width, height, pageX, pageY) => {
                setOpponentHeaderTopY(pageY);
              });
            }}
          >
            {/* Left: Avatar */}
            <View style={[
              styles.avatar,
              {
                width: layout.avatarSize,
                height: layout.avatarSize,
                borderRadius: layout.avatarSize / 2,
              }
            ]} />
            {/* Right: Two-line text stack */}
            <View style={styles.textStack}>
              <Text
                style={[type.playerName, { fontSize: layout.nameFont, color: '#F2C84B' }]}
                numberOfLines={1}
                ellipsizeMode="tail"
                allowFontScaling={false}
              >
                {aiName}
              </Text>
              <Animated.Text
                style={[
                  type.strokesLabel,
                  { fontSize: layout.strokesFont, color: '#ddd', transform: [{ scale: aiScoreScale }] }
                ]}
                numberOfLines={1}
                allowFontScaling={false}
              >
                Strokes: {currentAIScore}
              </Animated.Text>
            </View>
          </View>
          {/* Bottom spacer - matches top for symmetry */}
          <View style={{ height: layout.gapV }} />
          <View style={dynamicStyles.cardGrid}>
            <View style={dynamicStyles.row}>
              {aiCards.slice(0, 4).map((card, index) => (
                <View key={card.id} style={styles.cardWrapper}>
                  <View style={[dynamicStyles.aiCard, { backgroundColor: card.revealed ? '#8B0000' : '#8B0000' }]}>
                    <Text style={dynamicStyles.cardText}>{card.revealed ? getCardDisplay(card) : '?'}</Text>
                  </View>
                </View>
              ))}
            </View>
            <View style={dynamicStyles.row}>
              {aiCards.slice(4, 8).map((card, index) => (
                <View key={card.id} style={styles.cardWrapper}>
                  <View style={[dynamicStyles.aiCard, { backgroundColor: card.revealed ? '#8B0000' : '#8B0000' }]}>
                    <Text style={dynamicStyles.cardText}>{card.revealed ? getCardDisplay(card) : '?'}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Center: Deck and Discard - Transparent */}
        <View style={{ height: layout.gapV }} />
        <View style={styles.centerRow}>
          {/* Deck - Label inside card */}
          <View style={{ alignItems: 'center' }}>
            <Animated.View
              style={{
                transform: [{ scale: deckTopCardFlipped && drawnCard ? drawnCardScale : 1 }],
              }}
            >
              <TouchableOpacity
                style={[
                  dynamicStyles.pile,
                  uiMode === 'HOLDING_DRAWN' && styles.drawnCardHighlight
                ]}
                onPress={handleDrawDeck}
                disabled={gamePhase !== 'playing' || currentPlayer !== 'human' || drawnCard !== null || discardSelected || uiMode !== 'IDLE'}
              >
                {deckTopCardFlipped && drawnCard ? (
                  <Text style={dynamicStyles.pileText} numberOfLines={1} allowFontScaling={false}>
                    {getCardDisplay(drawnCard)}
                  </Text>
                ) : (
                  <>
                    <Text style={dynamicStyles.pileText} numberOfLines={1} allowFontScaling={false}>
                      🂠
                    </Text>
                    <Text style={[type.uiLabel, { fontSize: 12, color: '#ddd' }]} numberOfLines={1} allowFontScaling={false}>
                      Deck
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </Animated.View>
          </View>

          {/* Discard - Label inside card */}
          <View style={{ alignItems: 'center' }}>
            <TouchableOpacity
              style={[
                dynamicStyles.pile,
                discardSelected && styles.pileSelected
              ]}
              onPress={handleTapDiscard}
              disabled={gamePhase !== 'playing' || currentPlayer !== 'human'}
            >
              <Text style={dynamicStyles.pileText} numberOfLines={1} allowFontScaling={false}>
                {discardPile.length > 0 ? getCardDisplay({ ...discardPile[0], revealed: true }) : '?'}
              </Text>
              <Text style={[type.uiLabel, { fontSize: 12, color: '#ddd' }]} numberOfLines={1} allowFontScaling={false}>
                Discard
              </Text>
            </TouchableOpacity>
            {/* Skip Flip button (only when mustFlipOnDiscard && faceDownCount === 1) */}
            {mustFlipOnDiscard && drawnCard && drawnFrom === 'deck' && getFaceDownCount(humanCards) === 1 && (
              <TouchableOpacity
                style={styles.skipFlipButton}
                onPress={clearTurnAfterDiscard}
              >
                <Text style={[type.uiLabel, { color: '#fff' }]} numberOfLines={1} allowFontScaling={false}>
                  Skip flip
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
        <View style={{ height: layout.gapV }} />

        {/* Human Grid (Bottom) */}
        <View style={styles.playerSection}>
          {/* Top spacer for symmetry */}
          <View style={{ height: layout.gapV }} />
          <View
            testID="youHeader"
            style={styles.headerBlock}
          >
            {/* Left: Avatar */}
            <View style={[
              styles.avatar,
              styles.humanAvatar,
              {
                width: layout.avatarSize,
                height: layout.avatarSize,
                borderRadius: layout.avatarSize / 2,
              }
            ]} />
            {/* Right: Two-line text stack */}
            <View style={styles.textStack}>
              <Text
                style={[type.playerName, { fontSize: layout.nameFont, color: '#F2C84B' }]}
                numberOfLines={1}
                ellipsizeMode="tail"
                allowFontScaling={false}
              >
                You
              </Text>
              <Animated.Text
                style={[
                  type.strokesLabel,
                  { fontSize: layout.strokesFont, color: '#ddd', transform: [{ scale: humanScoreScale }] }
                ]}
                numberOfLines={1}
                allowFontScaling={false}
              >
                Strokes: {currentHumanScore}
              </Animated.Text>
            </View>
          </View>
          {/* Bottom spacer - matches top for symmetry */}
          <View style={{ height: layout.gapV }} />
          <View style={dynamicStyles.cardGrid}>
            <View style={dynamicStyles.row}>
              {humanCards.slice(0, 4).map((card, index) => (
                <TouchableOpacity
                  key={card.id}
                  style={[
                    styles.cardWrapper,
                    uiMode === 'FORCED_FLIP' && card.revealed && { opacity: 0.5 }
                  ]}
                  onPress={() => handleCardTap(index)}
                  activeOpacity={0.7}
                >
                  <View style={[
                    dynamicStyles.humanCard,
                    { backgroundColor: card.revealed ? '#8B0000' : '#8B0000' },
                    uiMode === 'FORCED_FLIP' && !card.revealed && styles.forcedFlipHighlight
                  ]}>
                    <Text style={dynamicStyles.cardText}>{getCardDisplay(card)}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
            <View style={dynamicStyles.row}>
              {humanCards.slice(4, 8).map((card, index) => (
                <TouchableOpacity
                  key={card.id}
                  style={[
                    styles.cardWrapper,
                    uiMode === 'FORCED_FLIP' && card.revealed && { opacity: 0.5 }
                  ]}
                  onPress={() => handleCardTap(index + 4)}
                  activeOpacity={0.7}
                >
                  <View style={[
                    dynamicStyles.humanCard,
                    { backgroundColor: card.revealed ? '#8B0000' : '#8B0000' },
                    uiMode === 'FORCED_FLIP' && !card.revealed && styles.forcedFlipHighlight
                  ]}>
                    <Text style={dynamicStyles.cardText}>{getCardDisplay(card)}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Hole Complete Actions */}
        {gamePhase === 'hole_complete' && (
          <View style={styles.actionSection}>
            <TouchableOpacity style={styles.primaryButton} onPress={continueToNextHole}>
              <Text style={styles.primaryButtonText}>
                {currentHole < totalHoles ? 'Next Hole' : 'View Final Results'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Game Complete Actions */}
        {gamePhase === 'game_complete' && (
          <View style={styles.actionSection}>
            <TouchableOpacity style={styles.primaryButton} onPress={() => {
              setCurrentHole(1);
              // Reset store to empty arrays for new game
              useGameStore.setState({
                humanHoleScores: Array(9).fill(undefined),
                aiHoleScores: Array(9).fill(undefined),
                scoreWriteVersion: 0,
              });
              startNewHole();
            }}>
              <Text style={styles.primaryButtonText}>New Game</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryButton} onPress={() => router.back()}>
              <Text style={styles.secondaryButtonText}>Back to Menu</Text>
            </TouchableOpacity>
          </View>
        )}

      </View>

      </SafeAreaView>

      {/* Final Round Toast - Absolute positioned overlay, no layout reflow */}
      <CenterToast
        visible={finalRound.active && !!finalRound.showCenterToast}
        message="FINAL TURN"
        duration={2000}
        zIndex={80}
      />

      {/* Back Button - Always tappable, highest z-index */}
      <BackButton />

      {/* Scoreboard Button - Mirrors back button on right, opens scorecard mid-hole */}
      <ScoreboardButton onPress={() => setShowScoreCard(true)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  header: {
    height: HEADER_H,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    backgroundColor: 'transparent',
    zIndex: 20,
  },
  backBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: {
    color: '#F2C84B',
    fontSize: 24,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#F2C84B',
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  headerSpacer: {
    width: 32,
  },
  titleContainer: {
    position: 'absolute',
    left: 56,
    right: 56,
    height: 165,
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
    zIndex: 2,
  },
  golfSign: {
    width: 418,
    height: 165,
    resizeMode: 'contain',
    position: 'absolute',
    top: 0,
    left: '50%',
    transform: [{ translateX: -209 }],
    opacity: 1,
  },
  holeText: {
    fontSize: 28,
    lineHeight: 38,
    letterSpacing: 0.4,
    color: '#E8C25A',
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
    fontFamily: fonts.heading,
    zIndex: 3,
  },
  boardContainer: {
    flex: 1,
    width: '100%',
    // paddingHorizontal will be set dynamically from layout.sideMargin
  },
  playerSection: {
    paddingHorizontal: 0, // Removed - using centered layout with calculated gutters
    paddingVertical: 0, // Remove - using explicit spacer Views instead
  },
  headerBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    // Dimensions set dynamically from layout.avatarSize
    backgroundColor: '#dc2626',
    justifyContent: 'center',
    alignItems: 'center',
  },
  humanAvatar: {
    backgroundColor: '#4ade80',
  },
  textStack: {
    flexShrink: 1,
    marginLeft: 10,
    justifyContent: 'center',
  },
  playerName: {
    // fontSize set dynamically from layout.nameFont
    fontWeight: '700',
    color: '#fff',
    lineHeight: 20,
  },
  strokesText: {
    // fontSize set dynamically from layout.strokesFont
    fontWeight: '700',
    color: CARD_COLORS.STROKE_COLOR,
    lineHeight: 18,
  },
  cardWrapper: {
    // Wrapper for future animations
  },
  centerRow: {
    flexDirection: 'row',
    alignSelf: 'center',
    alignItems: 'center',
    gap: 16,
    backgroundColor: 'transparent',
  },
  pileSelected: {
    borderColor: CARD_COLORS.DISCARD_GLOW, // Play Nine: cyan glow when selected
    borderWidth: 4,
    shadowColor: CARD_COLORS.DISCARD_GLOW,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 12,
  },
  pileLabel: {
    position: 'absolute',
    bottom: -15,
    color: '#9ca3af',
    fontSize: 11,
    textAlign: 'center',
  },
  inlinePileLabel: {
    position: 'absolute',
    bottom: 4,
    color: '#9ca3af',
    fontSize: 9,
    fontWeight: '600',
    textAlign: 'center',
  },
  drawnCardSection: {
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#4ade80',
    marginHorizontal: 20,
    borderRadius: 8,
    marginBottom: 10,
  },
  drawnLabel: {
    color: '#1a1a1a',
    fontSize: 18,
    fontWeight: 'bold',
  },
  actionSection: {
    padding: 12,
    gap: 15,
  },
  primaryButton: {
    backgroundColor: '#D4AF37',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#1a1a1a',
    fontSize: 18,
    fontWeight: 'bold',
  },
  secondaryButton: {
    backgroundColor: '#2a2a2a',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#D4AF37',
  },
  secondaryButtonText: {
    color: '#D4AF37',
    fontSize: 18,
    fontWeight: 'bold',
  },
  skipFlipButton: {
    marginTop: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: '#4ade80',
    borderRadius: 6,
    alignItems: 'center',
  },
  skipFlipText: {
    color: '#1a1a1a',
    fontSize: 11,
    fontWeight: '600',
  },
  forcedFlipHighlight: {
    borderColor: '#4ade80',
    borderWidth: 3,
    shadowColor: '#4ade80',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 8,
    elevation: 8,
  },
  drawnCardHighlight: {
    borderColor: '#D4AF37',
    borderWidth: 3,
    shadowColor: '#D4AF37',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 12,
  },
});
