/**
 * Pure Layout Computation for 9-Hole Game
 * Binary search to find maximum card size that fits available height
 * Verifiable: returns debug fields to prove math correctness
 *
 * CENTRALIZED LAYOUT SPEC v1:
 * All positioning constants locked here to prevent accidental UI shifts
 */

import { PixelRatio } from 'react-native';

// ============================================================================
// FIXED LAYOUT CONSTANTS (Single Source of Truth)
// ============================================================================

// Header & Content Positioning
export const HEADER_H = 56;            // Fixed header height (px)
export const CONTENT_TOP_GAP = -45;    // Gap between header and content (negative = overlap upward)
export const SIGN_TOP_OFFSET = -114;   // Golf sign offset from safe area top (negative = overlaps upward)

// Gradient Band Positioning (for ScreenBackground)
export const GRADIENT_NUDGE_Y = -10;         // Vertical fine-tune nudge (negative = move up)
export const GRADIENT_BAND_HEIGHT = 140;     // Gradient band height (px)
export const GRADIENT_TOP_MARGIN = 10;       // Min spacing below title (px)
export const GRADIENT_BOTTOM_MARGIN = 6;     // Min spacing above opponent header (px)
export const GRADIENT_EXTRA_OFFSET = 25;     // Additional downward adjustment (px)

// Grid Layout
export const MIN_BOTTOM_GUTTER = 20;   // Minimum bottom gutter (px)
export const ROWS = 5;                 // Total rows: AI 2 rows + center + YOU 2 rows
export const COLS = 4;                 // Columns per row

// ============================================================================
// LAYOUT OUTPUT TYPES
// ============================================================================

export type LayoutOut = {
  // Card dimensions
  cardW: number;
  cardH: number;

  // Pile dimensions (for deck/discard)
  pileW: number;
  pileH: number;

  // Gaps
  gapH: number;
  gapV: number;

  // Section heights (fixed, measured)
  pilesH: number;
  headerAI: number;
  headerYOU: number;

  // Margins
  sideMargin: number;

  // Bottom safety
  gutterBottom: number;

  // Font sizes
  fontSize: number;
  pileFontSize: number;
  avatarSize: number;
  nameFont: number;
  strokesFont: number;

  // Debug/verification fields
  availH: number;        // H - insets.top - gutterBottom
  totalContentH: number; // Actual rendered content height
  titleBarH: number;     // Title bar chrome
  messageBarH: number;   // Message bar chrome
};

/**
 * Enhanced BoardLayout - includes all positioning + gradient calculations
 */
export type BoardLayout = LayoutOut & {
  // Header & content positioning
  headerH: number;      // HEADER_H constant
  contentTop: number;   // HEADER_H + CONTENT_TOP_GAP (computed padding top)
  signTop: number;      // insets.top + SIGN_TOP_OFFSET (computed sign position)

  // Gradient positioning
  gradientY: number;    // Computed gradient band top position
  gradientH: number;    // GRADIENT_BAND_HEIGHT constant
};

const ASPECT = 95 / 70; // cardH / cardW
const px = PixelRatio.roundToNearestPixel;

// ============================================================================
// GRADIENT POSITION COMPUTATION
// ============================================================================

/**
 * Compute gradient band top position
 * Uses the same formula as ScreenBackground.tsx for consistency
 */
export function computeGradientPosition(
  titleBottomY: number,
  opponentHeaderTopY: number
): number {
  const gap = Math.max(0, opponentHeaderTopY - titleBottomY);
  const centeredTop = titleBottomY + (gap - GRADIENT_BAND_HEIGHT) / 2;
  const bandTop = Math.max(
    titleBottomY + GRADIENT_TOP_MARGIN,
    Math.min(centeredTop, opponentHeaderTopY - GRADIENT_BOTTOM_MARGIN - GRADIENT_BAND_HEIGHT)
  ) + GRADIENT_NUDGE_Y + GRADIENT_EXTRA_OFFSET;

  return bandTop;
}

// ============================================================================
// BOARD LAYOUT COMPUTATION
// ============================================================================

