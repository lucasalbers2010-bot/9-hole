# Solo Play Behavior Report  
**Canonical Source of Truth for Gameplay Parity**

---

## 1. State Machine & Game Phases

### **Phases**
| Phase | Description | Entry Condition | Exit Condition |
|-------|-------------|-----------------|----------------|
| `setup` | Manual card selection (player flips 2 cards) | Game start | Player flips 2nd card |
| `playing` | Active turn-based gameplay | Setup complete | All player cards revealed |
| `finished` | Round/game over | All cards revealed | New game/round |

### **Transitions**
```
setup → playing (when cardsFlippedCount === 2)
playing → finished (when all player cards revealed)
finished → setup (startNewGame() or startRound())
```

### **Guard Conditions**
- **Setup flip**: `!card.revealed && cardsFlippedCount < 2`
- **Card replace**: `drawnCard !== null && index valid`
- **Penalty flip**: `pendingPenaltyFlip && !card.revealed`
- **Discard select**: `discardPile.length > 0 && !drawnCard`

---

## 2. Interaction Model (CANONICAL)

### **Setup Phase**
1. Player manually flips **exactly 2 cards** (no auto-flips)
2. AI auto-flips 2 random cards (hidden from player)
3. Deck/discard **disabled** until setup complete
4. Message: `"Flip 1 more card to start"` → `"Tip: Draw from deck..."`

### **Deck Interaction**
1. **Tap deck** → Card flips **in-place** (300ms animation)
2. Deck card **highlights** with yellow glow
3. Player **taps own card** → instant swap
4. Card moves to discard with **300ms slide**
5. Turn advances after **500ms delay**

### **Discard Interaction**
1. **Tap discard once** → Highlight (yellow glow)
2. **Tap again** → Unhighlight (cancel)
3. **Tap own card** → Replace with discard card
4. **No confirmation dialog** (direct action)

### **Discard Drawn Card (Penalty Flow)**
1. **Tap "Discard This Card" button**
2. Card slides to discard (300ms)
3. `pendingPenaltyFlip = true`
4. Message: `"Penalty: Flip one of your cards"`
5. Player **taps unrevealed card** → flip (300ms)
6. Turn advances (500ms delay)

### **Highlight Rules**
- **Only ONE active highlight** at a time (deck OR discard)
- Selecting deck **cancels** discard highlight
- Selecting discard **cancels** deck highlight
- Replacing card **clears all highlights**

---

## 3. Animation Timings (EXACT VALUES)

### **Card Animations**
| Action | Duration | Easing | Notes |
|--------|----------|--------|-------|
| **Flip** | 300ms | `cubic-bezier(0.4,0,0.2,1)` | In-place rotation |
| **Slide** | 250ms | `cubic-bezier(0.4,0,0.2,1)` | Deck → discard |
| **Draw** | 250ms | `cubic-bezier(0.4,0,0.2,1)` | Deck → hand |

### **State Transitions**
| Transition | Delay | Trigger |
|------------|-------|---------|
| **Turn advance** | 500ms | After card replace |
| **End round** | 1000ms | All cards revealed |
| **Penalty start** | 300ms | After discard animation |

### **Animation Properties**
- **Transform/opacity ONLY** (no layout shifts)
- **60 FPS target** (requestAnimationFrame)
- **Stable node keys** (prevents flicker)
- **Sequential completion** (no interrupt)

---

## 4. Visual/Layout (CANONICAL)

### **Card Grid**
- **4 columns × 2 rows** (8 cards total)
- **Gap**: 8px mobile, 12px desktop
- **Card size**: Responsive (max 120px)
- **Border-radius**: 8px
- **Shadow**: `0 2px 8px rgba(0,0,0,0.1)`

### **Deck/Discard**
- **Centered horizontally** (flex layout)
- **Gap**: 16px between deck/discard
- **Z-index**: Discard pile = deck + 1 (prevent overlap)

