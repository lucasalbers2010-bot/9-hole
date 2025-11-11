/**
 * AI Player Names for 9-Hole Card Game
 * Golf-themed names for AI opponents
 */

export const AI_NAMES = [
  "Molly",
  "Dante",
  "Birdie",
  "Chip",
  "Sandy",
  "Bogey",
  "Mack",
  "Rory",
  "Poppy",
  "Nia",
  "Tessa",
  "Caddie",
  "Ace"
] as const;

/**
 * Pick a random AI name from the predefined list
 * @param seed - Optional seed for deterministic selection (defaults to random)
 * @returns A randomly selected AI name
 */
export function pickAIName(seed?: number): string {
  const index = seed !== undefined
    ? seed % AI_NAMES.length
    : Math.floor(Math.random() * AI_NAMES.length);

  return AI_NAMES[index];
}
