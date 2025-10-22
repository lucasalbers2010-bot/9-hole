import { z } from 'zod';

/**
 * Security: Comprehensive validation schemas for game state
 * Prevents injection attacks and ensures data integrity before RPC calls
 */

// Valid card values in the game
const VALID_CARD_VALUES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, -5] as const;

// Schema for a single game card
export const gameCardSchema = z.object({
  value: z.number().refine(
    (val) => VALID_CARD_VALUES.includes(val as any),
    { message: 'Invalid card value' }
  ),
  revealed: z.boolean(),
});

// Schema for player data
export const playerDataSchema = z.object({
  position: z.number().int().min(1).max(6),
  cards: z.array(gameCardSchema).min(8).max(8),
  score: z.number().int().min(0),
  ready: z.boolean().optional(),
});

// Schema for players data array
export const playersDataSchema = z.array(playerDataSchema).min(1).max(6);

// Schema for deck (max 54 cards including jokers)
export const deckSchema = z.array(gameCardSchema).max(54);

// Schema for discard pile
export const discardPileSchema = z.array(gameCardSchema).max(54);

/**
 * Validates and sanitizes players data before sending to RPC
 */
export const validatePlayersData = (data: unknown) => {
  try {
    return playersDataSchema.parse(data);
  } catch (error) {
    console.error('Players data validation failed:', error);
    throw new Error('Invalid players data structure');
  }
};

/**
 * Validates deck data before sending to RPC
 */
export const validateDeck = (data: unknown) => {
  try {
    return deckSchema.parse(data);
  } catch (error) {
    console.error('Deck validation failed:', error);
    throw new Error('Invalid deck structure');
  }
};

/**
 * Validates discard pile data before sending to RPC
 */
export const validateDiscardPile = (data: unknown) => {
  try {
    return discardPileSchema.parse(data);
  } catch (error) {
    console.error('Discard pile validation failed:', error);
    throw new Error('Invalid discard pile structure');
  }
};

/**
 * Comprehensive validation for all game state data before RPC call
 * Returns validated data or throws error
 */
export const validateGameState = (state: {
  playersData?: unknown;
  deck?: unknown;
  discardPile?: unknown;
}) => {
  const validated: {
    playersData?: any;
    deck?: any;
    discardPile?: any;
  } = {};

  if (state.playersData !== undefined) {
    validated.playersData = validatePlayersData(state.playersData);
  }

  if (state.deck !== undefined) {
    validated.deck = validateDeck(state.deck);
  }

  if (state.discardPile !== undefined) {
    validated.discardPile = validateDiscardPile(state.discardPile);
  }

  return validated;
};
