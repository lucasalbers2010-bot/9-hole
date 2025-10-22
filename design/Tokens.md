# 9-Hole Design Token System

## Overview
This document defines the complete design token system for the 9-Hole Extended Family Edition game. All visual elements, animations, and interactions should reference these tokens for consistency and maintainability.

## Color System

### Brand Colors
- **Primary Cyan**: `#41C3FF` (hsl(197, 100%, 63%)) - Main brand color, CTA highlights
- **Clubhouse Gold**: `#E8B44C` (hsl(40, 85%, 55%)) - Premium accents, achievements
- **Fairway Green**: `#1C5630` (hsl(142, 50%, 35%)) - Success states, table felt
- **Evening Navy**: `#0E1A26` (hsl(220, 25%, 10%)) - Primary backgrounds
- **Premium Cream**: `#F9F7F3` (hsl(40, 20%, 95%)) - Primary text, card faces

### Semantic Colors
All components should use semantic tokens (primary, secondary, accent, etc.) rather than direct color values.

### Color Contrast
- All text meets WCAG AA standards (minimum 4.5:1 contrast ratio)
- Large text meets AAA standards (minimum 7:1 contrast ratio)
- Interactive elements have clear focus states with sufficient contrast

## Typography

### Font Families
- **Display**: Playfair Display - Used for headings, elegant text
- **Body**: Inter - Used for UI text, controls, and body content

### Font Scale (supports Dynamic Type)
- xs: 12px
- sm: 14px
- base: 16px
- lg: 18px
- xl: 20px
- 2xl: 24px
- 3xl: 32px
- 4xl: 40px
- 5xl: 48px

### Font Weights
- Normal: 400
- Medium: 500
- Semibold: 600
- Bold: 700

## Spacing System
- xs: 4px
- sm: 8px
- md: 16px
- lg: 24px
- xl: 32px
- 2xl: 48px
- 3xl: 64px
- safe-top: env(safe-area-inset-top)
- safe-bottom: env(safe-area-inset-bottom)

## Border Radius
- sm: 8px (small UI elements)
- md: 12px (cards, inputs)
- lg: 16px (larger cards)
- xl: 20px (prominent panels)
- 2xl: 28px (hero elements)
- full: 9999px (circular elements)
- card: 12px (playing cards)

## Elevation & Shadows
- **card**: Subtle depth for card elements
- **elegant**: Deep shadow for prominent panels
- **gold-glow**: Warm glow for golden elements
- **green-glow**: Subtle glow for success/green elements
- **cyan-glow**: Bright glow for primary CTA elements

## Motion & Animation

### Durations
- **instant**: 80ms - Immediate feedback (touch/tap)
- **fast**: 120ms - Quick transitions
- **normal**: 200ms - Standard UI transitions
- **slow**: 300ms - Deliberate, emphasized transitions
- **card-flip**: 130ms - Optimized card flip animation

### Easing Functions
- **standard**: cubic-bezier(0.4, 0, 0.2, 1) - Default transitions
- **emphasized**: cubic-bezier(0.2, 0.8, 0.2, 1) - Playful, bouncy
- **decelerate**: cubic-bezier(0, 0, 0.2, 1) - Smooth slowdown
- **accelerate**: cubic-bezier(0.4, 0, 1, 1) - Quick start

## Touch Targets
All interactive elements meet minimum 44pt touch target size for accessibility and ease of use on mobile devices.

## Safe Area Insets
All full-screen layouts respect iPhone safe area insets (notch, home indicator) using:
- `padding-top: env(safe-area-inset-top)`
- `padding-bottom: env(safe-area-inset-bottom)`

## Card Design

### Card States
- **idle**: Default resting state
- **hover**: Web/tablet pointer hover state
- **pressed**: Active touch state with scale transform
- **disabled**: Reduced opacity, no interaction
- **selected**: Highlighted border/glow
- **revealed**: Face-up with content visible

### Card Dimensions
- Width: Responsive (viewport-based)
- Height: Maintains 3:4 aspect ratio
- Corner radius: 12px

## Performance Budgets

### Target Metrics (iPhone 12+)
- **Frame rate**: Steady 60 FPS during animations
- **Input latency**: < 80ms from touch to visual feedback
- **Long tasks**: < 50ms (p95)
- **Bundle size**: Aim for 20% reduction from baseline
- **First interactive**: ≤ 2.8s (cold start)
- **Page navigation**: < 350ms (p95)

## Accessibility

### VoiceOver Labels
All interactive elements have descriptive ARIA labels:
- Card: "Row {row}, Column {col}, {state} card, {value if revealed}"
- Piles: "Draw pile, {count} cards remaining" / "Discard pile, top card is {value}"
- Actions: "Draw card", "Knock to end game", etc.

### Dynamic Type
UI scales with system text size settings, maintaining minimum 44pt touch targets.

### Color Vision
All states are distinguishable without relying solely on color (use icons, patterns, text labels).

## Component Variants

### Buttons
- **premium**: Green gradient with glow
- **gold**: Gold gradient for special actions
- **outline**: Transparent with border
- **ghost**: Minimal, text-only

### Cards
- **Classic Blue**: Traditional card back (default)
- **Emerald Felt**: Green felt texture
- **Night Navy**: Dark elegant design

## Usage Guidelines

1. **Always use semantic tokens** instead of hardcoded colors
2. **Reference motion tokens** for consistent animation timing
3. **Apply safe-area insets** to all full-screen layouts
4. **Test with Dynamic Type** at various sizes
5. **Validate touch targets** are minimum 44pt
6. **Check contrast ratios** for all text/background combinations
7. **Use appropriate elevation** for visual hierarchy

## Token Updates
All token changes should be:
1. Documented in this file
2. Updated in `tokens.json`
3. Applied to `index.css` and `tailwind.config.ts`
4. Tested across all screen sizes and themes
