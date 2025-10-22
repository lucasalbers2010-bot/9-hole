/**
 * Gameplay Engine - Core game logic extracted from Solo mode
 * This is the SINGLE SOURCE OF TRUTH for all game modes
 * 
 * All modes (Solo, Multiplayer, Family) MUST use this engine
 * to ensure identical gameplay behavior, timing, and animations.
 */

import { CARD_VALUES, DECK_COMPOSITION, GameCard, GAME_RULES, SCORING_BONUSES } from "./gameConstants";

export class GameplayEngine {
  /**
   * Create and shuffle a new deck
   * CANONICAL deck creation - all modes must use this
   */
  static createDeck(): GameCard[] {
    const deck: GameCard[] = [];
    
    CARD_VALUES.forEach(value => {
      const count = value === -5 ? DECK_COMPOSITION.holeInOne : DECK_COMPOSITION.standard;
      for (let i = 0; i < count; i++) {
        deck.push({
          value,
          revealed: false,
          animating: null,
        });
      }
    });
    
    return this.shuffleDeck(deck);
  }

  /**
   * Shuffle deck using Fisher-Yates algorithm
   */
  static shuffleDeck(deck: GameCard[]): GameCard[] {
    const shuffled = [...deck];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  /**
   * Deal initial cards to players
   * Returns [playerCards, opponentCards, remainingDeck, initialDiscard]
   */
  static dealCards(playerCount: number = 2): {
    playerCards: GameCard[][];
    deck: GameCard[];
    discardPile: GameCard[];
  } {
    const fullDeck = this.createDeck();
    const cardsPerPlayer = GAME_RULES.cardsPerPlayer;
    const totalCardsNeeded = playerCount * cardsPerPlayer;
    
    const playerCards: GameCard[][] = [];
    for (let i = 0; i < playerCount; i++) {
      const startIdx = i * cardsPerPlayer;
      playerCards.push(fullDeck.slice(startIdx, startIdx + cardsPerPlayer));
    }
    
    const remainingDeck = fullDeck.slice(totalCardsNeeded);
    const discardPile = [remainingDeck[0]];
    const deck = remainingDeck.slice(1);
    
    return {
      playerCards,
      deck,
      discardPile,
    };
  }

  /**
   * Auto-flip initial cards for AI/opponents
   * Randomly selects 2 cards to flip
   */
  static autoFlipInitialCards(cards: GameCard[]): GameCard[] {
    const newCards = [...cards];
    const indices = [0, 1, 2, 3, 4, 5, 6, 7];
    
    for (let i = 0; i < GAME_RULES.initialFlipCount; i++) {
      const randIdx = Math.floor(Math.random() * indices.length);
      const cardIdx = indices[randIdx];
      newCards[cardIdx].revealed = true;
      indices.splice(randIdx, 1);
    }
    
    return newCards;
  }

  /**
   * Calculate final score for a player
   * Official Play Nine Rules: Matching cards in same column = 0 points
   */
  static calculateScore(cards: GameCard[]): number {
    if (cards.length !== GAME_RULES.cardsPerPlayer) {
      console.error('Invalid card count for scoring');
      return 0;
    }

    let score = 0;
    const columns = [
      [cards[0], cards[4]],
      [cards[1], cards[5]],
      [cards[2], cards[6]],
      [cards[3], cards[7]],
    ];
    
    let matchingColumns = 0;
    
    // Calculate column scores
    for (const col of columns) {
      if (col[0].value === col[1].value) {
        // Matching columns = 0 points
        matchingColumns++;
      } else {
        score += col[0].value + col[1].value;
      }
    }
    
    // Apply bonuses for multiple matching columns
    if (matchingColumns === 2) {
      score += SCORING_BONUSES.twoMatchingColumns;
    } else if (matchingColumns === 3) {
      score += SCORING_BONUSES.threeMatchingColumns;
    } else if (matchingColumns === 4) {
      score += SCORING_BONUSES.fourMatchingColumns;
    }
    
    // Four -5 cards bonus
    const holeInOneCount = cards.filter(c => c.value === -5).length;
    if (holeInOneCount === 4) {
      score += SCORING_BONUSES.fourHoleInOnes;
    }
    
    return score;
  }

  /**
   * Calculate current score (only revealed cards)
   */
  static calculateCurrentScore(cards: GameCard[]): number {
    if (cards.length !== GAME_RULES.cardsPerPlayer) {
      return 0;
    }

    let score = 0;
    const columns = [
      [cards[0], cards[4]],
      [cards[1], cards[5]],
      [cards[2], cards[6]],
      [cards[3], cards[7]],
    ];
    
    // Only count revealed cards
    for (const col of columns) {
      if (col[0].revealed && col[1].revealed) {
        if (col[0].value === col[1].value) {
          // Matching columns = 0 points
          score += 0;
        } else {
          score += col[0].value + col[1].value;
        }
      } else if (col[0].revealed) {
        score += col[0].value;
      } else if (col[1].revealed) {
        score += col[1].value;
      }
    }
    
    return score;
  }

  /**
   * Validate card replacement action
   */
  static canReplaceCard(
    cards: GameCard[],
    index: number,
    drawnCard: GameCard | null
  ): boolean {
    if (!drawnCard) return false;
    if (index < 0 || index >= cards.length) return false;
    return true;
  }

  /**
   * Check if game round should end
   */
  static shouldEndRound(cards: GameCard[]): boolean {
    return cards.every(card => card.revealed);
  }

  /**
   * Get next player in turn order (for multiplayer)
   */
  static getNextPlayer(currentPlayer: number, totalPlayers: number): number {
    return (currentPlayer % totalPlayers) + 1;
  }

  /**
   * Validate card selection for initial flip
   */
  static canFlipInitialCard(
    cards: GameCard[],
    index: number,
    flippedCount: number
  ): boolean {
    if (index < 0 || index >= cards.length) return false;
    if (cards[index].revealed) return false;
    if (flippedCount >= GAME_RULES.initialFlipCount) return false;
    return true;
  }

  /**
   * Check if player can skip turn (1 unrevealed card rule)
   */
  static canSkipTurn(cards: GameCard[]): boolean {
    const unrevealedCount = cards.filter(c => !c.revealed).length;
    return unrevealedCount === 1;
  }

  /**
   * AI decision making - determine best card to replace
   * Returns: { action: 'place' | 'discard', index?: number }
   */
  static getAIAction(
    aiCards: GameCard[],
    drawnCard: GameCard
  ): { action: 'place' | 'discard'; index?: number } {
    // Find best card to replace
    let replaceIndex = -1;
    let highestValue = -1;
    
    // Prefer unrevealed cards first
    for (let i = 0; i < aiCards.length; i++) {
      if (!aiCards[i].revealed) {
        replaceIndex = i;
        break;
      } else if (aiCards[i].value > highestValue) {
        highestValue = aiCards[i].value;
        replaceIndex = i;
      }
    }
    
    // Decide: place or discard
    // Place if drawn card is better than target card (or target is unrevealed with avg value assumption of 7)
    if (replaceIndex >= 0) {
      const targetValue = aiCards[replaceIndex].revealed 
        ? aiCards[replaceIndex].value 
        : 7; // Assume average value for unrevealed
      
      if (drawnCard.value < targetValue) {
        return { action: 'place', index: replaceIndex };
      }
    }
    
    return { action: 'discard' };
  }
}
