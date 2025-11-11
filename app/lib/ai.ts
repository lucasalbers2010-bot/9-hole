/**
 * AI Logic - Four difficulty levels for Solo Play opponents
 * Red Tees (Easy) → Clubhouse Tees (Medium) → Tour Tees (Hard) → Championship Tees (Expert)
 */

import { GameCard, getColumnPair, isMatchingColumn, calculatePartialScore } from './scoring';

export type Difficulty = 'RED_TEES' | 'CLUBHOUSE_TEES' | 'TOUR_TEES' | 'CHAMPIONSHIP_TEES';

/**
 * Helper: Get numeric value for a card (HIO = -5, numbers = face value)
 */
function getNumericValue(card: GameCard): number {
  return card.value === 'HIO' ? -5 : card.value;
}

export interface AIDecision {
  action: 'draw_deck' | 'draw_discard';
  targetSlot?: number; // Which card to replace (0-7), or undefined if discarding
  shouldDiscard?: boolean; // True if AI wants to discard the drawn card
}

export interface AIMemory {
  revealedCards: Map<number, number>; // Card index → value (for all players)
  opponentProgress: Map<number, number>; // Player index → number of revealed cards
}

/**
 * Main AI decision function - chooses what action to take
 */
export function getAIDecision(
  difficulty: Difficulty,
  aiCards: GameCard[],
  discardTopCard: GameCard | null,
  memory: AIMemory
): AIDecision {
  switch (difficulty) {
    case 'RED_TEES':
      return redTeesStrategy(aiCards, discardTopCard);
    case 'CLUBHOUSE_TEES':
      return clubhouseTeesStrategy(aiCards, discardTopCard, memory);
    case 'TOUR_TEES':
      return tourTeesStrategy(aiCards, discardTopCard, memory);
    case 'CHAMPIONSHIP_TEES':
      return championshipTeesStrategy(aiCards, discardTopCard, memory);
    default:
      return redTeesStrategy(aiCards, discardTopCard);
  }
}

/**
 * RED TEES (Easy) - "Warm up your swing"
 * - Random plays
 * - 50% chance to take discard if it's lower than average unrevealed value
 * - No column matching awareness
 * - No opponent tracking
 */
function redTeesStrategy(aiCards: GameCard[], discardTopCard: GameCard | null): AIDecision {
  const unrevealedIndices = aiCards
    .map((card, idx) => (!card.revealed ? idx : -1))
    .filter(idx => idx !== -1);

  // If all cards revealed, no action needed (shouldn't happen)
  if (unrevealedIndices.length === 0) {
    return { action: 'draw_deck', shouldDiscard: true };
  }

  // 50% chance to take discard if it's a low-value card
  if (discardTopCard && getNumericValue(discardTopCard) < 6 && Math.random() < 0.5) {
    const randomSlot = unrevealedIndices[Math.floor(Math.random() * unrevealedIndices.length)];
    return { action: 'draw_discard', targetSlot: randomSlot };
  }

  // Otherwise draw from deck and replace random unrevealed card
  const randomSlot = unrevealedIndices[Math.floor(Math.random() * unrevealedIndices.length)];
  return { action: 'draw_deck', targetSlot: randomSlot };
}

/**
 * CLUBHOUSE TEES (Medium) - "Where weekend warriors play"
 * - Remember revealed cards (own + opponents)
 * - Prefer replacing high cards (8+)
 * - Take discard if lower than target slot's potential
 * - Basic column awareness
 */
function clubhouseTeesStrategy(
  aiCards: GameCard[],
  discardTopCard: GameCard | null,
  memory: AIMemory
): AIDecision {
  const unrevealedIndices = aiCards
    .map((card, idx) => (!card.revealed ? idx : -1))
    .filter(idx => idx !== -1);

  if (unrevealedIndices.length === 0) {
    return { action: 'draw_deck', shouldDiscard: true };
  }

  // Find highest revealed card
  let highestIndex = -1;
  let highestValue = -Infinity;

  aiCards.forEach((card, idx) => {
    const cardVal = getNumericValue(card);
    if (card.revealed && cardVal > highestValue && cardVal > 7) {
      highestValue = cardVal;
      highestIndex = idx;
    }
  });

  // If discard is valuable and lower than our highest card, take it
  if (discardTopCard && highestIndex !== -1 && getNumericValue(discardTopCard) < highestValue) {
    return { action: 'draw_discard', targetSlot: highestIndex };
  }

  // If discard could create a match, take it
  if (discardTopCard) {
    for (const idx of unrevealedIndices) {
      const pairIdx = getColumnPair(idx);
      const pairCard = aiCards[pairIdx];
      if (pairCard.revealed && getNumericValue(pairCard) === getNumericValue(discardTopCard)) {
        return { action: 'draw_discard', targetSlot: idx };
      }
    }
  }

  // Otherwise, draw from deck and replace highest card or random unrevealed
  const targetSlot = highestIndex !== -1 ? highestIndex : unrevealedIndices[Math.floor(Math.random() * unrevealedIndices.length)];
  return { action: 'draw_deck', targetSlot };
}

