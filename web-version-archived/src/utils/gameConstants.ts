/**
 * Game Constants - Single Source of Truth
 * All game modes MUST use these exact values for parity
 */

import { EASING, DURATION } from "./AnimationController";

// Card values in the deck
export const CARD_VALUES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, -5] as const;

// Deck composition (for 6-player support)
export const DECK_COMPOSITION = {
  standard: 10, // 10 copies of each 0-12 card
  holeInOne: 6, // 6 copies of -5 card
} as const;

// Animation timings - EXACT values enforced across all modes
export const GAME_ANIMATIONS = {
  // Shuffle animations (Apple-grade polish)
  shuffle: {
    burstDuration: 150, // ms - cards expand outward
    collapseDuration: 200, // ms - cards collapse back
    totalDuration: 350, // ms - total shuffle flourish time
    cardCount: 20, // number of cards in flourish effect
  },

  // Card deal animations
  cardDeal: {
    staggerDelay: 50, // ms between each card deal
    arcDuration: 600, // ms for Bezier curve travel
    settleDuration: 150, // ms for landing bounce (scale 105% -> 100%)
  },

  // Card animations
  cardFlip: {
    duration: DURATION.cardFlip, // 300ms
    easing: EASING.emphasized,
  },
  cardMove: {
    duration: DURATION.cardMove, // 250ms
    easing: EASING.standard,
  },
  cardDraw: {
    duration: 250, // ms
    easing: EASING.standard,
  },

  // Selection feedback
  selectionHighlight: {
    delay: 0, // instant feedback on touch
    opacity: 0.2, // 20% blue overlay
    borderWidth: 2, // px solid border
  },

  // State transitions
  turnAdvance: {
    delay: 500, // ms before switching to next player
  },
  endRound: {
    delay: 1000, // ms before showing results
  },

  // AI timing (for solo mode)
  ai: {
    thinkTime: 3000, // ms
    thinkTimeQuick: 500, // ms (quick play)
    drawDelay: 3500, // ms
    drawDelayQuick: 250, // ms
    placeDelay: 3500, // ms
    placeDelayQuick: 500, // ms
  },
} as const;

// Gameplay rules
export const GAME_RULES = {
  cardsPerPlayer: 8,
  initialFlipCount: 2,
  columns: 4,
  rows: 2,
  turnTimeLimit: 45, // seconds (multiplayer)
  inactivityTimeout: 2 * 60 * 1000, // 2 minutes (triggers auto-run)
  disconnectTimeout: 5 * 60 * 1000, // 5 minutes
} as const;

// Scoring bonuses
export const SCORING_BONUSES = {
  twoMatchingColumns: -10,
  threeMatchingColumns: -15,
  fourMatchingColumns: -20,
  fourHoleInOnes: -10, // Extra bonus on top of -20 from values
} as const;

// Game phases
export type GamePhase = 'setup' | 'initial_flip' | 'playing' | 'ai_turn' | 'round_end' | 'game_end';
export type Player = 'player' | 'ai';

// Card interface - CANONICAL
export interface GameCard {
  value: number;
  revealed: boolean;
  animating?: 'flip' | 'move' | 'draw' | null;
}

// Validation
export const isValidCardValue = (value: number): boolean => {
  return CARD_VALUES.includes(value as any);
};

export const isValidCardIndex = (index: number): boolean => {
  return index >= 0 && index < GAME_RULES.cardsPerPlayer;
};
