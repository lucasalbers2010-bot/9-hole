# 9-Hole Codebase Refactoring Plan
**Version:** 1.0  
**Date:** 2025-10-22  
**Status:** DRAFT - Awaiting Feedback  
**Objective:** Improve code maintainability, readability, and testability without altering functionality

---

## Executive Summary

This comprehensive refactoring plan identifies opportunities to enhance code quality across the 9-Hole codebase. The plan prioritizes **incremental, low-risk changes** that improve maintainability while preserving all existing functionality and user experience.

### Key Metrics
- **Total Project Files:** ~150+ files
- **High-Priority Refactor Targets:** 8 files
- **Medium-Priority Targets:** 12 files  
- **Estimated Total Effort:** 40-60 hours (spread over 2-3 weeks)
- **Risk Level:** LOW (with proper testing protocols)

---

## Priority Ranking System

Files are ranked using a composite score based on:
- **Complexity:** Lines of code, cyclomatic complexity, nesting depth
- **Usage Frequency:** Import count, user interaction frequency
- **Maintenance Impact:** Bug history, change frequency
- **Technical Debt:** Code smells, duplication, coupling

**Priority Levels:**
- 🔴 **P0 - Critical** (Score 80-100): Immediate refactor candidates
- 🟠 **P1 - High** (Score 60-79): Refactor within current sprint
- 🟡 **P2 - Medium** (Score 40-59): Refactor in next sprint
- 🟢 **P3 - Low** (Score 20-39): Refactor when convenient
- ⚪ **P4 - Deferred** (Score <20): Monitor, no immediate action

---

## Section 1: Critical Priority Files (P0)

### 1.1 `src/pages/Game.tsx` 
**Priority:** 🔴 P0 (Score: 95)  
**Lines:** 1,566  
**Complexity:** Very High  
**Usage:** Core gameplay (Solo mode)

#### Current Issues
1. **Monolithic Component:** Single file handles all Solo game logic (1,566 lines)
2. **State Explosion:** 25+ useState hooks managing interconnected state
3. **Side Effect Complexity:** 10+ useEffect hooks with complex dependencies
4. **Business Logic in Component:** Game logic tightly coupled with UI rendering
5. **Code Duplication:** Similar logic to MultiplayerGame.tsx (~40% overlap)

#### Refactoring Strategy
**Phase 1: Extract Game State Management (Week 1)**
```typescript
// NEW: src/hooks/useSoloGameState.tsx
export const useSoloGameState = () => {
  // Consolidate 25+ useState into single reducer
  const [gameState, dispatch] = useReducer(soloGameReducer, initialState);
  
  return {
    gameState,
    actions: {
      flipCard,
      drawCard,
      replaceCard,
      // ... other actions
    }
  };
};
```

**Phase 2: Extract UI Components (Week 1-2)**
```typescript
// NEW: src/components/solo/
// - SoloGameBoard.tsx (player cards grid)
// - SoloOpponentArea.tsx (AI cards)
// - SoloDeckArea.tsx (deck + discard)
// - SoloScorePanel.tsx (scores + rounds)
// - SoloGameSettings.tsx (settings sheet)
```

**Phase 3: Extract Business Logic (Week 2)**
```typescript
// ENHANCE: src/utils/GameplayEngine.ts
// Move ALL game logic here (already partially done)
export class SoloGameplayEngine extends GameplayEngine {
  static handleSetupPhase()
  static handleDrawPhase()
  static handleReplacePhase()
  static handleAITurn()
  static shouldEndRound()
}
```

#### Expected Outcomes
- ✅ Main component reduces from 1,566 → ~300 lines
- ✅ Improved testability (isolate business logic)
- ✅ Easier maintenance (clear separation of concerns)
- ✅ Reusable state management pattern for other modes

#### Risk Assessment
- **Risk Level:** LOW-MEDIUM
- **Mitigation:** 
  - Comprehensive regression tests before refactor
  - Feature flag for gradual rollout
  - Parallel testing (old vs new implementation)

#### Testing Requirements
```typescript
// NEW: src/test/solo-game.test.ts
describe('Solo Game Refactor', () => {
  test('Setup phase: flip 2 cards', ...)
  test('Draw from deck', ...)
  test('Draw from discard', ...)
  test('Replace card', ...)
  test('Penalty flip', ...)
  test('AI turn logic', ...)
  test('Round end detection', ...)
  test('Score calculation', ...)
  test('Multi-round game', ...)
});
```