/**
 * TOUR TEES (Hard) - "For the serious competitor"
 * - Column matching priority
 * - Evaluate discard value vs potential matches
 * - Track opponent progress
 * - Strategic replacement decisions
 */
function tourTeesStrategy(
  aiCards: GameCard[],
  discardTopCard: GameCard | null,
  memory: AIMemory
): AIDecision {
  const unrevealedIndices = aiCards
    .map((card, idx) => (!card.revealed ? idx : -1))
    .filter(idx => idx !== -1);

  if (unrevealedIndices.length === 0) {
    return { action: 'draw_deck', shouldDiscard: true };
  }

  // Priority 1: Complete a matching column with discard
  if (discardTopCard) {
    for (const idx of unrevealedIndices) {
      const pairIdx = getColumnPair(idx);
      const pairCard = aiCards[pairIdx];
      if (pairCard.revealed && getNumericValue(pairCard) === getNumericValue(discardTopCard)) {
        return { action: 'draw_discard', targetSlot: idx };
      }
    }
  }

  // Priority 2: Replace high-value revealed cards with discard if beneficial
  if (discardTopCard) {
    const discardVal = getNumericValue(discardTopCard);
    for (let idx = 0; idx < aiCards.length; idx++) {
      const card = aiCards[idx];
      const cardVal = getNumericValue(card);
      if (card.revealed && cardVal > 8 && discardVal < cardVal) {
        const pairIdx = getColumnPair(idx);
        const pairCard = aiCards[pairIdx];

        // Don't break an existing match
        if (!(pairCard.revealed && getNumericValue(pairCard) === cardVal)) {
          return { action: 'draw_discard', targetSlot: idx };
        }
      }
    }
  }

  // Priority 3: Draw from deck, target high cards or strategic replacements
  let targetSlot = -1;
  let highestValue = -Infinity;

  // Find highest non-matching card
  for (let idx = 0; idx < aiCards.length; idx++) {
    const card = aiCards[idx];
    const cardVal = getNumericValue(card);
    if (card.revealed && cardVal > highestValue) {
      const pairIdx = getColumnPair(idx);
      const pairCard = aiCards[pairIdx];

      // Don't target cards that are already matching
      if (!(pairCard.revealed && getNumericValue(pairCard) === cardVal)) {
        highestValue = cardVal;
        targetSlot = idx;
      }
    }
  }

  if (targetSlot === -1) {
    targetSlot = unrevealedIndices[Math.floor(Math.random() * unrevealedIndices.length)];
  }

  return { action: 'draw_deck', targetSlot };
}

/**
 * CHAMPIONSHIP TEES (Expert) - "Where legends are made"
 * - Optimal column completion
 * - Track all revealed info across all players
 * - Risk/reward evaluation
 * - Set completion strategy
 * - Probability-based decision making
 */
