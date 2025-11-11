/**
 * Unit tests for Play Nine scoring rules
 */

import { describe, it, expect } from 'vitest';
import { revealedCardPoints, computeLiveStrokes, computeFinalScore, type Hand } from './score';

describe('revealedCardPoints', () => {
  it('should return 0 for unrevealed cards', () => {
    expect(revealedCardPoints({ value: 7, revealed: false })).toBe(0);
    expect(revealedCardPoints({ value: 'HIO', revealed: false })).toBe(0);
  });

  it('should return face value for revealed number cards', () => {
    expect(revealedCardPoints({ value: 0, revealed: true })).toBe(0);
    expect(revealedCardPoints({ value: 7, revealed: true })).toBe(7);
    expect(revealedCardPoints({ value: 12, revealed: true })).toBe(12);
  });

  it('should return -5 for revealed HIO cards', () => {
    expect(revealedCardPoints({ value: 'HIO', revealed: true })).toBe(-5);
  });
});

describe('computeLiveStrokes', () => {
  it('should return 0 for all unrevealed cards', () => {
    const hand: Hand = Array(8).fill(null).map(() => ({ value: 5, revealed: false }));
    expect(computeLiveStrokes(hand)).toBe(0);
  });

  it('should count single revealed card correctly', () => {
    const hand: Hand = [
      { value: 7, revealed: true },  // col 0 top
      { value: 0, revealed: false }, // col 1 top
      { value: 0, revealed: false }, // col 2 top
      { value: 0, revealed: false }, // col 3 top
      { value: 0, revealed: false }, // col 0 bottom
      { value: 0, revealed: false }, // col 1 bottom
      { value: 0, revealed: false }, // col 2 bottom
      { value: 0, revealed: false }, // col 3 bottom
    ];
    expect(computeLiveStrokes(hand)).toBe(7);
  });

  it('should apply column cancel when both cards are revealed and equal', () => {
    const hand: Hand = [
      { value: 9, revealed: true },  // col 0 top
      { value: 0, revealed: false }, // col 1 top
      { value: 0, revealed: false }, // col 2 top
      { value: 0, revealed: false }, // col 3 top
      { value: 9, revealed: true },  // col 0 bottom (matches top → cancel)
      { value: 0, revealed: false }, // col 1 bottom
      { value: 0, revealed: false }, // col 2 bottom
      { value: 0, revealed: false }, // col 3 bottom
    ];
    expect(computeLiveStrokes(hand)).toBe(0); // Column 0 cancels: 9+9 → 0
  });

  it('should not cancel when only one card in column is revealed', () => {
    const hand: Hand = [
      { value: 8, revealed: true },  // col 0 top
      { value: 0, revealed: false }, // col 1 top
      { value: 0, revealed: false }, // col 2 top
      { value: 0, revealed: false }, // col 3 top
      { value: 8, revealed: false }, // col 0 bottom (unrevealed, no cancel)
      { value: 0, revealed: false }, // col 1 bottom
      { value: 0, revealed: false }, // col 2 bottom
      { value: 0, revealed: false }, // col 3 bottom
    ];
    expect(computeLiveStrokes(hand)).toBe(8); // No cancel: only top is revealed
  });

  it('should handle HIO cards correctly in live strokes', () => {
    const hand: Hand = [
      { value: 'HIO', revealed: true },  // col 0 top (-5)
      { value: 3, revealed: true },      // col 1 top (3)
      { value: 0, revealed: false },     // col 2 top
      { value: 0, revealed: false },     // col 3 top
      { value: 0, revealed: false },     // col 0 bottom
      { value: 0, revealed: false },     // col 1 bottom
      { value: 0, revealed: false },     // col 2 bottom
      { value: 0, revealed: false },     // col 3 bottom
    ];
    expect(computeLiveStrokes(hand)).toBe(-2); // -5 + 3 = -2
  });

  it('should handle multiple columns with mixed revealed states', () => {
    const hand: Hand = [
      { value: 5, revealed: true },      // col 0 top
      { value: 7, revealed: true },      // col 1 top
      { value: 9, revealed: true },      // col 2 top
      { value: 0, revealed: false },     // col 3 top
      { value: 5, revealed: true },      // col 0 bottom (cancel with top)
      { value: 3, revealed: true },      // col 1 bottom
      { value: 0, revealed: false },     // col 2 bottom
      { value: 0, revealed: false },     // col 3 bottom
    ];
    // Col 0: 5+5 both revealed & equal → cancel = 0
    // Col 1: 7+3 both revealed but different → 10
    // Col 2: 9+0 only top revealed → 9
    // Col 3: 0+0 both unrevealed → 0
    expect(computeLiveStrokes(hand)).toBe(19); // 0 + 10 + 9 + 0 = 19
  });
});

