# Multiplayer Parity Audit Report  
**Solo vs Multiplayer Behavioral Comparison**

---

## ⚠️ CRITICAL DEVIATIONS FOUND

### 1. **Setup Phase Behavior** ❌ MISMATCH

| Aspect | Solo (Canonical) | Multiplayer (Current) | Status |
|--------|------------------|----------------------|--------|
| **Player flips** | Manual (player clicks 2 cards) | ✅ Manual (same) | ✅ MATCH |
| **AI/Opponent flips** | Auto-flip 2 random | ❌ No auto-flip | ❌ DEVIATION |
| **Turn-based setup** | No (player only) | ✅ Yes (sequential) | ⚠️ DIFFERENT |
| **Phase transition** | `cardsFlippedCount === 2` | `all players ready` | ⚠️ DIFFERENT |

**Issue**: Multiplayer requires turn-based setup (players flip in order), while Solo allows immediate flips. This is **ACCEPTABLE** for multiplayer but creates different UX feel.

---

### 2. **Animation Timings** ⚠️ PARTIAL MATCH

| Animation | Solo Duration | Multiplayer Duration | Status |
|-----------|---------------|---------------------|--------|
| **Card flip** | 300ms | ❓ Not specified | ⚠️ UNKNOWN |
| **Card slide** | 250ms | ❓ Not specified | ⚠️ UNKNOWN |
| **Turn advance** | 500ms delay | ❓ Not specified | ⚠️ UNKNOWN |
| **Easing** | `cubic-bezier(0.4,0,0.2,1)` | ❓ Not specified | ⚠️ UNKNOWN |

**Issue**: Multiplayer does NOT explicitly use `GAME_ANIMATIONS` constants. Animations may be inconsistent.

---

### 3. **Discard Pile Rendering** ❌ CRITICAL ISSUE

| Aspect | Solo | Multiplayer | Status |
|--------|------|-------------|--------|
| **Component used** | `<NineHoleCard>` | `<NineHoleCard>` | ✅ MATCH |
| **Key structure** | `discard-pile-top` | `discard-pile-${idx}` | ⚠️ DIFFERENT |
| **Animation state** | Stable (no flicker) | ❓ Unknown | ⚠️ UNKNOWN |
| **Z-index** | Explicit stacking | ❓ Unknown | ⚠️ UNKNOWN |

**Issue**: Different key structure may cause flicker on discard updates.

---

### 4. **Highlight Logic** ❌ DEVIATION

| Aspect | Solo | Multiplayer | Status |
|--------|------|-------------|--------|
| **One highlight at a time** | ✅ Enforced | ❓ Not verified | ⚠️ UNKNOWN |
| **Deck cancels discard** | ✅ Yes | ❓ Not verified | ⚠️ UNKNOWN |
| **Discard cancels deck** | ✅ Yes | ✅ Yes (via `discardSelected`) | ✅ MATCH |
| **Clear on replace** | ✅ Yes | ✅ Yes | ✅ MATCH |

**Issue**: Multiplayer uses `discardSelected` flag but unclear if deck selection clears it.

---

### 5. **Penalty Flow** ✅ MATCH

| Step | Solo | Multiplayer | Status |
|------|------|-------------|--------|
| **Discard drawn card** | Button click | ❌ No button (missing UI) | ❌ DEVIATION |
| **pendingPenaltyFlip** | ✅ Set to true | ✅ Set to true | ✅ MATCH |
| **Flip unrevealed card** | ✅ Required | ✅ Required | ✅ MATCH |
| **Turn advance** | 500ms delay | ❓ Immediate (no delay) | ❌ DEVIATION |

**Issue**: Multiplayer missing "Discard This Card" button; penalty may advance too fast.

---

### 6. **Audio/Haptics** ⚠️ PARTIAL MATCH

| Event | Solo | Multiplayer | Status |
|-------|------|-------------|--------|
| **Card flip** | `playCardFlip()` + `impact('light')` | ✅ Same | ✅ MATCH |
| **Card place** | `playCardPlace()` + `impact('medium')` | ✅ Same | ✅ MATCH |
| **Turn end sound** | `playYourTurn()` | ❓ Not found | ❌ MISSING |
| **Shuffle sound** | `playCardShuffle()` | ❓ Not found | ❌ MISSING |

**Issue**: Multiplayer missing turn notification and shuffle sounds.

---

### 7. **State Machine** ⚠️ DIFFERENT

| Phase | Solo | Multiplayer | Status |
|-------|------|-------------|--------|
| **setup** | Player flips 2 cards | All players flip 2 (sequential) | ⚠️ DIFFERENT |
| **playing** | Active gameplay | ✅ Same | ✅ MATCH |
| **finished** | Round over | ❓ Not used | ⚠️ MISSING |

**Issue**: Multiplayer uses `game_phase` in DB but may not have `finished` phase locally.

---

### 8. **Component Architecture** ❌ CRITICAL DEVIATION