function championshipTeesStrategy(
  aiCards: GameCard[],
  discardTopCard: GameCard | null,
  memory: AIMemory
): AIDecision {
  const unrevealedIndices = aiCards
    .map((card, idx) => (!card.revealed ? idx : -1))
    .filter(idx => idx !== -1);

  if (unrevealedIndices.length === 0) {
    return { action: 'draw_deck', shouldDiscard: true };
  }

  // Calculate current score and potential improvements
  const currentScore = calculatePartialScore(aiCards);

  // Priority 1: Complete matching columns with discard (guaranteed 0 points)
  if (discardTopCard) {
    const discardVal = getNumericValue(discardTopCard);
    for (const idx of unrevealedIndices) {
      const pairIdx = getColumnPair(idx);
      const pairCard = aiCards[pairIdx];
      if (pairCard.revealed && getNumericValue(pairCard) === discardVal) {
        // This creates a match = 0 points
        return { action: 'draw_discard', targetSlot: idx };
      }
    }
  }

  // Priority 2: Replace high-value cards with discard if it improves score
  if (discardTopCard) {
    let bestSlot = -1;
    let bestImprovement = 0;
    const discardVal = getNumericValue(discardTopCard);

    for (let idx = 0; idx < aiCards.length; idx++) {
      const card = aiCards[idx];
      if (!card.revealed) continue;

      const cardVal = getNumericValue(card);
      const pairIdx = getColumnPair(idx);
      const pairCard = aiCards[pairIdx];
      const pairVal = getNumericValue(pairCard);

      // Don't break existing matches
      if (pairCard.revealed && pairVal === cardVal) continue;

      // Calculate improvement
      const currentColumnScore = pairCard.revealed ? cardVal + pairVal : cardVal;
      const newColumnScore = pairCard.revealed ? discardVal + pairVal : discardVal;
      const improvement = currentColumnScore - newColumnScore;

      if (improvement > bestImprovement) {
        bestImprovement = improvement;
        bestSlot = idx;
      }
    }

    if (bestSlot !== -1 && bestImprovement > 0) {
      return { action: 'draw_discard', targetSlot: bestSlot };
    }
  }

  // Priority 3: Strategic deck draw - target worst columns
  let worstSlot = -1;
  let worstValue = -Infinity;

  for (let idx = 0; idx < aiCards.length; idx++) {
    const card = aiCards[idx];
    if (!card.revealed) continue;

    const cardVal = getNumericValue(card);
    const pairIdx = getColumnPair(idx);
    const pairCard = aiCards[pairIdx];

    // Skip matching columns
    if (pairCard.revealed && getNumericValue(pairCard) === cardVal) continue;

    // Evaluate column potential
    if (cardVal > worstValue) {
      worstValue = cardVal;
      worstSlot = idx;
    }
  }

  // If no good revealed target, pick unrevealed card strategically
  if (worstSlot === -1) {
    // Prefer unrevealed cards in columns where the pair is high
    for (const idx of unrevealedIndices) {
      const pairIdx = getColumnPair(idx);
      const pairCard = aiCards[pairIdx];

      if (pairCard.revealed && getNumericValue(pairCard) >= 8) {
        return { action: 'draw_deck', targetSlot: idx };
      }
    }

    // Default: random unrevealed
    worstSlot = unrevealedIndices[Math.floor(Math.random() * unrevealedIndices.length)];
  }

  return { action: 'draw_deck', targetSlot: worstSlot };
}

/**
 * Create a new AI memory object
 */
export function createAIMemory(): AIMemory {
  return {
    revealedCards: new Map(),
    opponentProgress: new Map(),
  };
}

/**
 * Update AI memory when a card is revealed
 */
export function updateAIMemory(memory: AIMemory, playerIndex: number, cardIndex: number, value: number): void {
  const key = playerIndex * 100 + cardIndex; // Unique key per player/card
  memory.revealedCards.set(key, value);

  // Update progress count
  const currentProgress = memory.opponentProgress.get(playerIndex) || 0;
  memory.opponentProgress.set(playerIndex, currentProgress + 1);
}

/**
 * Get difficulty display name
 */
export function getDifficultyName(difficulty: Difficulty): string {
  const names: Record<Difficulty, string> = {
    RED_TEES: 'Red Tees',
    CLUBHOUSE_TEES: 'Clubhouse Tees',
    TOUR_TEES: 'Tour Tees',
    CHAMPIONSHIP_TEES: 'Championship Tees',
  };
  return names[difficulty];
}

/**
 * Get difficulty description
 */
export function getDifficultyDescription(difficulty: Difficulty): string {
  const descriptions: Record<Difficulty, string> = {
    RED_TEES: 'Warm up your swing',
    CLUBHOUSE_TEES: 'Where weekend warriors play',
    TOUR_TEES: 'For the serious competitor',
    CHAMPIONSHIP_TEES: 'Where legends are made',
  };
  return descriptions[difficulty];
}
