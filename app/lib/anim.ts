/**
 * Animation Constants - Centralized timing and easing for Play Nine-style animations
 * All animations use these consistent values for a polished, uniform feel
 */

import { Easing } from 'react-native';

export const ANIM = {
  // Card flip (Play Nine spec: 300ms with 3D perspective)
  FLIP_DURATION: 300,

  // Card swap choreography (Play Nine spec: synchronized 400ms)
  SWAP_DURATION: 400,

  // Card draw to holding area (Play Nine spec: 250ms with scale to 120%)
  DRAW_DURATION: 250,
  DRAW_SCALE: 1.2,              // Scale up when held

  // Card dealing sequence (Play Nine spec: 50ms stagger, <1.5s total)
  DEAL_STAGGER: 50,              // Delay between each card
  DEAL_DURATION: 400,            // Duration of each card's travel with Bezier curve
  DEAL_ANTICIPATION: 10,         // Brief lift before deal

  // Card settling physics (Play Nine spec: overshoot to 105%)
  SETTLE_DURATION: 100,
  SETTLE_SCALE: 1.05,

  // Score pop animation (refined: subtle pulse, no harsh pop)
  SCORE_POP_DURATION: 250,       // Slower growth for smoothness
  SCORE_POP_SCALE: 1.08,         // Only 8% larger (subtle pulse)

  // Discard selection glow
  DISCARD_GLOW_DURATION: 150,

  // Deck interaction feedback
  DECK_PRESS_SCALE: 0.95,        // Depress to 95% when tapped
  DECK_PRESS_DURATION: 100,

  // AI thinking delays (per difficulty)
  AI_THINK: {
    RED_TEES: { min: 600, max: 700 },           // Red Tees - slowest
    CLUBHOUSE_TEES: { min: 500, max: 600 },     // Clubhouse Tees
    TOUR_TEES: { min: 400, max: 500 },          // Tour Tees
    CHAMPIONSHIP_TEES: { min: 300, max: 400 },  // Championship Tees - fastest
  },

  // Easing functions (Play Nine spec precision)
  EASING: {
    flip: Easing.inOut(Easing.ease),     // Ease-in-out for 3D flip
    swap: Easing.out(Easing.quad),       // Smooth swap movement
    deal: Easing.out(Easing.cubic),      // Bezier curve for dealing
    settle: Easing.out(Easing.back(1.5)), // Overshoot settling
    scorePop: Easing.out(Easing.quad),   // Smooth subtle pulse (no bounce)
    deckPress: Easing.out(Easing.quad),  // Deck tactile feedback
    bezier: Easing.bezier(0.25, 0.46, 0.45, 0.94), // Custom Bezier for arcs
  },

  // Visual feedback
  HAPTIC_LIGHT: 'light' as const,
  HAPTIC_MEDIUM: 'medium' as const,
  HAPTIC_HEAVY: 'heavy' as const,
} as const;

/**
 * Generate a random delay within AI thinking range
 */
export function getAIThinkDelay(difficulty: 'RED_TEES' | 'CLUBHOUSE_TEES' | 'TOUR_TEES' | 'CHAMPIONSHIP_TEES'): number {
  const range = ANIM.AI_THINK[difficulty];
  return Math.random() * (range.max - range.min) + range.min;
}

/**
 * Card color constants matching 9-Hole branding
 */
export const CARD_COLORS = {
  FACE_DOWN: '#8B0000',      // Dark red for face-down cards
  HOLE_IN_ONE: '#4ade80',    // Green for -5 (⛳)
  ZERO: '#3b82f6',           // Blue for 0
  HIGH_CARD: '#dc2626',      // Bright red for 10+
  DEFAULT: '#8B0000',        // Dark red for 1-9
  SELECTED: '#D4AF37',       // Gold for selected/highlighted
  DISCARD_GLOW: '#4FC3F7',   // Bright cyan blue for discard selection (Play Nine style)
  STROKE_COLOR: '#FFD700',   // Yellow/gold for stroke count display
} as const;

/**
 * Discard selection glow styling
 */
export const DISCARD_GLOW = {
  COLOR: '#4FC3F7',          // Bright cyan blue
  WIDTH: 4,                  // Border width in pixels
  OPACITY: 1.0,              // Full opacity
} as const;

/**
 * Layout constants for consistent spacing
 */
export const LAYOUT = {
  CARD_WIDTH: 70,
  CARD_HEIGHT: 95,
  CARD_RADIUS: 8,
  CARD_BORDER: 2,
  GRID_GAP: 3,
  SECTION_PADDING: 8,
  HEADER_HEIGHT: 100,
} as const;