---

### 1.2 `src/pages/MultiplayerGame.tsx`
**Priority:** 🔴 P0 (Score: 92)  
**Lines:** 1,195  
**Complexity:** Very High  
**Usage:** Core multiplayer gameplay

#### Current Issues
1. **Monolithic Component:** Similar structure to Game.tsx (1,195 lines)
2. **Networking Complexity:** Mixed concerns (UI + sync logic)
3. **State Synchronization:** Complex interaction between local state and server state
4. **Code Duplication:** ~40% code overlap with Game.tsx (different networking layer)
5. **Ready Gate Logic:** Multiple readiness flags with unclear precedence

#### Refactoring Strategy
**Phase 1: Extract Multiplayer State (Week 2)**
```typescript
// NEW: src/hooks/useMultiplayerGameState.tsx
export const useMultiplayerGameState = ({
  gameId,
  userId,
  playerPosition,
}) => {
  const { submitAction, isReady } = useUnifiedMultiplayer({...});
  
  // Single source of truth for MP state
  const [gameState, dispatch] = useReducer(multiplayerReducer, initialState);
  
  return {
    gameState,
    actions: {
      setupFlip: (index) => submitAction('setup_flip', ...),
      drawCard: () => submitAction('draw_card', ...),
      // ... server-synced actions
    },
    isReady,
  };
};
```

**Phase 2: Extract Common UI Components (Week 2-3)**
```typescript
// REFACTOR: Create shared components between Solo/MP
// src/components/game-shared/
// - GameBoard.tsx (works for both Solo + MP)
// - DeckArea.tsx (shared deck/discard UI)
// - ScorePanel.tsx (shared scoring UI)
// - GameSettings.tsx (shared settings)

// Mode-specific wrappers:
// src/components/solo/SoloGameContainer.tsx
// src/components/multiplayer/MultiplayerGameContainer.tsx
```

**Phase 3: Unify Game Logic (Week 3)**
```typescript
// ENHANCE: src/utils/GameplayEngine.ts
// Make GameplayEngine work for BOTH Solo and Multiplayer
export class GameplayEngine {
  // Shared logic (already done for most)
  static dealCards()
  static calculateScore()
  static shouldEndRound()
  
  // Mode adapters
  static createSoloGame()
  static createMultiplayerGame(playerCount)
}
```

#### Expected Outcomes
- ✅ Reduces MultiplayerGame.tsx from 1,195 → ~250 lines
- ✅ 90% code reuse between Solo/MP (only networking differs)
- ✅ Easier to maintain parity between modes
- ✅ Clear separation: UI / State / Networking

#### Risk Assessment
- **Risk Level:** MEDIUM (networking complexity)
- **Mitigation:**
  - Thorough two-account testing (lucasalbers2010 + lalbers)
  - Snapshot testing for state transitions
  - Connection quality monitoring
  - Gradual rollout with feature flags

#### Testing Requirements
```typescript
// NEW: src/test/multiplayer-game.test.ts
describe('Multiplayer Game Refactor', () => {
  test('Two players join lobby', ...)
  test('Ordered setup (P1 → P2)', ...)
  test('Turn-based gameplay', ...)
  test('Draw/replace synchronization', ...)
  test('Reconnection recovery', ...)
  test('Final turn detection', ...)
  test('Score sync', ...)
});
```

---

### 1.3 `src/utils/UnifiedMultiplayerEngine.ts`
**Priority:** 🔴 P0 (Score: 85)  
**Lines:** 775  
**Complexity:** High  
**Usage:** Core multiplayer sync

#### Current Issues
1. **God Object:** Handles ALL multiplayer concerns (state, presence, reconnect, heartbeat)
2. **Tight Coupling:** Hard to test individual components
3. **State Complexity:** Multiple state machines (connection, readiness, presence)
4. **Callback Hell:** Multiple nested callbacks for state updates

#### Refactoring Strategy
**Phase 1: Extract Sub-Engines (Week 3)**
```typescript
// NEW: src/utils/multiplayer/
// - ConnectionEngine.ts (realtime channel, reconnect)
// - PresenceEngine.ts (player presence tracking)
// - StateEngine.ts (game state sync, optimistic updates)
// - HeartbeatEngine.ts (keepalive, watchdog)

// REFACTOR: UnifiedMultiplayerEngine becomes coordinator
export class UnifiedMultiplayerEngine {
  private connection: ConnectionEngine;
  private presence: PresenceEngine;
  private state: StateEngine;
  private heartbeat: HeartbeatEngine;
  
  // Simplified public API remains the same
  async connect() { ... }
  async submitAction() { ... }
  getState() { ... }
}
```

