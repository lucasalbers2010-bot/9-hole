# 9-Hole - Mobile Game

## 🎯 PROJECT FOCUS: MOBILE-ONLY

**This project is now focused exclusively on the mobile/Expo version.**

### Active Development:
- **Mobile App**: `/app/` directory (Expo/React Native)
- **Run Command**: `npx expo start`

### Archived:
- **Web Version**: Moved to `/web-version-archived/` (not actively developed)

---

## Quick Start

### Prerequisites
- Node.js (v16+)
- Expo Go app on your phone
  - iOS: https://apps.apple.com/app/expo-go/id982107779
  - Android: https://play.google.com/store/apps/details?id=host.exp.exponent

### Run Mobile App

```bash
# Install dependencies
npm install

# Start Expo server
npx expo start

# Scan QR code with Expo Go app
```

---

## Project Structure

```
9-hole/
├── app/                    # 📱 MOBILE APP (ACTIVE)
│   ├── components/         # Card, ScoreCard
│   ├── lib/               # Game logic, AI, animations
│   ├── index.tsx          # Home screen
│   ├── solo-game.tsx      # Solo game screen
│   └── _layout.tsx        # Navigation
├── web-version-archived/   # 🗄️ WEB VERSION (ARCHIVED)
│   ├── src/               # React web components
│   ├── index.html
│   └── vite.config.ts
├── app.json               # Expo config
├── package.json
└── README.md             # This file
```

---

## Mobile Development

### Key Files:
- **`/app/solo-game.tsx`** - Main game screen
- **`/app/components/Card.tsx`** - Card component
- **`/app/lib/anim.ts`** - Animation constants (LAYOUT, ANIM)
- **`/app/lib/scoring.ts`** - Game logic
- **`/app/lib/ai.ts`** - AI opponent

### Card Dimensions (LAYOUT constants):
- Width: `70px`
- Height: `95px`
- Border Radius: `8px`
- **All cards (grid, deck, discard) use these exact dimensions**

---

## Recent Changes

### ✅ Card Size Parity Fix (Nov 3, 2025)
- Fixed deck & discard pile to match grid card dimensions
- All cards now use `LAYOUT.CARD_WIDTH` and `LAYOUT.CARD_HEIGHT`
- Removed padding/sizing differences
- Labels positioned outside cards to maintain consistent dimensions

### 🗄️ Web Version Archived
- Moved web version to `/web-version-archived/`
- Focus shifted to mobile-only development
- Stopped web dev server (port 8080)

---

## Commands

```bash
# Development
npx expo start              # Start Expo server
npx expo start --clear      # Start with cache cleared

# Don't use these (web version archived):
# npm run dev               # ❌ Web version (archived)
# npm run build             # ❌ Web version (archived)
```

---

## Status

✅ **Mobile App**: Active development
🗄️ **Web Version**: Archived (not maintained)
📱 **Platform**: iOS & Android via Expo Go

---

**Last Updated**: November 3, 2025
**Focus**: Mobile-only game development
