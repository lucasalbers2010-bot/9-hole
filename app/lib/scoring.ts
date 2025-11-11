/**
 * Scoring Logic - Card values and score calculation for 9-Hole card game
 * Following Play Nine rules: vertical column matching cancels to 0, otherwise sum
 */

// Card values: 0-12 and 'HIO' (hole-in-one)
export const CARD_VALUES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 'HIO'] as const;

export interface GameCard {
  id: string;             // Unique identifier for React keying (prevents rendering bugs)
  value: number | 'HIO';  // Use 'HIO' string instead of -5 number for hole-in-one
  revealed: boolean;
}

/**
 * Create a shuffled deck for the game
 * Deck composition: 10 of each value (0-12), 6 copies of 'HIO'
 * Total: 136 cards
 */
export function createDeck(): GameCard[] {
  const deck: GameCard[] = [];
  const timestamp = Date.now();
  let cardIdCounter = 0;

  CARD_VALUES.forEach(value => {
    const count = value === 'HIO' ? 6 : 10;
    for (let i = 0; i < count; i++) {
      // Ensure truly unique IDs: counter + timestamp + random + loop index
      deck.push({
        id: `card_${cardIdCounter++}_${timestamp}_${i}_${Math.random().toString(36).substr(2, 11)}`,
        value,
        revealed: false
      });
    }
  });

  // Fisher-Yates shuffle
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  return deck;
}

/**
 * Helper: Get numeric value for a card
 */
function getCardValue(card: GameCard): number {
  return card.value === 'HIO' ? -5 : card.value;
}

/**
 * REMOVED: Duplicate scoring logic
 *
 * For actual scoring, use the canonical functions from lib/game/score.ts:
 * - computeLiveStrokes() for real-time score display
 * - computeFinalScore() for end-of-hole scoring
 * - revealAllCardsForScoring() to reveal all cards before final scoring
 *
 * This file now only contains utility functions for card management.
 */

/**
 * Get display value for a card
 */
export function getCardDisplay(card: GameCard): string {
  if (!card.revealed) return '?';
  if (card.value === 'HIO') return '⛳'; // Hole-in-one
  return card.value.toString();
}

/**
 * Check if all cards in a hand are revealed (hole is complete)
 */
export function isHandComplete(cards: GameCard[]): boolean {
  return cards.every(card => card.revealed);
}

/**
 * Get column index for a card index (0-7 → 0-3)
 */
export function getColumnIndex(cardIndex: number): number {
  return cardIndex % 4;
}

/**
 * Get the other card in the same column
 */
export function getColumnPair(cardIndex: number): number {
  // Top row (0-3) pairs with bottom row (4-7) and vice versa
  return cardIndex < 4 ? cardIndex + 4 : cardIndex - 4;
}

/**
 * Evaluate if a column has matching cards (both revealed)
 */
export function isMatchingColumn(cards: GameCard[], columnIndex: number): boolean {
  const topCard = cards[columnIndex];
  const bottomCard = cards[columnIndex + 4];

  const topVal = getCardValue(topCard);
  const botVal = getCardValue(bottomCard);

  return (
    topCard.revealed &&
    bottomCard.revealed &&
    topVal === botVal
  );
}

/**
 * Get color for card based on value (following 9-Hole theme)
 */
export function getCardColor(card: GameCard): string {
  if (!card.revealed) return '#8B0000';           // Dark red (face-down)
  if (card.value === 'HIO') return '#4ade80';     // Green (hole-in-one)
  if (card.value === 0) return '#3b82f6';         // Blue (zero)
  if (typeof card.value === 'number' && card.value >= 10) return '#dc2626';  // Bright red (high cards)
  return '#8B0000';                                // Dark red (mid-range)
}