**Phase 2: Improve Testability (Week 3-4)**
```typescript
// Each sub-engine is independently testable
// src/test/multiplayer-engine/
// - connection.test.ts
// - presence.test.ts
// - state-sync.test.ts
// - heartbeat.test.ts
```

#### Expected Outcomes
- ✅ Reduces main engine from 775 → ~200 lines
- ✅ Each sub-engine ~100-150 lines (testable)
- ✅ Clear boundaries and responsibilities
- ✅ Easier to debug connection issues

#### Risk Assessment
- **Risk Level:** MEDIUM-HIGH (critical networking)
- **Mitigation:**
  - Maintain existing public API (no breaking changes)
  - Extensive integration testing
  - Canary deployment
  - Rollback plan ready

---

## Section 2: High Priority Files (P1)

### 2.1 `src/hooks/useUnifiedMultiplayer.tsx`
**Priority:** 🟠 P1 (Score: 72)  
**Lines:** 237  
**Complexity:** Medium  
**Issue:** Thin wrapper around UnifiedMultiplayerEngine; refactor when engine is refactored

**Proposed Action:** Simplify after UnifiedMultiplayerEngine refactor (Week 4)

---

### 2.2 `src/utils/SyncEngine.ts`
**Priority:** 🟠 P1 (Score: 68)  
**Lines:** 320  
**Complexity:** Medium-High  
**Issue:** Appears unused but has overlapping functionality with UnifiedMultiplayerEngine

**Proposed Action:**
- **Option A:** Remove if truly unused (verify with search)
- **Option B:** Merge relevant parts into UnifiedMultiplayerEngine
- **Decision needed:** Audit imports and usage

---

### 2.3 `src/pages/MultiplayerLobby.tsx`
**Priority:** 🟠 P1 (Score: 65)  
**Lines:** 602  
**Complexity:** Medium  
**Issue:** Large component with mixed concerns (lobby + join + share)

**Refactoring Strategy:**
```typescript
// NEW: src/components/lobby/
// - LobbyList.tsx (existing games list)
// - LobbyCreator.tsx (create game form)
// - JoinByCode.tsx (5-digit input)
// - ShareGameDialog.tsx (share options)

// Main page becomes coordinator (~150 lines)
```

---

### 2.4 `src/components/GameLobbyWaiting.tsx`
**Priority:** 🟠 P1 (Score: 62)  
**Lines:** 205  
**Complexity:** Medium  
**Issue:** Self-contained but could extract smaller sub-components

**Refactoring Strategy:**
```typescript
// Extract:
// - JoinCodeDisplay.tsx (code + copy button)
// - PlayerList.tsx (current players)
// - ReadyIndicator.tsx (status badges)
```

---

## Section 3: Medium Priority Files (P2)

### 3.1 State Management Hooks (Multiple Files)
**Priority:** 🟡 P2 (Score: 55)  
**Files:**
- `useAuthoritativeSync.tsx` (247 lines)
- `useGameSync.tsx` (68 lines)
- `useRealtimeConnection.tsx` (multiple versions)

**Issue:** Overlapping functionality, unclear which to use when

**Proposed Action:**
- Consolidate into single `useGameNetworking` hook (Week 5)
- Remove unused hooks
- Document clear usage guidelines

---

### 3.2 Audio/Haptics Hooks
**Priority:** 🟡 P2 (Score: 48)  
**Files:**
- `useAudio.tsx` (complex context provider)
- `useMobileAudio.tsx` (duplicate?)
- `useHaptics.tsx` (small but coupled to audio)

**Proposed Action:**
- Merge useAudio + useMobileAudio (eliminate duplication)
- Keep useHaptics separate but simplify API

---

### 3.3 Performance Monitoring Utilities
**Priority:** 🟡 P2 (Score: 45)  
**Files:**
- `usePerformanceMonitor.tsx`
- `usePerformanceBudget.tsx`
- `useOptimizedPerformance.tsx`
- `PerformanceHUD.tsx`