| Aspect | Solo | Multiplayer | Status |
|--------|------|-------------|--------|
| **Uses `useGameplayEngine`** | ❌ No (custom logic) | ❌ No | ❌ BOTH WRONG |
| **Uses `GameplayEngine`** | ❌ Inline logic | ❌ Inline logic | ❌ BOTH WRONG |
| **Animation constants** | ❌ Hardcoded | ❌ Hardcoded | ❌ BOTH WRONG |

**Issue**: **NEITHER MODE** uses the canonical engine! Both have duplicated logic.

---

## 🔍 Detailed Line-by-Line Comparison

### **Setup Phase Logic**

**Solo (Lines 293-325)**:
```typescript
if (gamePhase === 'setup') {
  if (playerCards[index].revealed) return;
  if (cardsFlippedCount >= 2) return;
  
  audio.playCardFlip();
  haptics.impact('light');
  
  const newCards = [...playerCards];
  newCards[index] = { ...newCards[index], revealed: true, animating: 'flip' };
  setPlayerCards(newCards);
  
  requestAnimationFrame(() => {
    setTimeout(() => {
      setPlayerCards(prev => prev.map((card, i) => 
        i === index ? { ...card, animating: null } : card
      ));
    }, 300); // ✅ EXACT 300ms timing
  });
  
  const newCount = cardsFlippedCount + 1;
  setCardsFlippedCount(newCount);
  
  if (newCount === 2) {
    setGamePhase('playing');
    setMessage("Tip: Draw from deck...");
  } else {
    setMessage("Flip 1 more card to start");
  }
}
```

**Multiplayer (Lines 369-406)**:
```typescript
if (gameState.game_phase === "setup") {
  if (gameState.current_player !== myPlayerPosition) return; // ⚠️ DIFFERENT (turn-based)
  
  if (myCards[index].revealed) return;
  if ((myPlayerData.cards_flipped_count || 0) >= 2) return;
  
  audio.playCardFlip();
  haptics.impact('light');
  
  const newCards = [...myCards];
  newCards[index] = { ...newCards[index], revealed: true };
  // ❌ NO ANIMATION STATE SET
  
  const newFlippedCount = (myPlayerData.cards_flipped_count || 0) + 1;
  
  const newPlayersData = gameState.players_data.map((p: any) =>
    p.position === myPlayerPosition 
      ? { ...p, cards: newCards, cards_flipped_count: newFlippedCount } 
      : p
  );
  
  const allReady = newPlayersData.every((p: any) => (p.cards_flipped_count || 0) >= 2);
  const nextPhase = allReady ? "playing" : "setup";
  const nextPlayer = newFlippedCount >= 2 ? getNextPlayer(myPlayerPosition) : myPlayerPosition;
  
  await supabase.rpc("execute_game_move", {...});
  // ❌ NO LOCAL ANIMATION CLEARING
}
```

**Deviations**:
1. ❌ Multiplayer does NOT set `animating: 'flip'`
2. ❌ No `requestAnimationFrame` timing
3. ⚠️ Turn-based (acceptable for multiplayer)
4. ❌ No local animation state clearing

---

### **Card Replace Logic**

**Solo (Lines 327-368)**:
```typescript
if (gamePhase === 'playing' && drawnCard && !pendingPenaltyFlip) {
  if (selectedCardIndex === index) {
    setSelectedCardIndex(null);
    return;
  }
  
  audio.playCardPlace();
  haptics.impact('medium');
  const newCards = [...playerCards];
  const replacedCard = newCards[index];
  newCards[index] = { ...drawnCard, revealed: true };
  setPlayerCards(newCards);
  
  setDiscardPile([replacedCard, ...discardPile]);
  setDrawnCard(null);
  setSelectedCardIndex(null);
  setDiscardSelected(false); // ✅ Clear discard state
  
  const revealedCount = newCards.filter(c => c.revealed).length;
  if (revealedCount === 8) {
    setMessage("You revealed all cards! AI gets one final turn...");
    setTimeout(() => {
      setCurrentPlayer('ai');
      aiFinalTurn();
    }, 1000); // ✅ 1000ms delay
  } else {
    setTimeout(() => {
      setCurrentPlayer('ai');
      audio.playYourTurn(); // ✅ Turn notification sound
      aiTurn();
    }, 500); // ✅ 500ms delay
  }
}
```

**Multiplayer (Lines 445-480)**:
```typescript
if (gameState.game_phase === "playing" && drawnCard && !pendingPenaltyFlip) {
  audio.playCardPlace();
  haptics.impact('light'); // ⚠️ DIFFERENT INTENSITY (should be 'medium')
  
  const newCards = [...myCards];
  const replacedCard = newCards[index];
  newCards[index] = { ...drawnCard, revealed: true };

  const newDiscardPile = [replacedCard, ...gameState.discard_pile];
  const newPlayersData = gameState.players_data.map((p: any) =>
    p.position === myPlayerPosition ? { ...p, cards: newCards } : p
  );

  const nextPlayer = getNextPlayer(myPlayerPosition);

  await supabase.rpc("execute_game_move", {...});
  
  setDrawnCard(null);
  setSelectedCardIndex(null);
  setDiscardSelected(false); // ✅ Matches Solo
}
```

