/**
 * Play Nine Scoring Rules
 *
 * - Number cards: face value 0–12
 * - Hole-in-One (HIO) cards: -5 points each
 * - Column cancel: If both cards in a vertical column are revealed and equal, column = 0
 * - Grid layout: 2x4 grid with 4 columns, indices [0-3] top row, [4-7] bottom row
 * - Defensive: handles null/undefined cards (treats as 0, no crashes)
 */

export type Card = {
  value: number | 'HIO';     // 'HIO' denotes Hole-in-One (-5)
  revealed: boolean;
};

export type MaybeCard = Card | null | undefined;

export type Hand = MaybeCard[];    // length 8 expected, indices [0..7], arranged 4 columns x 2 rows

/**
 * Helper: Returns the numeric value of a card (ignoring revealed state).
 * Treats null/undefined as 0.
 */
function valueOf(c: MaybeCard): number {
  if (!c) return 0;
  return c.value === 'HIO' ? -5 : (c.value as number);
}

/**
 * Helper: Returns the point value of a card when revealed.
 * Unrevealed or missing cards contribute 0 in live counter.
 */
export function revealedCardPoints(c: MaybeCard): number {
  if (!c) return 0;                        // missing card contributes 0
  if (!c.revealed) return 0;               // unrevealed contributes 0 in live counter
  return c.value === 'HIO' ? -5 : (c.value as number);
}

// Helper accessors for grid positions
const TOP = (hand: Hand, col: number) => hand[col];
const BOT = (hand: Hand, col: number) => hand[col + 4];

/**
 * Compute LIVE strokes (for header display during play)
 * - Unrevealed or missing cards contribute 0
 * - Column cancel only applies if BOTH cards in column are present, revealed AND equal
 *
 * @param hand - Array of 8 cards, [0-3] = top row, [4-7] = bottom row
 * @returns Current stroke count based on revealed cards
 */
export function computeLiveStrokes(hand: Hand): number {
  let total = 0;

  for (let col = 0; col < 4; col++) {
    const top = TOP(hand, col);      // top row: indices 0-3
    const bot = BOT(hand, col);      // bottom row: indices 4-7

    const topPts = revealedCardPoints(top);
    const botPts = revealedCardPoints(bot);

    const bothRevealed = !!top && !!bot && top.revealed && bot.revealed;
    const equalValue = bothRevealed && valueOf(top) === valueOf(bot);

    if (equalValue) {
      // Full cancel only when both revealed & equal → column = 0
      total += 0;
    } else {
      total += topPts + botPts;
    }
  }

  return total;
}

/**
 * Compute FINAL hole score (after hand is fully revealed at end of hole)
 * - Uses real values for all cards (HIO=-5, numbers=face value)
 * - Apply column cancel if both cards are present and have equal values
 * - Missing cards treated as 0
 *
 * @param hand - Array of 8 cards, all should be revealed
 * @returns Final score for the hole
 */
export function computeFinalScore(hand: Hand): number {
  let total = 0;
  const columnDetails = [];

  for (let col = 0; col < 4; col++) {
    const top = TOP(hand, col);
    const bot = BOT(hand, col);

    const topVal = valueOf(top);
    const botVal = valueOf(bot);

    const bothPresent = top != null && bot != null;
    const equalValue = bothPresent && topVal === botVal;

    const columnScore = equalValue ? 0 : (topVal + botVal);
    total += columnScore;

    if (__DEV__) {
      columnDetails.push({
        col,
        topIndex: col,
        botIndex: col + 4,
        topValue: top?.value,
        botValue: bot?.value,
        topNumeric: topVal,
        botNumeric: botVal,
        matched: equalValue,
        columnScore
      });
    }
  }

  if (__DEV__) {
    console.log('[SCORE COMPUTED]', {
      total,
      columnBreakdown: columnDetails,
      cards: hand.map(c => c ? `${c.value}${c.revealed ? '✓' : '✗'}` : 'null')
    });
  }

  return total;
}

/**
 * Reveal all cards in a hand for end-of-hole scoring
 * Mutates the hand in place, setting revealed=true for all cards
 *
 * @param hand - Array of 8 cards to reveal
 * @returns The same hand with all cards revealed
 */
export function revealAllCardsForScoring(hand: Hand): Hand {
  return hand.map(card => {
    if (!card) return card;
    return { ...card, revealed: true };
  });
}