describe('computeFinalScore', () => {
  it('should compute final score with all revealed cards', () => {
    const hand: Hand = [
      { value: 3, revealed: true },  // col 0 top
      { value: 7, revealed: true },  // col 1 top
      { value: 9, revealed: true },  // col 2 top
      { value: 5, revealed: true },  // col 3 top
      { value: 2, revealed: true },  // col 0 bottom
      { value: 7, revealed: true },  // col 1 bottom (cancel with top)
      { value: 4, revealed: true },  // col 2 bottom
      { value: 6, revealed: true },  // col 3 bottom
    ];
    // Col 0: 3+2 = 5
    // Col 1: 7+7 equal → cancel = 0
    // Col 2: 9+4 = 13
    // Col 3: 5+6 = 11
    expect(computeFinalScore(hand)).toBe(29); // 5 + 0 + 13 + 11 = 29
  });

  it('should handle HIO cards in final score', () => {
    const hand: Hand = [
      { value: 'HIO', revealed: true },  // col 0 top (-5)
      { value: 0, revealed: true },      // col 1 top
      { value: 0, revealed: true },      // col 2 top
      { value: 0, revealed: true },      // col 3 top
      { value: 3, revealed: true },      // col 0 bottom
      { value: 0, revealed: true },      // col 1 bottom (cancel)
      { value: 0, revealed: true },      // col 2 bottom (cancel)
      { value: 0, revealed: true },      // col 3 bottom (cancel)
    ];
    // Col 0: -5+3 = -2
    // Col 1: 0+0 cancel = 0
    // Col 2: 0+0 cancel = 0
    // Col 3: 0+0 cancel = 0
    expect(computeFinalScore(hand)).toBe(-2);
  });

  it('should cancel columns with two equal values', () => {
    const hand: Hand = [
      { value: 9, revealed: true },  // col 0 top
      { value: 5, revealed: true },  // col 1 top
      { value: 5, revealed: true },  // col 2 top
      { value: 0, revealed: true },  // col 3 top
      { value: 9, revealed: true },  // col 0 bottom (cancel)
      { value: 5, revealed: true },  // col 1 bottom (cancel)
      { value: 3, revealed: true },  // col 2 bottom
      { value: 0, revealed: true },  // col 3 bottom (cancel)
    ];
    // Col 0: 9+9 cancel = 0
    // Col 1: 5+5 cancel = 0
    // Col 2: 5+3 = 8
    // Col 3: 0+0 cancel = 0
    expect(computeFinalScore(hand)).toBe(8);
  });

  it('should handle perfect score with all columns canceling', () => {
    const hand: Hand = [
      { value: 4, revealed: true },  // col 0 top
      { value: 7, revealed: true },  // col 1 top
      { value: 2, revealed: true },  // col 2 top
      { value: 9, revealed: true },  // col 3 top
      { value: 4, revealed: true },  // col 0 bottom (cancel)
      { value: 7, revealed: true },  // col 1 bottom (cancel)
      { value: 2, revealed: true },  // col 2 bottom (cancel)
      { value: 9, revealed: true },  // col 3 bottom (cancel)
    ];
    expect(computeFinalScore(hand)).toBe(0); // Perfect score: all columns cancel
  });
});

describe('Defensive: null/undefined cards', () => {
  it('should handle null cards without crashing', () => {
    expect(revealedCardPoints(null)).toBe(0);
    expect(revealedCardPoints(undefined)).toBe(0);
  });

  it('should handle missing top card in live strokes', () => {
    const hand: Hand = [
      null,                          // col 0 top (missing)
      { value: 5, revealed: true },  // col 1 top
      { value: 0, revealed: false }, // col 2 top
      { value: 0, revealed: false }, // col 3 top
      { value: 9, revealed: true },  // col 0 bottom (no cancel, only bottom counted)
      { value: 0, revealed: false }, // col 1 bottom
      { value: 0, revealed: false }, // col 2 bottom
      { value: 0, revealed: false }, // col 3 bottom
    ];
    // Col 0: null + 9 = 9 (no cancel because top is missing)
    // Col 1: 5 + 0 = 5
    expect(computeLiveStrokes(hand)).toBe(14);
  });

  it('should handle missing bottom card in live strokes', () => {
    const hand: Hand = [
      { value: 7, revealed: true },  // col 0 top
      { value: 0, revealed: false }, // col 1 top
      { value: 0, revealed: false }, // col 2 top
      { value: 0, revealed: false }, // col 3 top
      undefined,                     // col 0 bottom (missing)
      { value: 0, revealed: false }, // col 1 bottom
      { value: 0, revealed: false }, // col 2 bottom
      { value: 0, revealed: false }, // col 3 bottom
    ];
    // Col 0: 7 + undefined = 7 (no cancel)
    expect(computeLiveStrokes(hand)).toBe(7);
  });

  it('should not cancel column when one card is missing even if values would match', () => {
    const hand: Hand = [
      { value: 5, revealed: true },  // col 0 top
      { value: 0, revealed: false }, // col 1 top
      { value: 0, revealed: false }, // col 2 top
      { value: 0, revealed: false }, // col 3 top
      null,                          // col 0 bottom (missing, but if present would be 5)
      { value: 0, revealed: false }, // col 1 bottom
      { value: 0, revealed: false }, // col 2 bottom
      { value: 0, revealed: false }, // col 3 bottom
    ];
    // Col 0: 5 + null = 5 (no cancel because bottom is missing)
    expect(computeLiveStrokes(hand)).toBe(5);
  });

  it('should handle sparse hand in final score', () => {
    const hand: Hand = [
      { value: 3, revealed: true },  // col 0 top
      null,                          // col 1 top (missing)
      { value: 9, revealed: true },  // col 2 top
      { value: 5, revealed: true },  // col 3 top
      { value: 2, revealed: true },  // col 0 bottom
      { value: 7, revealed: true },  // col 1 bottom
      undefined,                     // col 2 bottom (missing)
      { value: 6, revealed: true },  // col 3 bottom
    ];
    // Col 0: 3+2 = 5
    // Col 1: null+7 = 7
    // Col 2: 9+undefined = 9
    // Col 3: 5+6 = 11
    expect(computeFinalScore(hand)).toBe(32);
  });

  it('should handle completely empty hand', () => {
    const hand: Hand = [null, null, null, null, null, null, null, null];
    expect(computeLiveStrokes(hand)).toBe(0);
    expect(computeFinalScore(hand)).toBe(0);
  });
});
