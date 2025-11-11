/**
 * Scorecard Integration Tests
 * Tests for end-to-end scoring consistency: computeFinalScore → scorecard entry
 * Ensures single source of truth for final hole scores
 */

import { describe, it, expect } from 'vitest';
import {
  computeFinalScore,
  computeLiveStrokes,
  revealAllCardsForScoring,
  type Hand,
  type Card
} from '../score';

describe('Scorecard Integration: Single Source of Truth', () => {
  it('should write exact computeFinalScore value to scorecard (plain numbers, no cancels)', () => {
    // Scenario: Simple hand with no column cancels
    const hand: Hand = [
      { value: 3, revealed: false }, // col 0 top
      { value: 7, revealed: false }, // col 1 top
      { value: 5, revealed: false }, // col 2 top
      { value: 2, revealed: false }, // col 3 top
      { value: 4, revealed: false }, // col 0 bottom
      { value: 1, revealed: false }, // col 1 bottom
      { value: 6, revealed: false }, // col 2 bottom
      { value: 8, revealed: false }, // col 3 bottom
    ];

    // Simulate end-of-hole: reveal all cards
    const revealedHand = revealAllCardsForScoring(hand);

    // Compute final score (single source of truth)
    const finalScore = computeFinalScore(revealedHand);

    // Expected: 3+4=7, 7+1=8, 5+6=11, 2+8=10 → total 36
    expect(finalScore).toBe(36);

    // This value should be written to scorecard[playerIndex][holeIndex]
    // Verify all cards are revealed
    revealedHand.forEach(card => {
      if (card) expect(card.revealed).toBe(true);
    });
  });

  it('should handle column cancels correctly in scorecard entry', () => {
    // Scenario: Two columns cancel
    const hand: Hand = [
      { value: 9, revealed: false }, // col 0 top
      { value: 5, revealed: false }, // col 1 top
      { value: 3, revealed: false }, // col 2 top
      { value: 7, revealed: false }, // col 3 top
      { value: 9, revealed: false }, // col 0 bottom (cancel!)
      { value: 2, revealed: false }, // col 1 bottom
      { value: 3, revealed: false }, // col 2 bottom (cancel!)
      { value: 4, revealed: false }, // col 3 bottom
    ];

    const revealedHand = revealAllCardsForScoring(hand);
    const finalScore = computeFinalScore(revealedHand);

    // Col 0: 9+9 cancel = 0
    // Col 1: 5+2 = 7
    // Col 2: 3+3 cancel = 0
    // Col 3: 7+4 = 11
    // Total: 18
    expect(finalScore).toBe(18);
  });

  it('should handle HIO (-5) cards correctly in scorecard entry', () => {
    // Scenario: Hand includes Hole-in-One cards
    const hand: Hand = [
      { value: 'HIO', revealed: false }, // col 0 top (-5)
      { value: 'HIO', revealed: false }, // col 1 top (-5)
      { value: 5, revealed: false },     // col 2 top
      { value: 8, revealed: false },     // col 3 top
      { value: 3, revealed: false },     // col 0 bottom
      { value: 2, revealed: false },     // col 1 bottom
      { value: 5, revealed: false },     // col 2 bottom (cancel!)
      { value: 1, revealed: false },     // col 3 bottom
    ];

    const revealedHand = revealAllCardsForScoring(hand);
    const finalScore = computeFinalScore(revealedHand);

    // Col 0: -5+3 = -2
    // Col 1: -5+2 = -3
    // Col 2: 5+5 cancel = 0
    // Col 3: 8+1 = 9
    // Total: 4
    expect(finalScore).toBe(4);
  });

  it('should handle HIO cancel (two HIO cards in same column)', () => {
    // Scenario: Both top and bottom are HIO in same column → cancel to 0
    const hand: Hand = [
      { value: 'HIO', revealed: false }, // col 0 top (-5)
      { value: 4, revealed: false },     // col 1 top
      { value: 0, revealed: false },     // col 2 top
      { value: 0, revealed: false },     // col 3 top
      { value: 'HIO', revealed: false }, // col 0 bottom (-5, cancel!)
      { value: 6, revealed: false },     // col 1 bottom
      { value: 0, revealed: false },     // col 2 bottom (cancel!)
      { value: 0, revealed: false },     // col 3 bottom (cancel!)
    ];

    const revealedHand = revealAllCardsForScoring(hand);
    const finalScore = computeFinalScore(revealedHand);

    // Col 0: -5+-5 = -10, but both equal → cancel = 0
    // Col 1: 4+6 = 10
    // Col 2: 0+0 cancel = 0
    // Col 3: 0+0 cancel = 0
    // Total: 10
    expect(finalScore).toBe(10);
  });
});

