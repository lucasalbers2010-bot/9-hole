import { describe, it, expect, beforeEach } from 'vitest';

interface GameCard {
  value: number;
  revealed: boolean;
}

// Game logic functions to test
function calculateColumnScore(card1: GameCard, card2: GameCard): number {
  if (!card1.revealed || !card2.revealed) {
    return card1.revealed ? card1.value : card2.revealed ? card2.value : 0;
  }
  
  // Matching cards in same column = 0 points
  if (card1.value === card2.value) {
    return 0;
  }
  
  return card1.value + card2.value;
}

function calculateTotalScore(cards: GameCard[]): number {
  if (cards.length !== 8) {
    throw new Error('Invalid card array - must have exactly 8 cards');
  }
  
  let total = 0;
  // Calculate score for each of 4 columns
  for (let col = 0; col < 4; col++) {
    const topCard = cards[col];
    const bottomCard = cards[col + 4];
    total += calculateColumnScore(topCard, bottomCard);
  }
  
  return total;
}

function canSkipTurn(cards: GameCard[]): boolean {
  const unrevealedCount = cards.filter(card => !card.revealed).length;
  return unrevealedCount === 1;
}

function isGameComplete(cards: GameCard[]): boolean {
  return cards.every(card => card.revealed);
}

function createDeck(): GameCard[] {
  const CARD_VALUES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, -5];
  const deck: GameCard[] = [];
  
  // 4 copies of each card
  for (let i = 0; i < 4; i++) {
    for (const value of CARD_VALUES) {
      deck.push({ value, revealed: false });
    }
  }
  
  return deck;
}