export function computeBoardLayout(
  W: number,
  H: number,
  insets: { top: number; bottom: number }
): LayoutOut {
  const MIN_GUTTER = 20;
  const SAFE_PAD = 12;

  // Reserve bottom gutter FIRST
  const gutterBottom = px(Math.max(insets.bottom + SAFE_PAD, MIN_GUTTER));
  const availH = px(H - insets.top - gutterBottom);

  // Fixed chrome heights (measured from actual UI)
  const titleBarH = 44;    // minimal transparent header
  const messageBarH = 0;   // removed - no message bar
  let gapH = 10;
  let gapV = 10;
  let headerAI = 64;       // avatar + name + strokes block
  let headerYOU = 64;      // avatar + name + strokes block
  let pilesH = 96;         // deck/discard row including padding
  const sideMargin = 14;

  // Chrome that steals from availH
  const topChromeH = titleBarH; // only header, no message bar

  // Vertical spacing between sections (spacer Views in render)
  // - Top spacer above AI header: gapV
  // - Bottom spacer below AI grid: gapV
  // - Top spacer above center: gapV
  // - Bottom spacer below center: gapV
  // - Top spacer above YOU header: gapV
  // - Bottom spacer below YOU grid: gapV
  const totalSpacers = 6 * gapV;

  // Content sections:
  // - headerAI
  // - AI grid: 2 rows = 2*cardH + gapV (inter-row gap)
  // - pilesH
  // - headerYOU
  // - YOU grid: 2 rows = 2*cardH + gapV (inter-row gap)

  // Binary search for largest cardH that fits in (availH - topChromeH)
  const targetContentH = availH - topChromeH;

  let lo = 40;
  let hi = 180;
  let bestCardH = lo;

  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    const gridH = 2 * mid + gapV; // one grid: 2 rows + inter-row gap

    const contentH =
      headerAI +
      gridH +      // AI grid
      pilesH +
      headerYOU +
      gridH +      // YOU grid
      totalSpacers;

    if (contentH <= targetContentH) {
      bestCardH = mid;
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const cardH = px(bestCardH);
  const cardW = px(cardH / ASPECT);

  // Piles smaller than cards (82% like before)
  const pileW = px(cardW * 0.82);
  const pileH = px(cardH * 0.82);

  // Pixel-align all spacing
  gapH = px(gapH);
  gapV = px(gapV);
  headerAI = px(headerAI);
  headerYOU = px(headerYOU);
  pilesH = px(pilesH);

  // Calculate actual total content height for verification
  const gridH = 2 * cardH + gapV;
  const totalContentH =
    topChromeH +
    headerAI +
    gridH +
    pilesH +
    headerYOU +
    gridH +
    6 * gapV; // spacers

  // Font sizes scaled to card size
  const fontSize = px(cardW * 0.45);
  const pileFontSize = px(cardW * 0.35);
  const avatarSize = px(Math.min(44, Math.max(28, cardH * 0.42)));
  const nameFont = px(Math.min(18, Math.max(14, cardH * 0.18)));
  const strokesFont = px(Math.min(18, Math.max(14, cardH * 0.18)));

  return {
    cardW,
    cardH,
    pileW,
    pileH,
    gapH,
    gapV,
    pilesH,
    headerAI,
    headerYOU,
    sideMargin,
    gutterBottom,
    fontSize,
    pileFontSize,
    avatarSize,
    nameFont,
    strokesFont,
    availH,
    totalContentH,
    titleBarH,
    messageBarH,
  };
}

// ============================================================================
// ENHANCED BOARD LAYOUT (with positioning + gradient)
// ============================================================================

/**
 * Enhanced layout computation with all positioning values
 * Returns BoardLayout with header, content, sign, and gradient positions
 *
 * @param win - Window dimensions {width, height}
 * @param insets - Safe area insets {top, bottom}
 * @param titleBottomY - Optional title bottom Y for gradient calculation (defaults to 90)
 * @param opponentHeaderTopY - Optional opponent header top Y for gradient calculation (defaults to 270)
 * @returns BoardLayout with all positioning constants and computed values
 */
export function getBoardLayout(
  win: { width: number; height: number },
  insets: { top: number; bottom: number },
  titleBottomY: number = 90,
  opponentHeaderTopY: number = 270
): BoardLayout {
  // Get base layout from existing computation
  const baseLayout = computeBoardLayout(win.width, win.height, insets);

  // Compute positioning values
  const headerH = HEADER_H;
  const contentTop = HEADER_H + CONTENT_TOP_GAP;  // 56 + (-45) = 11px
  const signTop = insets.top + SIGN_TOP_OFFSET;    // dynamic based on safe area

  // Compute gradient position using centralized formula
  const gradientY = computeGradientPosition(titleBottomY, opponentHeaderTopY);
  const gradientH = GRADIENT_BAND_HEIGHT;

  return {
    ...baseLayout,
    headerH,
    contentTop,
    signTop,
    gradientY,
    gradientH,
  };
}