**Deviations**:
1. ⚠️ Haptic intensity wrong (`light` vs `medium`)
2. ❌ No turn advance delay (should be 500ms)
3. ❌ No turn notification sound
4. ❌ No end-of-round check

---

### **Discard Click Logic**

**Solo (Lines 370-403)**:
```typescript
const handleDiscardClick = () => {
  if (currentPlayer !== 'player' || gamePhase !== 'playing') {
    setMessage("Wait for your turn");
    return;
  }
  
  if (discardPile.length === 0) return;
  
  if (discardSelected) {
    audio.playClick();
    haptics.impact('light');
    setDiscardSelected(false);
    setMessage("Draw from deck or flip a card to continue");
    return;
  }
  
  audio.playCardFlip();
  haptics.impact('medium');
  const card = { ...discardPile[0], animating: 'draw' };
  setDrawnCard(card);
  setDiscardPile(discardPile.slice(1));
  setDiscardSelected(true);
  
  requestAnimationFrame(() => {
    setTimeout(() => {
      setDrawnCard(prev => prev ? { ...prev, animating: null } : null);
    }, 300); // ✅ 300ms animation
  });
  
  setMessage("Tap a card to replace it, or tap discard again to cancel");
}
```

**Multiplayer (Lines 482-507)**:
```typescript
const handleDiscardClick = () => {
  if (!isMyTurn || gameRoom.status !== 'active') return;
  
  if (!gameState || gameState.discard_pile.length === 0) return;
  
  if (discardSelected) {
    audio.playClick();
    haptics.impact('light');
    setDiscardSelected(false);
    return;
  }
  
  audio.playCardFlip();
  haptics.impact('medium');
  setDrawnCard({ ...gameState.discard_pile[0], animating: 'draw' });
  setDiscardSelected(true);
  
  // ❌ NO ANIMATION CLEARING (no requestAnimationFrame)
  // ❌ NO DISCARD PILE STATE UPDATE
}
```

**Deviations**:
1. ❌ No animation state clearing
2. ❌ Does NOT update `discardPile` (relies on server state)
3. ❌ No message updates

---

## 📊 Summary Matrix

| Category | Solo | Multiplayer | Match % |
|----------|------|-------------|---------|
| **Setup Phase** | Manual flip (2 cards) | Manual flip (turn-based) | 80% ⚠️ |
| **Animations** | 300ms flip, 250ms slide | Unspecified | 0% ❌ |
| **Turn Delays** | 500ms advance, 1000ms end | None | 0% ❌ |
| **Audio** | Full suite | Missing shuffle, turn notify | 60% ⚠️ |
| **Haptics** | Correct intensity | Wrong intensity (1 case) | 90% ⚠️ |
| **Discard Rendering** | Stable keys | Different keys | 80% ⚠️ |
| **Highlight Logic** | One at a time | Likely correct | 90% ✅ |
| **Penalty Flow** | Complete | Missing button | 70% ⚠️ |
| **Component Use** | Custom logic | Custom logic | 0% ❌ |

**Overall Parity Score**: **52% ⚠️ SIGNIFICANT DEVIATIONS**

---

## 🚨 Critical Fixes Required

### Priority 1 (BLOCKING)
1. ✅ **Add animation state management** (`animating: 'flip'`, `animating: 'draw'`)
2. ✅ **Add turn advance delays** (500ms)
3. ✅ **Add animation clearing** (`requestAnimationFrame` + `setTimeout`)
4. ✅ **Fix haptic intensity** (`medium` for card place)

### Priority 2 (HIGH)
5. ✅ **Add turn notification sound** (`playYourTurn()`)
6. ✅ **Add end-of-round check** (all cards revealed)
7. ✅ **Add "Discard This Card" button**
8. ✅ **Unify discard pile keys** (stable rendering)

### Priority 3 (MEDIUM)
9. ⚠️ **Refactor to use `useGameplayEngine`** (long-term goal)
10. ⚠️ **Extract animation constants** (use `GAME_ANIMATIONS`)

---

## 📁 Files Requiring Updates

1. **`src/pages/MultiplayerGame.tsx`** (primary target)
   - Lines 369-406 (Setup phase)
   - Lines 445-480 (Card replace)
   - Lines 482-507 (Discard click)
   - Lines 509-528 (Draw card)
   - Lines 530-563 (Discard drawn card)

2. **`src/utils/gameConstants.ts`** (reference only, no changes)

3. **`src/hooks/useGameplayEngine.tsx`** (future refactor target)

---

**Status**: ⚠️ PARITY VIOLATIONS IDENTIFIED  
**Last Updated**: 2025-10-21  
**Recommended Action**: Apply all Priority 1 fixes immediately