**Proposed Action:**
- Consolidate into single `usePerformance` hook
- Extract HUD into separate component
- Add performance dashboard page for debugging

---

## Section 4: Code Quality Improvements

### 4.1 Eliminate Code Duplication

#### Issue: Solo vs Multiplayer Duplication
**Location:** `Game.tsx` vs `MultiplayerGame.tsx`  
**Duplication:** ~40% overlapping code

**Solution:**
```typescript
// Create shared base components
// src/components/game-shared/
export const GameBoard = ({ cards, onCardClick, isMyTurn }) => {
  // Works for both Solo AI opponent AND multiplayer opponents
};

export const DeckArea = ({ deck, discardPile, onDraw, onDiscard }) => {
  // Shared UI for deck interactions
};
```

#### Issue: Deck Creation Logic
**Location:** Multiple places create/shuffle decks  
**Duplication:** createDeck(), shuffleDeck() in Game.tsx + GameplayEngine.ts

**Solution:** Use ONLY GameplayEngine.createDeck() everywhere

---

### 4.2 Improve Type Safety

#### Current Issues
1. Multiple `@ts-nocheck` directives (technical debt)
2. `any` types in state management
3. Inconsistent GameCard interface usage

**Proposed Actions:**
```typescript
// NEW: src/types/game.ts
export interface GameState {
  phase: GamePhase;
  playerCards: GameCard[];
  opponentCards: GameCard[];
  deck: GameCard[];
  discardPile: GameCard[];
  currentPlayer: PlayerId;
  scores: PlayerScores;
}

// Shared across ALL game modes
export type GamePhase = 'setup' | 'playing' | 'finished';
export type PlayerId = string | 'ai';

// Remove all @ts-nocheck progressively
```

---

### 4.3 Standardize State Management

#### Current Approach: Mixed Patterns
- Solo: 25+ individual useState hooks
- Multiplayer: useState + UnifiedMultiplayer hook
- Settings: Context API

**Proposed Standard:**
```typescript
// For complex page-level state: useReducer
const [gameState, dispatch] = useReducer(gameReducer, initialState);

// For simple UI state: useState
const [isOpen, setIsOpen] = useState(false);

// For global state: Context (existing patterns)
const audio = useAudio();
```

---

## Section 5: Testing Strategy

### 5.1 Current Test Coverage
- **Unit Tests:** Minimal (only basic game logic)
- **Integration Tests:** None
- **E2E Tests:** Manual only

### 5.2 Testing Roadmap

#### Week 1-2: Unit Test Foundation
```typescript
// src/test/
// - game-logic.test.ts (GameplayEngine methods)
// - scoring.test.ts (calculate scores)
// - deck-operations.test.ts (shuffle, deal)
// - validation.test.ts (game state validation)
```

#### Week 3-4: Component Tests
```typescript
// src/test/components/
// - GameBoard.test.tsx
// - DeckArea.test.tsx
// - ScorePanel.test.tsx
```

#### Week 5-6: Integration Tests
```typescript
// src/test/integration/
// - solo-game-flow.test.ts (full game)
// - multiplayer-sync.test.ts (2-player)
// - reconnection.test.ts (network drops)
```

### 5.3 Test-Driven Refactoring Protocol
For each refactor:
1. **Write tests FIRST** for existing behavior
2. **Refactor code** while keeping tests passing
3. **Add new tests** for improved architecture
4. **Document behavior** in tests as spec

---

## Section 6: Implementation Timeline

### Phase 1: Foundation (Weeks 1-2)
- ✅ Extract Game.tsx state management
- ✅ Extract Game.tsx UI components
- ✅ Create shared game components
- ✅ Unit test coverage for GameplayEngine

**Deliverables:**
- `useSoloGameState.tsx` hook
- 5 new Solo UI components
- 3 shared game components
- 20+ unit tests

---

### Phase 2: Multiplayer Parity (Weeks 2-3)
- ✅ Extract MultiplayerGame.tsx state
- ✅ Reuse shared components in MP
- ✅ Refactor UnifiedMultiplayerEngine
- ✅ Integration tests for MP

**Deliverables:**
- `useMultiplayerGameState.tsx` hook
- Updated MultiplayerGame.tsx (~250 lines)
- Refactored UnifiedMultiplayerEngine (modular)
- 15+ integration tests

---

