# Nine Harmony Club - Development Documentation

## Project Overview

**Nine Harmony Club** is a mobile-first card game application built with React, TypeScript, and Supabase. The game is a digital implementation of the classic 9-hole golf card game, featuring both solo and multiplayer modes with real-time synchronization.

### Live Development Server
- **Local URL**: http://localhost:8080/
- **Network URL**: http://192.168.0.161:8080/

---

## Tech Stack

### Frontend
- **Framework**: React 18.3.1
- **Build Tool**: Vite 5.4.19
- **Language**: TypeScript 5.8.3
- **Styling**: Tailwind CSS 3.4.17
- **UI Components**: shadcn/ui (Radix UI primitives)
- **State Management**: @tanstack/react-query 5.83.0
- **Routing**: React Router DOM 6.30.1
- **Theming**: next-themes 0.4.6

### Backend
- **Backend as a Service**: Supabase
- **Authentication**: Supabase Auth
- **Database**: PostgreSQL (via Supabase)
- **Real-time**: Supabase Realtime
- **Storage**: Supabase Storage

### Mobile
- **Framework**: Capacitor 7.4.3
- **Platforms**: iOS, Android
- **Native Features**: Haptics, Status Bar

### Testing
- **Testing Framework**: Vitest 3.2.4
- **Testing Library**: @testing-library/react 16.3.0
- **Test Environment**: jsdom 27.0.0

---

## Quick Start

### Prerequisites
- Node.js (v16 or higher recommended)
- npm or yarn package manager
- Supabase account (backend is already configured)

### Installation & Running

1. **Clone the repository** (if not already done):
```bash
git clone https://github.com/lucasalbers2010-bot/9-hole.git
cd 9-hole
```

2. **Install dependencies**:
```bash
npm install
```

3. **Environment Setup**:
The `.env` file is already configured with Supabase credentials:
```
VITE_SUPABASE_PROJECT_ID="xuriyusqwpbkmbrxqgtm"
VITE_SUPABASE_PUBLISHABLE_KEY="eyJhbGci..."
VITE_SUPABASE_URL="https://xuriyusqwpbkmbrxqgtm.supabase.co"
```

4. **Start development server**:
```bash
npm run dev
```

The application will be available at:
- Local: http://localhost:8080/
- Network: http://192.168.0.161:8080/

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite development server on port 8080 |
| `npm run build` | Build for production |
| `npm run build:dev` | Build in development mode |
| `npm run preview` | Preview production build locally |
| `npm run lint` | Run ESLint for code quality |

---

## Project Structure

```
9-hole/
├── public/                      # Static assets
│   ├── favicon.ico
│   ├── manifest.json           # PWA manifest
│   ├── sw.js                   # Service worker
│   └── robots.txt
├── src/
│   ├── assets/                 # Images, cards, logos
│   │   ├── cards/              # Card images (0-12, vintage variants)
│   │   └── *.{png,jpg,jpeg}    # Game assets
│   ├── components/             # React components
│   │   ├── ui/                 # shadcn/ui components
│   │   ├── admin/              # Admin panel components
│   │   ├── dev/                # Developer tools
│   │   ├── effects/            # Visual effects (confetti, sparkles)
│   │   └── *.tsx               # Game components
│   ├── hooks/                  # Custom React hooks
│   │   ├── useAudio.tsx
│   │   ├── useGameSync.tsx
│   │   ├── useGameplayEngine.tsx
│   │   ├── useHaptics.tsx
│   │   ├── useUnifiedMultiplayer.tsx
│   │   └── *.tsx
│   ├── i18n/                   # Internationalization
│   │   ├── en.json
│   │   ├── es.json
│   │   ├── fr.json
│   │   ├── de.json
│   │   ├── ja.json
│   │   └── pt.json
│   ├── integrations/           # Third-party integrations
│   │   └── supabase/
│   │       ├── client.ts       # Supabase client configuration
│   │       └── types.ts        # Database types
│   ├── pages/                  # Page components (routes)
│   │   ├── Index.tsx           # Landing page
│   │   ├── Home.tsx            # Main menu
│   │   ├── Game.tsx            # Solo game
│   │   ├── MultiplayerLobby.tsx
│   │   ├── MultiplayerGame.tsx
│   │   ├── Auth.tsx            # Authentication
│   │   ├── Settings.tsx
│   │   └── *.tsx
│   ├── utils/                  # Utility functions
│   │   ├── GameplayEngine.ts
│   │   ├── MultiplayerSyncEngine.ts
│   │   ├── UnifiedMultiplayerEngine.ts
│   │   ├── AudioManager.ts
│   │   ├── PerformanceBudget.ts
│   │   ├── QAValidator.ts
│   │   └── *.ts
│   ├── test/                   # Test files
│   │   ├── setup.ts
│   │   ├── gameLogic.test.ts
│   │   └── *.test.ts
│   ├── App.tsx                 # Main app component
│   ├── main.tsx                # Entry point
│   └── index.css               # Global styles
├── supabase/                   # Supabase configuration
│   ├── config.toml
│   ├── functions/              # Edge functions
│   └── migrations/             # Database migrations
├── design/                     # Design documentation
├── reports/                    # QA and implementation reports
├── .env                        # Environment variables (DO NOT COMMIT)
├── .gitignore
├── capacitor.config.ts         # Capacitor mobile configuration
├── components.json             # shadcn/ui configuration
├── package.json
├── tailwind.config.ts
├── tsconfig.json
├── vite.config.ts
└── claude.md                   # This file
```