describe('Scorecard Regression: Discard + Forced Flip Scenarios', () => {
  it('should compute same score whether card was discarded-then-flipped or naturally revealed', () => {
    // Scenario 1: Player discards card, then forced to flip it later
    const handAfterDiscard: Hand = [
      { value: 7, revealed: false }, // col 0 top (was discarded, now replaced)
      { value: 3, revealed: true },  // col 1 top (setup flip)
      { value: 9, revealed: true },  // col 2 top (setup flip)
      { value: 5, revealed: false }, // col 3 top
      { value: 4, revealed: false }, // col 0 bottom
      { value: 3, revealed: false }, // col 1 bottom
      { value: 2, revealed: false }, // col 2 bottom
      { value: 5, revealed: false }, // col 3 bottom
    ];

    // Scenario 2: Same hand, but card was never discarded
    const handNeverDiscarded: Hand = [
      { value: 7, revealed: false }, // Same value, never touched
      { value: 3, revealed: true },
      { value: 9, revealed: true },
      { value: 5, revealed: false },
      { value: 4, revealed: false },
      { value: 3, revealed: false },
      { value: 2, revealed: false },
      { value: 5, revealed: false },
    ];

    // Both should reveal to same final score
    const revealed1 = revealAllCardsForScoring(handAfterDiscard);
    const revealed2 = revealAllCardsForScoring(handNeverDiscarded);

    const score1 = computeFinalScore(revealed1);
    const score2 = computeFinalScore(revealed2);

    expect(score1).toBe(score2);
    // Col 0: 7+4=11, Col 1: 3+3 cancel=0, Col 2: 9+2=11, Col 3: 5+5 cancel=0 → 22
    expect(score1).toBe(22);
  });

  it('should handle "discard then last-card skip" scenario correctly', () => {
    // Bug scenario: Player discards last unrevealed card, game auto-ends
    // The discarded card gets a new value but stays unrevealed
    // When game ends, revealAllCardsForScoring should reveal it for final score
    const handBeforeAutoEnd: Hand = [
      { value: 6, revealed: true },  // col 0 top
      { value: 4, revealed: true },  // col 1 top
      { value: 8, revealed: true },  // col 2 top
      { value: 3, revealed: true },  // col 3 top
      { value: 2, revealed: true },  // col 0 bottom
      { value: 4, revealed: true },  // col 1 bottom (cancel!)
      { value: 1, revealed: true },  // col 2 bottom
      { value: 10, revealed: false }, // col 3 bottom (last card, just discarded/replaced)
    ];

    // Live strokes before revealing last card
    const liveScore = computeLiveStrokes(handBeforeAutoEnd);
    // Col 0: 6+2=8, Col 1: 4+4 cancel=0, Col 2: 8+1=9, Col 3: 3+0=3 → 20
    expect(liveScore).toBe(20);

    // End of hole: reveal all cards for final score
    const revealedHand = revealAllCardsForScoring(handBeforeAutoEnd);
    const finalScore = computeFinalScore(revealedHand);

    // Col 0: 6+2=8, Col 1: 4+4 cancel=0, Col 2: 8+1=9, Col 3: 3+10=13 → 30
    expect(finalScore).toBe(30);

    // Verify last card is now revealed
    expect(revealedHand[7]?.revealed).toBe(true);

    // This final score (30) should be written to scorecard, not live score (20)
  });

  it('should handle edge case: all cards revealed before hole end', () => {
    // Scenario: Player happened to reveal all 8 cards during play
    // Live score should equal final score
    const hand: Hand = [
      { value: 5, revealed: true },
      { value: 7, revealed: true },
      { value: 2, revealed: true },
      { value: 9, revealed: true },
      { value: 5, revealed: true }, // cancel!
      { value: 3, revealed: true },
      { value: 6, revealed: true },
      { value: 1, revealed: true },
    ];

    const liveScore = computeLiveStrokes(hand);
    const finalScore = computeFinalScore(hand);

    // Should be identical
    expect(liveScore).toBe(finalScore);
    // Col 0: 5+5 cancel=0, Col 1: 7+3=10, Col 2: 2+6=8, Col 3: 9+1=10 → 28
    expect(finalScore).toBe(28);
  });
});

describe('revealAllCardsForScoring', () => {
  it('should set revealed=true for all cards', () => {
    const hand: Hand = [
      { value: 3, revealed: false },
      { value: 7, revealed: true }, // Already revealed
      { value: 5, revealed: false },
      { value: 2, revealed: false },
      { value: 4, revealed: true },
      { value: 1, revealed: false },
      { value: 6, revealed: false },
      { value: 8, revealed: false },
    ];

    const revealed = revealAllCardsForScoring(hand);

    revealed.forEach(card => {
      if (card) {
        expect(card.revealed).toBe(true);
      }
    });
  });

  it('should handle null/undefined cards without crashing', () => {
    const sparseHand: Hand = [
      { value: 3, revealed: false },
      null,
      { value: 5, revealed: false },
      undefined,
      { value: 4, revealed: false },
      null,
      { value: 6, revealed: false },
      { value: 8, revealed: false },
    ];

    const revealed = revealAllCardsForScoring(sparseHand);

    // Should not crash, nulls remain nulls
    expect(revealed[1]).toBeNull();
    expect(revealed[3]).toBeUndefined();

    // Non-null cards should be revealed
    expect(revealed[0]?.revealed).toBe(true);
    expect(revealed[2]?.revealed).toBe(true);
  });

  it('should create new card objects (immutability)', () => {
    const hand: Hand = [
      { value: 3, revealed: false },
      { value: 7, revealed: false },
      { value: 5, revealed: false },
      { value: 2, revealed: false },
      { value: 4, revealed: false },
      { value: 1, revealed: false },
      { value: 6, revealed: false },
      { value: 8, revealed: false },
    ];

    const revealed = revealAllCardsForScoring(hand);

    // Original cards should not be mutated
    hand.forEach(card => {
      if (card) {
        expect(card.revealed).toBe(false);
      }
    });

    // New cards should be revealed
    revealed.forEach(card => {
      if (card) {
        expect(card.revealed).toBe(true);
      }
    });
  });
});

