/**
 * Design Tokens - Single Source of Truth
 *
 * These tokens ensure visual parity across ALL card instances:
 * - Hand/Grid cards
 * - Deck pile
 * - Discard pile
 * - Drawn cards
 *
 * IMPORTANT: Do NOT override these values with inline styles or
 * Tailwind classes. All cards must use these exact dimensions.
 */

export const CARD_TOKENS = {
  // Card dimensions - NEVER change these per-variant
  width: '5rem', // 80px - fixed width
  height: '7.5rem', // 120px - maintains 2:3 aspect ratio

  // Alternative responsive widths (use consistently across all cards)
  widthSm: '6rem', // 96px on sm breakpoint
  widthMd: '7rem', // 112px on md breakpoint

  // Aspect ratio (for containers that need it)
  aspectRatio: '2 / 3',

  // Border radius - consistent rounded corners
  borderRadius: '0.75rem', // rounded-xl equivalent

  // Shadows - exact shadow for all cards
  shadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)', // shadow-game-card
  shadowElevated: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)', // shadow-game-elevated

  // Transitions - used for flip animation (inner only)
  transitionDuration: '300ms',
  transitionTiming: 'cubic-bezier(0.4, 0, 0.2, 1)',

  // Z-index for stacking
  zIndexBase: 1,
  zIndexHover: 10,
  zIndexSelected: 20,
} as const;

/**
 * Card wrapper styles - Apply to outer container
 * This ensures the card NEVER changes size during animations
 */
export const getCardWrapperStyles = () => ({
  width: CARD_TOKENS.width,
  height: CARD_TOKENS.height,
  borderRadius: CARD_TOKENS.borderRadius,
  boxShadow: CARD_TOKENS.shadow,
  position: 'relative' as const,
  overflow: 'hidden' as const,
  // Prevent any size changes during animations
  flexShrink: 0,
  flexGrow: 0,
});

/**
 * Responsive card wrapper styles - Use for responsive layouts
 */
export const getResponsiveCardWrapperClasses = () => {
  return 'w-20 h-[7.5rem] sm:w-24 sm:h-36 md:w-28 md:h-42';
};

/**
 * Card inner styles - Apply to flipping content
 * Only this should transform during flip animation
 */
export const getCardInnerStyles = () => ({
  width: '100%',
  height: '100%',
  position: 'relative' as const,
  transformStyle: 'preserve-3d' as const,
  transition: `transform ${CARD_TOKENS.transitionDuration} ${CARD_TOKENS.transitionTiming}`,
});