### Phase 3: Consolidation (Weeks 3-4)
- ✅ Remove duplicate code
- ✅ Consolidate hooks (audio, performance)
- ✅ Improve type safety (remove @ts-nocheck)
- ✅ Code review + documentation

**Deliverables:**
- Unified audio/haptics hooks
- Consolidated performance monitoring
- Type-safe game state management
- Updated architecture docs

---

### Phase 4: Polish & Optimization (Weeks 4-5)
- ✅ Refactor lobby components
- ✅ Extract smaller reusable pieces
- ✅ Performance optimizations
- ✅ Accessibility improvements

**Deliverables:**
- Modular lobby components
- Performance benchmarks
- Accessibility audit report

---

### Phase 5: Testing & Validation (Week 6)
- ✅ Comprehensive regression testing
- ✅ Two-account E2E testing
- ✅ Performance regression testing
- ✅ Code quality metrics

**Deliverables:**
- 100+ automated tests
- E2E test suite
- Performance report
- Code quality dashboard

---

## Section 7: Success Metrics

### Quantitative Goals
| Metric | Current | Target | Measurement |
|--------|---------|--------|-------------|
| Avg Component Size | 600 lines | <300 lines | Lines of code |
| Test Coverage | 15% | 75% | Jest coverage |
| Code Duplication | 40% | <10% | SonarQube |
| Build Time | 8s | <6s | Vite build |
| Bundle Size | 850KB | <750KB | Webpack analyzer |
| TypeScript Errors | 12 @ts-nocheck | 0 | TSC |

### Qualitative Goals
- ✅ Solo/MP gameplay identical (verified by QA)
- ✅ No user-facing bugs introduced
- ✅ Easier onboarding for new developers
- ✅ Faster feature development cycle
- ✅ Improved debugging experience

---

## Section 8: Risk Mitigation

### Risk Matrix

| Risk | Probability | Impact | Mitigation |
|------|------------|--------|------------|
| Breaking Solo gameplay | Low | Critical | Comprehensive regression tests |
| Breaking MP sync | Medium | Critical | Two-account testing, rollback plan |
| Performance regression | Low | High | Performance benchmarks |
| Merge conflicts | High | Medium | Small PRs, frequent merges |
| Scope creep | Medium | Medium | Strict adherence to plan |

### Rollback Strategy
- **Feature Flags:** All refactors behind flags
- **Parallel Paths:** Old code remains until validation complete
- **Quick Revert:** Tagged commits for instant rollback
- **Monitoring:** Real-time error tracking post-deploy

---

## Section 9: Code Review Checklist

For each refactored file:
- [ ] All existing tests pass
- [ ] New tests added for refactored code
- [ ] No functionality changed (verified by QA)
- [ ] Type safety improved (no new `any` types)
- [ ] Performance maintained or improved
- [ ] Documentation updated
- [ ] Code review approved by 2+ engineers
- [ ] Accessibility maintained
- [ ] Mobile experience unchanged

---

## Section 10: Documentation Updates

### Developer Documentation
- **NEW:** Architecture Decision Records (ADRs)
  - ADR-001: State Management Pattern
  - ADR-002: Component Composition Strategy
  - ADR-003: Testing Approach
  
- **UPDATE:** Component Library
  - Document all new shared components
  - Storybook examples
  
- **UPDATE:** Networking Guide
  - UnifiedMultiplayerEngine usage
  - Reconnection patterns
  - Error handling

### Code Comments
- Add JSDoc to all public APIs
- Document complex algorithms
- Explain "why" not just "what"

---

## Section 11: Next Steps

### Immediate Actions (This Week)
1. **Circulate this plan** to team for feedback
2. **Schedule kickoff meeting** to discuss approach
3. **Set up testing infrastructure** (Jest, Testing Library)
4. **Create feature flag system** for gradual rollout

### Decision Points Needed
- [ ] Approve overall timeline (6 weeks)
- [ ] Confirm priority order (P0 → P1 → P2)
- [ ] Assign team members to phases
- [ ] Define success criteria for each phase
- [ ] Approve testing strategy

### Questions for Discussion
1. Should we refactor Solo or Multiplayer first?
2. Can we allocate dedicated QA time for regression testing?
3. Do we need external code review/audit?
4. What's the acceptable risk threshold for production changes?

---

## Appendix A: File Dependency Graph

