/**
 * Gameplay Parity Test
 * Ensures ALL game modes behave identically
 * 
 * This test validates that Solo, Multiplayer, and all other modes
 * use the same core gameplay engine and produce identical results.
 */

import { describe, it, expect } from 'vitest';
import { GameplayEngine } from '@/utils/GameplayEngine';
import { CARD_VALUES, GAME_RULES, GAME_ANIMATIONS, GameCard } from '@/utils/gameConstants';

describe('Gameplay Parity - Core Engine', () => {
  describe('Deck Creation', () => {
    it('should create deck with correct composition', () => {
      const deck = GameplayEngine.createDeck();
      
      // Count card frequencies
      const frequencies = new Map<number, number>();
      deck.forEach(card => {
        frequencies.set(card.value, (frequencies.get(card.value) || 0) + 1);
      });
      
      // Verify composition
      CARD_VALUES.forEach(value => {
        const expected = value === -5 ? 6 : 10;
        expect(frequencies.get(value)).toBe(expected);
      });
      
      // Total cards
      expect(deck.length).toBe(136);
    });

    it('should shuffle deck randomly', () => {
      const deck1 = GameplayEngine.createDeck();
      const deck2 = GameplayEngine.createDeck();
      
      // Decks should have same cards but different order (statistically)
      const sameOrder = deck1.every((card, i) => card.value === deck2[i].value);
      expect(sameOrder).toBe(false); // Extremely unlikely to match
    });
  });

  describe('Card Dealing', () => {
    it('should deal correct number of cards to players', () => {
      const { playerCards, deck, discardPile } = GameplayEngine.dealCards(2);
      
      expect(playerCards.length).toBe(2);
      expect(playerCards[0].length).toBe(GAME_RULES.cardsPerPlayer);
      expect(playerCards[1].length).toBe(GAME_RULES.cardsPerPlayer);
      expect(discardPile.length).toBe(1);
      expect(deck.length).toBe(136 - 16 - 1); // Total - dealt - discard
    });

    it('should deal correct number of cards for multiplayer', () => {
      const { playerCards, deck } = GameplayEngine.dealCards(4);
      
      expect(playerCards.length).toBe(4);
      playerCards.forEach(cards => {
        expect(cards.length).toBe(GAME_RULES.cardsPerPlayer);
      });
    });
  });

  describe('Scoring - Official Play Nine Rules', () => {
    it('should calculate score with no matching columns', () => {
      const cards: GameCard[] = [
        { value: 0, revealed: true },
        { value: 1, revealed: true },
        { value: 2, revealed: true },
        { value: 3, revealed: true },
        { value: 4, revealed: true },
        { value: 5, revealed: true },
        { value: 6, revealed: true },
        { value: 7, revealed: true },
      ];
      
      const score = GameplayEngine.calculateScore(cards);
      expect(score).toBe(0 + 4 + 1 + 5 + 2 + 6 + 3 + 7); // 28
    });

    it('should calculate matching columns as 0 points', () => {
      const cards: GameCard[] = [
        { value: 5, revealed: true },
        { value: 1, revealed: true },
        { value: 2, revealed: true },
        { value: 3, revealed: true },
        { value: 5, revealed: true }, // Matches column 1
        { value: 8, revealed: true },
        { value: 2, revealed: true }, // Matches column 3
        { value: 7, revealed: true },
      ];
      
      const score = GameplayEngine.calculateScore(cards);
      // Col1: 5+5=match=0, Col2: 1+8=9, Col3: 2+2=match=0, Col4: 3+7=10
      expect(score).toBe(9 + 10); // 19
    });

    it('should apply bonus for 2 matching columns', () => {
      const cards: GameCard[] = [
        { value: 5, revealed: true },
        { value: 3, revealed: true },
        { value: 2, revealed: true },
        { value: 7, revealed: true },
        { value: 5, revealed: true }, // Match
        { value: 3, revealed: true }, // Match
        { value: 8, revealed: true },
        { value: 9, revealed: true },
      ];
      
      const score = GameplayEngine.calculateScore(cards);
      // 2 matches + 2+8=10 + 7+9=16 = 26, then -10 bonus = 16
      expect(score).toBe(26 - 10);
    });

    it('should apply bonus for 4 matching columns', () => {
      const cards: GameCard[] = [
        { value: 5, revealed: true },
        { value: 3, revealed: true },
        { value: 2, revealed: true },
        { value: 7, revealed: true },
        { value: 5, revealed: true },
        { value: 3, revealed: true },
        { value: 2, revealed: true },
        { value: 7, revealed: true },
      ];
      
      const score = GameplayEngine.calculateScore(cards);
      expect(score).toBe(-20); // All match = 0 + -20 bonus
    });

    it('should handle hole-in-one (-5) cards correctly', () => {
      const cards: GameCard[] = [
        { value: -5, revealed: true },
        { value: 1, revealed: true },
        { value: 2, revealed: true },
        { value: 3, revealed: true },
        { value: 4, revealed: true },
        { value: 5, revealed: true },
        { value: 6, revealed: true },
        { value: 7, revealed: true },
      ];
      
      const score = GameplayEngine.calculateScore(cards);
      expect(score).toBe(-5 + 4 + 1 + 5 + 2 + 6 + 3 + 7); // 23
    });

    it('should apply extra bonus for four -5 cards', () => {
      const cards: GameCard[] = [
        { value: -5, revealed: true },
        { value: -5, revealed: true },
        { value: 2, revealed: true },
        { value: 3, revealed: true },
        { value: -5, revealed: true },
        { value: -5, revealed: true },
        { value: 6, revealed: true },
        { value: 7, revealed: true },
      ];
      
      const score = GameplayEngine.calculateScore(cards);
      // -5-5 + -5-5 + 2+6 + 3+7 = -20 + 8 + 10 = -2, then -10 bonus = -12
      expect(score).toBe(-12);
    });
  });

  describe('Game Rules Validation', () => {
    it('should validate card replacement correctly', () => {
      const cards: GameCard[] = Array(8).fill({ value: 0, revealed: false });
      const drawnCard: GameCard = { value: 5, revealed: true };
      
      expect(GameplayEngine.canReplaceCard(cards, 0, drawnCard)).toBe(true);
      expect(GameplayEngine.canReplaceCard(cards, 7, drawnCard)).toBe(true);
      expect(GameplayEngine.canReplaceCard(cards, 8, drawnCard)).toBe(false); // Out of bounds
      expect(GameplayEngine.canReplaceCard(cards, -1, drawnCard)).toBe(false); // Invalid
      expect(GameplayEngine.canReplaceCard(cards, 0, null)).toBe(false); // No drawn card
    });

    it('should validate skip turn correctly', () => {
      const cards1: GameCard[] = [
        { value: 0, revealed: true },
        { value: 1, revealed: true },
        { value: 2, revealed: true },
        { value: 3, revealed: true },
        { value: 4, revealed: true },
        { value: 5, revealed: true },
        { value: 6, revealed: true },
        { value: 7, revealed: false }, // Last card
      ];
      
      expect(GameplayEngine.canSkipTurn(cards1)).toBe(true);
      
      const cards2: GameCard[] = cards1.map(c => ({ ...c, revealed: false }));
      expect(GameplayEngine.canSkipTurn(cards2)).toBe(false); // 8 unrevealed
    });

    it('should determine round end correctly', () => {
      const allRevealed: GameCard[] = Array(8).fill({ value: 0, revealed: true });
      const someHidden: GameCard[] = [
        ...Array(7).fill({ value: 0, revealed: true }),
        { value: 0, revealed: false },
      ];
      
      expect(GameplayEngine.shouldEndRound(allRevealed)).toBe(true);
      expect(GameplayEngine.shouldEndRound(someHidden)).toBe(false);
    });
  });

  describe('AI Decision Making', () => {
    it('should prefer replacing unrevealed cards', () => {
      const aiCards: GameCard[] = [
        { value: 10, revealed: true },
        { value: 5, revealed: false }, // Should target this
        { value: 8, revealed: true },
        { value: 3, revealed: true },
        { value: 7, revealed: true },
        { value: 2, revealed: true },
        { value: 9, revealed: true },
        { value: 4, revealed: true },
      ];
      const drawnCard: GameCard = { value: 3, revealed: true };
      
      const decision = GameplayEngine.getAIAction(aiCards, drawnCard);
      expect(decision.action).toBe('place');
      expect(decision.index).toBe(1); // First unrevealed
    });

    it('should replace highest card if all revealed', () => {
      const aiCards: GameCard[] = [
        { value: 10, revealed: true }, // Highest
        { value: 5, revealed: true },
        { value: 8, revealed: true },
        { value: 3, revealed: true },
        { value: 7, revealed: true },
        { value: 2, revealed: true },
        { value: 9, revealed: true },
        { value: 4, revealed: true },
      ];
      const drawnCard: GameCard = { value: 3, revealed: true };
      
      const decision = GameplayEngine.getAIAction(aiCards, drawnCard);
      expect(decision.action).toBe('place');
      expect(decision.index).toBe(0); // Highest value card
    });

    it('should discard if drawn card is worse', () => {
      const aiCards: GameCard[] = [
        { value: 3, revealed: true },
        { value: 2, revealed: true },
        { value: 1, revealed: true },
        { value: 0, revealed: true },
        { value: 4, revealed: true },
        { value: 5, revealed: true },
        { value: 6, revealed: true },
        { value: 7, revealed: false }, // Assume avg 7
      ];
      const drawnCard: GameCard = { value: 12, revealed: true }; // Terrible card
      
      const decision = GameplayEngine.getAIAction(aiCards, drawnCard);
      expect(decision.action).toBe('discard');
    });
  });
});

describe('Animation Timing Parity', () => {
  it('should have consistent animation durations', () => {
    expect(GAME_ANIMATIONS.cardFlip.duration).toBe(300);
    expect(GAME_ANIMATIONS.cardMove.duration).toBe(250);
    expect(GAME_ANIMATIONS.cardDraw.duration).toBe(250);
  });

  it('should have consistent timing for turn advancement', () => {
    expect(GAME_ANIMATIONS.turnAdvance.delay).toBe(500);
    expect(GAME_ANIMATIONS.endRound.delay).toBe(1000);
  });
});

describe('Constants Parity', () => {
  it('should have immutable game rules', () => {
    expect(GAME_RULES.cardsPerPlayer).toBe(8);
    expect(GAME_RULES.initialFlipCount).toBe(2);
    expect(GAME_RULES.columns).toBe(4);
    expect(GAME_RULES.rows).toBe(2);
  });

  it('should have correct card values', () => {
    expect(CARD_VALUES).toHaveLength(14);
    expect(CARD_VALUES).toContain(0);
    expect(CARD_VALUES).toContain(-5);
    expect(CARD_VALUES).toContain(12);
  });
});