describe('Scorecard Totals Calculation', () => {
  it('should sum all hole scores correctly for 9-hole game', () => {
    // Simulate 9 holes of scores
    const holeScores = [
      36, // hole 1
      18, // hole 2 (with cancels)
      4,  // hole 3 (with HIOs)
      22, // hole 4
      30, // hole 5
      28, // hole 6
      0,  // hole 7 (perfect score, all cancels)
      15, // hole 8
      -2, // hole 9 (negative with HIOs)
    ];

    const total = holeScores.reduce((sum, score) => sum + score, 0);

    expect(total).toBe(151);
  });

  it('should handle perfect game (all zeros)', () => {
    const holeScores = Array(9).fill(0);
    const total = holeScores.reduce((sum, score) => sum + score, 0);

    expect(total).toBe(0);
  });

  it('should handle negative total (lots of HIOs)', () => {
    const holeScores = [
      -5,  // hole 1 (all HIOs)
      -2,  // hole 2
      -10, // hole 3
      0,   // hole 4
      3,   // hole 5
      -1,  // hole 6
      -4,  // hole 7
      5,   // hole 8
      -6,  // hole 9
    ];

    const total = holeScores.reduce((sum, score) => sum + score, 0);

    expect(total).toBe(-20);
  });
});

describe('Live Score vs Final Score Consistency', () => {
  it('should match when all cards are revealed', () => {
    const fullyRevealedHand: Hand = [
      { value: 5, revealed: true },
      { value: 8, revealed: true },
      { value: 3, revealed: true },
      { value: 6, revealed: true },
      { value: 5, revealed: true }, // cancel!
      { value: 2, revealed: true },
      { value: 7, revealed: true },
      { value: 6, revealed: true }, // cancel!
    ];

    const live = computeLiveStrokes(fullyRevealedHand);
    const final = computeFinalScore(fullyRevealedHand);

    expect(live).toBe(final);
    // Col 0: 5+5 cancel=0, Col 1: 8+2=10, Col 2: 3+7=10, Col 3: 6+6 cancel=0 → 20
    expect(final).toBe(20);
  });

  it('should differ when some cards are unrevealed', () => {
    const partiallyRevealedHand: Hand = [
      { value: 5, revealed: true },
      { value: 8, revealed: true },
      { value: 3, revealed: false }, // Unrevealed
      { value: 6, revealed: true },
      { value: 5, revealed: true }, // cancel!
      { value: 2, revealed: true },
      { value: 7, revealed: false }, // Unrevealed
      { value: 6, revealed: false }, // Unrevealed
    ];

    const live = computeLiveStrokes(partiallyRevealedHand);
    const final = computeFinalScore(partiallyRevealedHand);

    // Live: Col 0: 5+5 cancel=0, Col 1: 8+2=10, Col 2: 0+0=0 (unrevealed), Col 3: 6+0=6 → 16
    expect(live).toBe(16);

    // Final: Col 0: 5+5 cancel=0, Col 1: 8+2=10, Col 2: 3+7=10, Col 3: 6+6 cancel=0 → 20
    expect(final).toBe(20);

    expect(live).not.toBe(final);
  });

  it('should document the "why" behind using computeFinalScore at hole end', () => {
    // This test documents the critical bug that was fixed:
    // If we used computeLiveStrokes at hole end instead of computeFinalScore,
    // unrevealed cards would score as 0, creating a mismatch with actual card values

    const handWithOneUnrevealed: Hand = [
      { value: 10, revealed: true },
      { value: 9, revealed: true },
      { value: 8, revealed: true },
      { value: 7, revealed: true },
      { value: 6, revealed: true },
      { value: 5, revealed: true },
      { value: 4, revealed: true },
      { value: 12, revealed: false }, // Last card unrevealed (game auto-ended after discard)
    ];

    const wrongScore = computeLiveStrokes(handWithOneUnrevealed);
    // Wrong: treats last card as 0 → 10+6=16, 9+5=14, 8+4=12, 7+0=7 → 49
    expect(wrongScore).toBe(49);

    const revealed = revealAllCardsForScoring(handWithOneUnrevealed);
    const correctScore = computeFinalScore(revealed);
    // Correct: uses real value 12 → 10+6=16, 9+5=14, 8+4=12, 7+12=19 → 61
    expect(correctScore).toBe(61);

    // This 12-point difference would create a scorecard discrepancy!
    expect(correctScore - wrongScore).toBe(12);
  });
});