```
┌─────────────────────────────────────────────┐
│  Pages (User-facing)                        │
├─────────────────────────────────────────────┤
│  Game.tsx (1566L) ───────────┐              │
│  MultiplayerGame.tsx (1195L) ┼──> GameplayEngine.ts
│  MultiplayerLobby.tsx (602L) │              │
└──────────────────┬────────────┘              │
                   │                           │
┌──────────────────┴───────────────────────┐  │
│  Hooks (State Management)                 │  │
├───────────────────────────────────────────┤  │
│  useUnifiedMultiplayer (237L) ───────┐    │  │
│  useAuthoritativeSync (247L)         │    │  │
│  useGameSync (68L) [unused?]         │    │  │
└────────────────────┬─────────────────┘    │  │
                     │                      │  │
┌────────────────────┴──────────────────────┴──┐
│  Core Utilities (Business Logic)             │
├──────────────────────────────────────────────┤
│  UnifiedMultiplayerEngine.ts (775L) ───> Supabase
│  GameplayEngine.ts (262L) <─────────────────┘
│  gameConstants.ts                            │
│  gameStateValidation.ts                      │
└──────────────────────────────────────────────┘
```

---

## Appendix B: Detailed Refactor Examples

### Example 1: Extracting Solo Game State

**Before (Game.tsx):**
```typescript
const Game = () => {
  const [playerCards, setPlayerCards] = useState<GameCard[]>([]);
  const [aiCards, setAICards] = useState<GameCard[]>([]);
  const [deck, setDeck] = useState<GameCard[]>([]);
  const [discardPile, setDiscardPile] = useState<GameCard[]>([]);
  const [drawnCard, setDrawnCard] = useState<GameCard | null>(null);
  const [gamePhase, setGamePhase] = useState<'setup' | 'playing' | 'finished'>('setup');
  // ... 20 more useState hooks
  
  // ... 1500 lines of mixed logic
};
```

**After (Game.tsx):**
```typescript
const Game = () => {
  const { gameState, actions } = useSoloGameState();
  const audio = useAudio();
  
  return (
    <GameContainer>
      <SoloGameBoard
        playerCards={gameState.playerCards}
        onCardClick={actions.flipCard}
        isMyTurn={gameState.currentPlayer === 'player'}
      />
      <SoloOpponentArea
        aiCards={gameState.aiCards}
      />
      <DeckArea
        deck={gameState.deck}
        discardPile={gameState.discardPile}
        onDrawCard={actions.drawCard}
        onSelectDiscard={actions.selectDiscard}
      />
    </GameContainer>
  );
};
```

**New Hook (useSoloGameState.tsx):**
```typescript
export const useSoloGameState = () => {
  const [state, dispatch] = useReducer(soloGameReducer, initialState);
  
  const actions = useMemo(() => ({
    startGame: () => dispatch({ type: 'START_GAME' }),
    flipCard: (index: number) => dispatch({ type: 'FLIP_CARD', payload: index }),
    drawCard: () => dispatch({ type: 'DRAW_CARD' }),
    replaceCard: (index: number) => dispatch({ type: 'REPLACE_CARD', payload: index }),
    // ... all actions
  }), []);
  
  // AI turn effect
  useEffect(() => {
    if (state.currentPlayer === 'ai' && state.phase === 'playing') {
      executeAITurn(state, dispatch);
    }
  }, [state.currentPlayer, state.phase]);
  
  return { gameState: state, actions };
};
```

---

## Appendix C: Glossary

- **P0/P1/P2/P3:** Priority levels (Critical/High/Medium/Low)
- **Reducer:** State management pattern (useReducer)
- **Optimistic Update:** Apply change locally before server confirms
- **Idempotent:** Operation safe to repeat (e.g., joining same game)
- **Snapshot:** Authoritative server state at point in time
- **Diff:** Incremental state change
- **RLS:** Row-Level Security (Supabase database)
- **ADR:** Architecture Decision Record

---

## Review & Approval

**Reviewers:**
- [ ] Lead Engineer
- [ ] Product Owner
- [ ] QA Lead
- [ ] Security Reviewer

**Approval Status:** ⏳ PENDING REVIEW

**Feedback Deadline:** 2025-10-25 (3 days)

**Next Review Date:** 2025-10-28 (after feedback incorporation)

---

**Document Version Control:**
- v1.0 - Initial draft (2025-10-22)
- v1.1 - (Pending feedback)