---

## Key Features

### Game Modes
1. **Solo Play** (`/game`)
   - Single-player card game
   - AI opponent or self-play
   - Score tracking and history

2. **Multiplayer** (`/multiplayer-lobby`, `/multiplayer/game/:gameId`)
   - Real-time multiplayer via Supabase Realtime
   - Room creation and joining
   - Synchronized game state
   - Turn-based gameplay

3. **Family Trophy** (`/family-trophy`)
   - Tournament mode for families
   - Leaderboards and achievements

### Core Features
- **Authentication**: User accounts via Supabase Auth
- **Real-time Sync**: Live multiplayer using Supabase Realtime channels
- **Responsive Design**: Mobile-first, works on all screen sizes
- **Dark Mode**: Theme toggle with system preference detection
- **PWA Support**: Installable web app with service worker
- **Haptic Feedback**: Touch feedback on mobile devices (via Capacitor)
- **Audio System**: Sound effects and background music
- **Performance Monitoring**: Built-in QA validation and FPS tracking
- **Internationalization**: Support for 6 languages (EN, ES, FR, DE, JA, PT)

---

## Application Routes

| Route | Component | Description |
|-------|-----------|-------------|
| `/` | Index | Landing page |
| `/auth` | Auth | User authentication |
| `/home` | Home | Main menu |
| `/game` | Game | Solo gameplay |
| `/join` | Join | Join multiplayer game |
| `/multiplayer-lobby` | MultiplayerLobby | Create/join game rooms |
| `/multiplayer/game/:gameId` | MultiplayerGame | Active multiplayer game |
| `/settings` | Settings | User preferences |
| `/rules` | Rules | Game rules and instructions |
| `/help` | HelpFeedback | Help center and feedback |
| `/admin` | AdminPanel | Admin dashboard (restricted) |
| `/family-trophy` | FamilyTrophy | Family tournament hub |
| `/family-tournament/:tournamentId` | FamilyTournament | Active tournament |
| `/features` | Features | Feature showcase |
| `/journey` | Journey | Player journey/onboarding |
| `/demo` | Demo | Interactive demo |
| `/tip-the-caddy` | TipTheCaddy | Tip/donate page |
| `*` | NotFound | 404 page |

---

## Supabase Integration

### ✅ Connection Status: ACTIVE
Your localhost is **already connected** to Supabase! See [SUPABASE_CONNECTION_STATUS.md](SUPABASE_CONNECTION_STATUS.md) for full details.

### Configuration
Supabase is configured in `/src/integrations/supabase/client.ts`:
- Project ID: `xuriyusqwpbkmbrxqgtm`
- URL: `https://xuriyusqwpbkmbrxqgtm.supabase.co`
- Authentication: localStorage persistence, auto-refresh tokens

**Environment Variables** (already configured in `.env`):
```env
VITE_SUPABASE_PROJECT_ID="xuriyusqwpbkmbrxqgtm"
VITE_SUPABASE_PUBLISHABLE_KEY="eyJhbGci..." # Anon key
VITE_SUPABASE_URL="https://xuriyusqwpbkmbrxqgtm.supabase.co"
```

### Features Used
1. **Authentication**
   - Email/password auth
   - Session management
   - Protected routes

2. **Database**
   - PostgreSQL tables for:
     - User profiles
     - Game sessions
     - Multiplayer rooms
     - Scores and achievements
     - Family tournaments
     - Feedback submissions

3. **Realtime**
   - Multiplayer game synchronization
   - Live lobby updates
   - Real-time score updates

4. **Storage** (if applicable)
   - User avatars
   - Game assets

### Database Migrations
All migrations are in `/supabase/migrations/` with timestamps from Oct 2025.

---

## Mobile Development (Capacitor)

### Configuration
See `capacitor.config.ts`:
- **App ID**: `app.lovable.00bff159f8dd4d0889bb3b47beafb567`
- **App Name**: Nine Hole - Golf Card Game
- **Web Dir**: `dist`

### Build for Mobile

1. **Build web assets**:
```bash
npm run build
```

2. **Sync with native projects**:
```bash
npx cap sync
```

3. **Open in IDE**:
```bash
# iOS
npx cap open ios

# Android
npx cap open android
```

### Native Plugins Used
- **@capacitor/haptics**: Touch feedback
- **@capacitor/status-bar**: Status bar styling

---

## Performance & QA