describe('Game Logic', () => {
  describe('calculateColumnScore', () => {
    it('should return 0 for matching revealed cards', () => {
      const card1: GameCard = { value: 5, revealed: true };
      const card2: GameCard = { value: 5, revealed: true };
      expect(calculateColumnScore(card1, card2)).toBe(0);
    });

    it('should sum different revealed cards', () => {
      const card1: GameCard = { value: 3, revealed: true };
      const card2: GameCard = { value: 7, revealed: true };
      expect(calculateColumnScore(card1, card2)).toBe(10);
    });

    it('should handle Hole-In-One (-5) cards correctly', () => {
      const card1: GameCard = { value: -5, revealed: true };
      const card2: GameCard = { value: 10, revealed: true };
      expect(calculateColumnScore(card1, card2)).toBe(5);
    });

    it('should handle Mulligan (0) cards correctly', () => {
      const card1: GameCard = { value: 0, revealed: true };
      const card2: GameCard = { value: 8, revealed: true };
      expect(calculateColumnScore(card1, card2)).toBe(8);
    });

    it('should only count revealed cards', () => {
      const card1: GameCard = { value: 5, revealed: true };
      const card2: GameCard = { value: 3, revealed: false };
      expect(calculateColumnScore(card1, card2)).toBe(5);
    });

    it('should return 0 when both cards unrevealed', () => {
      const card1: GameCard = { value: 5, revealed: false };
      const card2: GameCard = { value: 3, revealed: false };
      expect(calculateColumnScore(card1, card2)).toBe(0);
    });
  });

  describe('calculateTotalScore', () => {
    it('should calculate correct total for all revealed cards', () => {
      const cards: GameCard[] = [
        { value: 1, revealed: true },
        { value: 2, revealed: true },
        { value: 3, revealed: true },
        { value: 4, revealed: true },
        { value: 1, revealed: true }, // matches column 0
        { value: 5, revealed: true },
        { value: 6, revealed: true },
        { value: 7, revealed: true },
      ];
      // Column 0: 1+1=0 (match), Column 1: 2+5=7, Column 2: 3+6=9, Column 3: 4+7=11
      // Total: 0+7+9+11 = 27
      expect(calculateTotalScore(cards)).toBe(27);
    });

    it('should handle perfect game (all matching columns)', () => {
      const cards: GameCard[] = [
        { value: 5, revealed: true },
        { value: 3, revealed: true },
        { value: 2, revealed: true },
        { value: 1, revealed: true },
        { value: 5, revealed: true },
        { value: 3, revealed: true },
        { value: 2, revealed: true },
        { value: 1, revealed: true },
      ];
      expect(calculateTotalScore(cards)).toBe(0);
    });

    it('should handle partially revealed cards', () => {
      const cards: GameCard[] = [
        { value: 1, revealed: true },
        { value: 2, revealed: false },
        { value: 3, revealed: true },
        { value: 4, revealed: false },
        { value: 1, revealed: true },
        { value: 5, revealed: true },
        { value: 6, revealed: false },
        { value: 7, revealed: true },
      ];
      // Column 0: 1+1=0, Column 1: 0 (top unrevealed), Column 2: 3 (bottom unrevealed), Column 3: 7 (top unrevealed)
      expect(calculateTotalScore(cards)).toBe(10);
    });

    it('should throw error for invalid card count', () => {
      const cards: GameCard[] = [
        { value: 1, revealed: true },
        { value: 2, revealed: true },
      ];
      expect(() => calculateTotalScore(cards)).toThrow('Invalid card array');
    });
  });

  describe('canSkipTurn', () => {
    it('should allow skip when exactly 1 card unrevealed', () => {
      const cards: GameCard[] = [
        { value: 1, revealed: true },
        { value: 2, revealed: true },
        { value: 3, revealed: true },
        { value: 4, revealed: true },
        { value: 5, revealed: true },
        { value: 6, revealed: true },
        { value: 7, revealed: true },
        { value: 8, revealed: false }, // Only this one unrevealed
      ];
      expect(canSkipTurn(cards)).toBe(true);
    });

    it('should not allow skip when 0 cards unrevealed', () => {
      const cards: GameCard[] = Array(8).fill(null).map(() => ({ value: 1, revealed: true }));
      expect(canSkipTurn(cards)).toBe(false);
    });

    it('should not allow skip when more than 1 card unrevealed', () => {
      const cards: GameCard[] = [
        { value: 1, revealed: true },
        { value: 2, revealed: false },
        { value: 3, revealed: true },
        { value: 4, revealed: false },
        { value: 5, revealed: true },
        { value: 6, revealed: true },
        { value: 7, revealed: true },
        { value: 8, revealed: true },
      ];
      expect(canSkipTurn(cards)).toBe(false);
    });
  });

  describe('isGameComplete', () => {
    it('should return true when all cards revealed', () => {
      const cards: GameCard[] = Array(8).fill(null).map(() => ({ value: 1, revealed: true }));
      expect(isGameComplete(cards)).toBe(true);
    });

    it('should return false when any card unrevealed', () => {
      const cards: GameCard[] = [
        { value: 1, revealed: true },
        { value: 2, revealed: true },
        { value: 3, revealed: true },
        { value: 4, revealed: false },
        { value: 5, revealed: true },
        { value: 6, revealed: true },
        { value: 7, revealed: true },
        { value: 8, revealed: true },
      ];
      expect(isGameComplete(cards)).toBe(false);
    });
  });

  describe('createDeck', () => {
    it('should create deck with correct number of cards', () => {
      const deck = createDeck();
      expect(deck).toHaveLength(56); // 14 unique values * 4 copies
    });

    it('should have 4 copies of each card value', () => {
      const deck = createDeck();
      const valueCounts = new Map<number, number>();
      
      deck.forEach(card => {
        valueCounts.set(card.value, (valueCounts.get(card.value) || 0) + 1);
      });
      
      // Check each value has exactly 4 copies
      valueCounts.forEach(count => {
        expect(count).toBe(4);
      });
    });

    it('should create all cards as unrevealed', () => {
      const deck = createDeck();
      expect(deck.every(card => !card.revealed)).toBe(true);
    });

    it('should include special cards', () => {
      const deck = createDeck();
      const values = deck.map(card => card.value);
      
      expect(values).toContain(-5); // Hole-In-One
      expect(values).toContain(0);  // Mulligan
    });
  });
});