### **Highlights**
| State | Style |
|-------|-------|
| **Selected card** | `ring-2 ring-yellow-400` |
| **Drawn card** | `ring-2 ring-blue-400` |
| **Discard selected** | `ring-2 ring-green-400` |
| **Disabled** | `opacity-50 cursor-not-allowed` |

### **Discard Pile Rendering**
- **Top card uses SAME component** as player cards
- **Same key structure** (`discard-pile-top`)
- **No flicker** (stable render path)

---

## 5. Audio/Haptics (EXACT MAPPING)

### **Audio Events**
| Action | Sound | Timing |
|--------|-------|--------|
| Game start | `cardShuffle` | Immediate |
| Flip card | `cardFlip` | On click |
| Draw card | `cardFlip` | On click |
| Place card | `cardPlace` | On replace |
| Discard | `cardPlace` | On discard |
| Turn end | `yourTurn` | 500ms delay |

### **Haptic Events**
| Action | Intensity | Timing |
|--------|-----------|--------|
| Setup flip | `light` | On flip |
| Penalty flip | `light` | On flip |
| Card replace | `medium` | On replace |
| Discard select | `medium` | On select |
| Cancel action | `light` | On cancel |

---

## 6. Setup Phase (CRITICAL)

### **Player Side**
1. **Manual flip**: Player clicks 2 cards
2. `cardsFlippedCount` increments (0 → 1 → 2)
3. **No auto-flips** for player
4. Deck/discard **dimmed** until complete

### **AI Side**
1. **Auto-flip**: 2 random cards revealed
2. Hidden from player view
3. Immediate (no delay)

### **Transition**
```typescript
if (cardsFlippedCount === 2) {
  setGamePhase('playing');
  setMessage("Tip: Draw from deck for 2 options...");
}
```

---

## 7. Turn Flow (CANONICAL)

### **Player Turn**
1. **Draw** (deck or discard) → card highlights
2. **Select target** (tap own card) → instant replace
3. **500ms delay** → AI turn starts

### **AI Turn**
1. **3000ms think** (or 500ms quick play)
2. AI draws → **3500ms delay**
3. AI places → **3500ms delay**
4. Turn back to player

### **Skip Turn** (1 unrevealed rule)
- Only available when **1 unrevealed card** remains
- Draws then immediately discards
- Triggers **penalty flip**

---

## 8. End-of-Round Logic

### **Trigger**
```typescript
const revealedCount = newCards.filter(c => c.revealed).length;
if (revealedCount === 8) {
  // Player revealed all → AI final turn
  setTimeout(() => aiFinalTurn(), 1000);
}
```

### **Final Scoring**
1. Calculate both scores (matching columns, bonuses)
2. **1000ms delay** → show results
3. Victory screen with confetti
4. Options: Replay, Exit

---

## 9. Auto-Run System

### **Triggers**
- **2 minutes inactivity** → `autoRunEnabled = true`
- **5 minutes inactivity** → `isConnected = false`

### **Behavior**
- Auto-draws from deck
- Replaces random unrevealed or highest revealed
- **1500ms delay** between actions

---

## 10. Edge Cases

### **Empty Deck**
- Discard becomes new deck (reshuffle)
- No crash/error state

### **Discard Selection Cancel**
- Returns card to discard pile
- Clears `discardSelected` state
- Re-enables deck

### **Penalty Cancel**
- Not allowed (must flip card)
- UI blocks other actions

---

## Summary Metrics

| Metric | Value |
|--------|-------|
| **Total animation duration** | 300ms flip + 250ms slide |
| **Turn advance delay** | 500ms |
| **Round end delay** | 1000ms |
| **AI think time (normal)** | 3000ms |
| **AI think time (quick)** | 500ms |
| **Penalty flip delay** | 300ms |
| **FPS target** | 60 |
| **Zero flicker** | ✅ Stable keys |
| **Zero layout shift** | ✅ Transform/opacity only |

---

**Status**: ✅ CANONICAL REFERENCE COMPLETE  
**Last Updated**: 2025-10-21  
**Source**: `src/pages/Game.tsx` (Lines 1-1566)