### Built-in QA Validation
The app includes an automated QA validation suite that runs in development mode:
- Runs 5 seconds after app load
- Validates:
  - Frame rate (target: 60 FPS)
  - Memory usage
  - API response times
  - UI responsiveness
  - Critical functionality
- Results logged to console

### Performance Monitoring
- **Web Vitals**: LCP, FID, CLS tracking
- **FPS Monitoring**: Continuous frame rate tracking
- **Performance Budget**: Defined thresholds for metrics
- **Bundle Optimization**: Code splitting with manual chunks

### Testing
```bash
# Run tests
npm run test

# Run tests with coverage
npm run test -- --coverage
```

---

## Development Tips

### Testing Multiplayer Locally
To test multiplayer with two accounts simultaneously, see **[MULTIPLAYER_TESTING_GUIDE.md](MULTIPLAYER_TESTING_GUIDE.md)** for:
- Browser isolation methods (Incognito, Profiles, Multiple Browsers)
- Step-by-step test scripts
- Troubleshooting common issues
- DevTools debugging tips

**Test Accounts**: `lalbers` and `lucasalbers2010`

### Hot Module Replacement (HMR)
Vite provides instant HMR. Changes to React components, styles, and most code will update without full page reload.

### Component Development
1. Use the existing shadcn/ui components in `/src/components/ui/`
2. Follow the established patterns in `/src/components/`
3. Custom hooks are in `/src/hooks/`

### Styling
- Tailwind CSS utility classes
- Custom colors defined in `tailwind.config.ts`:
  - `clubhouse-gold`
  - `fairway-green`
  - `evening-navy`
  - `brand-cyan`
- Dark mode: Use `dark:` prefix

### State Management
- Local state: React `useState`, `useReducer`
- Server state: `@tanstack/react-query`
- Real-time: Supabase Realtime hooks

---

## Troubleshooting

### Port Already in Use
If port 8080 is occupied:
```bash
# Kill process on port 8080
lsof -ti:8080 | xargs kill -9

# Or change port in vite.config.ts
```

### Build Errors
```bash
# Clear cache and rebuild
rm -rf node_modules dist .vite
npm install
npm run build
```

### Supabase Connection Issues
1. Verify `.env` variables are set correctly
2. Check Supabase project is active: https://app.supabase.com
3. Verify network connection
4. Check browser console for specific errors

### TypeScript Errors
```bash
# Check TypeScript compilation
npx tsc --noEmit
```

---

## Documentation Files

The repository includes extensive documentation:
- **Implementation Reports**: `*_IMPLEMENTATION_*.md`
- **QA Reports**: `QA_*.md`, `FINAL_QA_REPORT.md`
- **Feature Docs**: `MULTIPLAYER_*.md`, `APPLE_*.md`
- **Design Docs**: `/design/*.md`
- **Test Reports**: `/reports/*.md`

---

## Resources

### External Links
- **Lovable Project**: https://lovable.dev/projects/00bff159-f8dd-4d08-89bb-3b47beafb567
- **GitHub Repo**: https://github.com/lucasalbers2010-bot/9-hole
- **Supabase Dashboard**: https://app.supabase.com/project/xuriyusqwpbkmbrxqgtm

### Technologies Documentation
- [React](https://react.dev)
- [TypeScript](https://www.typescriptlang.org)
- [Vite](https://vitejs.dev)
- [Tailwind CSS](https://tailwindcss.com)
- [shadcn/ui](https://ui.shadcn.com)
- [Supabase](https://supabase.com/docs)
- [Capacitor](https://capacitorjs.com)

---

## License & Credits

**Project**: Nine Harmony Club
**Type**: Golf Card Game (9-Hole)
**Version**: 0.0.0
**Build Date**: October 2025

---

## Next Steps

1. **Access the game**: Open http://localhost:8080/ in your browser
2. **Explore pages**: Navigate through different routes
3. **Test multiplayer**: Open multiple browser tabs to test real-time sync
4. **Check console**: View QA validation results and performance metrics
5. **Make changes**: Edit files and see HMR in action
6. **Review docs**: Check implementation reports for feature details

---

## Development Status

### Completed Features
✅ Solo gameplay
✅ Multiplayer with real-time sync
✅ Authentication system
✅ Mobile optimization
✅ Dark mode
✅ PWA support
✅ Haptic feedback
✅ Audio system
✅ QA validation suite
✅ Performance monitoring
✅ Internationalization
✅ Family trophy/tournament mode

### Known Issues
⚠️ 2 moderate severity npm audit warnings (check with `npm audit`)

### Recent Fixes
✅ **Fixed: Multiplayer `loadGameState` Error** (Oct 22, 2025)
- **Issue**: `ReferenceError: loadGameState is not defined` when playing multiplayer
- **Cause**: Function was deleted during refactoring but 4 references remained
- **Fix**: Replaced all `loadGameState()` calls with `forceResync()` from unified multiplayer engine
- **Files Modified**: `/src/pages/MultiplayerGame.tsx` (lines 269, 335, 417, 607)

---

**Last Updated**: October 22, 2025
**Documentation by**: Claude (Anthropic)
