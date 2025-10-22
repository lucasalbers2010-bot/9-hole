# 🧪 Multiplayer Test Protocol - Final Validation

## Pre-Test Checklist

### Test Accounts
- ✅ **Account 1:** `lucasalbers2010` (verified in DB)
- ✅ **Account 2:** `lalbers` (verified in DB)

### Required Routes
- ✅ `/home` - Home page
- ✅ `/multiplayer-lobby` - Create/join lobby
- ✅ `/join` - Direct join by code
- ✅ `/multiplayer/game/:gameId` - Game room
- ✅ `/auth` - Authentication

### Database Tables
- ✅ `game_rooms` - Lobby data
- ✅ `game_players` - Player associations
- ✅ `game_states` - Active game state
- ✅ `users` - User profiles

---

## Test Suite 1: Basic Join Flow

### Test 1.1: Host Creates Game
**Actor:** `lucasalbers2010`

**Steps:**
1. Login to account
2. Navigate to `/home`
3. Click "Multiplayer" button
4. Select "2 Players"
5. Select "9 Rounds"
6. Click "Create Game Room"

**Expected:**
- ✅ Toast: "Game Created!"
- ✅ Navigate to `/multiplayer/game/{roomId}`
- ✅ Render `GameLobbyWaiting` component
- ✅ Display 5-digit code (e.g., "12345")
- ✅ Show "1/2 Players"
- ✅ No "Start Game Now" button (not full)

**Validation:**
```sql
SELECT * FROM game_rooms 
WHERE host_user_id = (SELECT id FROM users WHERE email = 'lucasalbers2010@...');
-- Should show 1 row, status='waiting'

SELECT * FROM game_players WHERE game_room_id = [room_id];
-- Should show 1 row, player_position=1
```

---

### Test 1.2: Second Player Joins
**Actor:** `lalbers`

**Steps:**
1. Login to account
2. Navigate to `/join`
3. Enter 5-digit code from Test 1.1
4. Click "Join Game"

**Expected:**
- ✅ Toast: "Joined!"
- ✅ Navigate to `/multiplayer/game/{roomId}`
- ✅ Render `GameLobbyWaiting` component
- ✅ Show "2/2 Players"
- ✅ Both players visible in lobby

**On Host Screen:**
- ✅ Live update from "1/2" → "2/2"
- ✅ "Start Game Now" button appears
- ✅ Sound effect plays (success)

**Validation:**
```sql
SELECT * FROM game_players WHERE game_room_id = [room_id] ORDER BY player_position;
-- Should show 2 rows:
-- Row 1: user_id = lucasalbers2010, position = 1
-- Row 2: user_id = lalbers, position = 2
```

**Performance:**
- ⏱️ Join time < 2.5s (target: ~1.8s)

---

### Test 1.3: Host Starts Game
**Actor:** `lucasalbers2010`

**Steps:**
1. Click "Start Game Now" button in lobby

**Expected:**
- ✅ Button click sound
- ✅ `game_rooms.status` updates to 'active'
- ✅ Realtime update fires to both clients
- ✅ Host initializes game state (once)
- ✅ Both clients transition to gameplay

**On Both Screens:**
- ✅ Lobby fades out
- ✅ Game table renders
- ✅ 8 cards per player
- ✅ 2 cards revealed per player (random)
- ✅ Discard pile shows 1 card
- ✅ Turn timer appears (45s)
- ✅ "Player 1's Turn" indicator

**Validation:**
```sql
SELECT * FROM game_rooms WHERE id = [room_id];
-- status = 'active'

SELECT * FROM game_states WHERE game_room_id = [room_id];
-- Should show 1 row (not duplicates!)
-- current_player = 1
-- game_phase = 'playing'
-- jsonb_array_length(players_data) = 2
-- jsonb_array_length(deck) = 52 - 16 - 1 = 35
-- jsonb_array_length(discard_pile) = 1
```

**Performance:**
- ⏱️ Lobby → Gameplay < 1s (target: ~0.5s)

---

## Test Suite 2: Error Handling

### Test 2.1: Invalid Join Code
**Actor:** `lalbers`

**Steps:**
1. Navigate to `/join`
2. Enter "99999" (non-existent code)
3. Click "Join Game"

**Expected:**
- ✅ Toast: "This game code isn't active anymore" (or similar)
- ✅ No navigation
- ✅ Input field clears or stays for retry

---

### Test 2.2: Full Lobby
**Actor:** Third test account

**Precondition:** Game already has 2/2 players

**Steps:**
1. Navigate to `/join`
2. Enter code from Test 1.1
3. Click "Join Game"

**Expected:**
- ✅ Toast: "This game is full"
- ✅ No navigation
- ✅ Error sound plays

---

### Test 2.3: Network Failure Simulation
**Actor:** `lucasalbers2010`

**Steps:**
1. Open DevTools → Network tab
2. Set throttling to "Offline"
3. Navigate to `/multiplayer/game/{invalid-id}`
4. Wait 12 seconds

**Expected:**
- ✅ Loading spinner shows for 8s
- ✅ "Reconnecting..." appears at 8s
- ✅ Error modal appears at 12s
- ✅ "Connection Issue" message
- ✅ "Retry" and "Go Home" buttons

**After clicking Retry:**
- ✅ Modal closes
- ✅ Loading spinner reappears
- ✅ `retryCount` increments
- ✅ New subscription attempt

**After clicking Go Home:**
- ✅ Navigate to `/home`
- ✅ No errors in console

---

## Test Suite 3: Gameplay Flow

### Test 3.1: Draw from Deck
**Actor:** `lucasalbers2010` (Player 1's turn)

**Steps:**
1. Click deck (face-down card pile)

**Expected:**
- ✅ Card flips to reveal value
- ✅ "Discard" and "Swap" buttons appear
- ✅ Turn timer pauses or continues

---

### Test 3.2: Swap Card
**Actor:** `lucasalbers2010`

**Steps:**
1. After drawing, click one of your unrevealed cards
2. Click "Swap"

**Expected:**
- ✅ Drawn card goes to your grid position
- ✅ Original card goes to discard pile
- ✅ Turn passes to Player 2
- ✅ Turn timer resets to 45s
- ✅ Realtime update on `lalbers` screen

**On `lalbers` Screen:**
- ✅ "Your Turn" indicator appears
- ✅ Timer starts counting down

---

### Test 3.3: Turn Timer Expiration
**Actor:** `lalbers` (does nothing for 45s)

**Expected:**
- ✅ Timer counts down to 0
- ✅ Auto-skip or autoplay triggers
- ✅ Turn passes to next player
- ✅ No app crash

---

## Test Suite 4: Multi-Player (3-6 Players)

### Test 4.1: Six Player Game
**Actors:** 6 test accounts

**Steps:**
1. Host creates game with `max_players = 6`
2. 5 other players join via code
3. Host starts game when 6/6

**Expected:**
- ✅ All 6 players see lobby
- ✅ Game initializes correctly
- ✅ Turn order cycles through all 6 players
- ✅ Each player has 8 cards (48 total dealt)
- ✅ Deck has 52 - 48 - 1 = 3 cards

**Validation:**
```sql
SELECT jsonb_array_length(players_data) FROM game_states WHERE game_room_id = [room_id];
-- Should return 6

SELECT COUNT(*) FROM game_players WHERE game_room_id = [room_id];
-- Should return 6
```

---

## Test Suite 5: Edge Cases

### Test 5.1: Rapid Join (Race Condition)
**Actors:** `lucasalbers2010`, `lalbers` (simultaneously)

**Steps:**
1. Both enter same code
2. Both click "Join Game" at exact same time

**Expected:**
- ✅ Only one `game_players` row per user
- ✅ Positions assigned correctly (1, 2)
- ✅ No duplicate entries
- ✅ RPC handles locking correctly

---

### Test 5.2: Host Leaves Before Start
**Actor:** `lucasalbers2010` (host)

**Steps:**
1. Create game
2. Player 2 joins
3. Host clicks "Back" or closes tab

**Expected:**
- ✅ Player 2 sees notification (optional)
- ✅ Game room still exists
- ✅ Host can rejoin
- ✅ Or: Game auto-deletes after timeout

---

### Test 5.3: Double-Click Start Button
**Actor:** `lucasalbers2010`

**Steps:**
1. Lobby has 2/2 players
2. Rapidly click "Start Game Now" twice

**Expected:**
- ✅ Only ONE `game_states` row created
- ✅ `initializingRef` prevents duplicate
- ✅ Both clients transition smoothly

**Validation:**
```sql
SELECT COUNT(*) FROM game_states WHERE game_room_id = [room_id];
-- Should return 1 (not 2!)
```

---

## Test Suite 6: Realtime Sync

### Test 6.1: Card Flip Sync
**Actor:** `lucasalbers2010` flips a card

**Expected:**
- ✅ Card reveals on host screen
- ✅ Realtime update fires
- ✅ Card reveals on `lalbers` screen within 500ms
- ✅ No visual glitches

---

### Test 6.2: Reconnection After Offline
**Actor:** `lalbers`

**Steps:**
1. Game in progress
2. Disable network (Airplane mode)
3. Wait 5 seconds
4. Re-enable network

**Expected:**
- ✅ Toast: "No Internet Connection"
- ✅ Toast: "Back Online - Reconnecting..."
- ✅ Realtime subscription re-establishes
- ✅ Game state syncs
- ✅ No data loss

---

## Test Suite 7: Route Navigation

### Test 7.1: All Navigation Paths
**Verify no 404 errors:**

- ✅ `/home` → Click "Multiplayer" → `/multiplayer-lobby`
- ✅ `/multiplayer-lobby` → Create game → `/multiplayer/game/{id}`
- ✅ `/multiplayer-lobby` → Enter code → `/multiplayer/game/{id}`
- ✅ `/join?code=12345` → Auto-fill code → `/multiplayer/game/{id}`
- ✅ Inside game → Click "Back" → `/multiplayer-lobby`
- ✅ Error modal → "Go Home" → `/home`

**No invalid routes:**
- ❌ `/multiplayer/{id}` (old route - should not exist)
- ✅ `/multiplayer/game/{id}` (correct route)

---

## Performance Benchmarks

### Timing Targets
| Action | Target | Measure |
|--------|--------|---------|
| Join code → Lobby | < 2.5s | From tap "Join" to lobby render |
| Lobby → Gameplay | < 1s | From "Start" to game table render |
| Realtime update | < 500ms | From action to other client update |
| Loading timeout | 12s | Max wait before error modal |
| Re-subscribe attempt | 8s | First retry attempt |

### Memory Benchmarks
- ✅ No memory leaks after 10min session
- ✅ Heap size stable during gameplay
- ✅ All intervals/timeouts cleaned up on unmount

---

## Security Validation

### RLS Checks
```sql
-- Player 1 should NOT see Player 2's private data
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims TO '{"sub": "player1-uuid"}';

SELECT * FROM game_states WHERE game_room_id = [room_id];
-- Should return data only if player1 is in the game

-- Attempt to modify opponent cards (should fail)
UPDATE game_states SET players_data = [...] WHERE game_room_id = [room_id];
-- ERROR: No direct game_state updates
```

---

## Acceptance Criteria

### Critical (Must Pass)
- ✅ Two accounts can create/join/play a game end-to-end
- ✅ No 404 errors on any navigation path
- ✅ No infinite loading spinners
- ✅ Lobby status screen always shows before gameplay
- ✅ Game state initializes exactly once (no duplicates)
- ✅ All error states have recovery paths

### High Priority (Should Pass)
- ✅ Realtime updates < 500ms latency
- ✅ Join flow completes < 2.5s
- ✅ Lobby → Gameplay < 1s
- ✅ Loading failures show user-friendly modal
- ✅ 3-6 player games work correctly

### Nice-to-Have (Can Defer)
- ⚪ Offline detection with auto-reconnect
- ⚪ Player disconnection handling mid-game
- ⚪ Optimistic UI updates
- ⚪ Analytics instrumentation

---

## Test Execution Log

### Run 1: [Date/Time]
**Tester:** [Name]
**Environment:** [Dev/Staging/Production]

| Test ID | Status | Notes |
|---------|--------|-------|
| 1.1 | ⚪ | Not run yet |
| 1.2 | ⚪ | Not run yet |
| 1.3 | ⚪ | Not run yet |
| ... | ... | ... |

---

## Known Issues (if any)

### Issue Template
**ID:** MULT-001  
**Severity:** High/Medium/Low  
**Description:** [Brief description]  
**Steps to Reproduce:**  
1. Step 1  
2. Step 2  

**Expected:** [What should happen]  
**Actual:** [What actually happens]  
**Workaround:** [If any]  
**Status:** Open/In Progress/Fixed  

---

## Sign-Off

### Development Team
- [ ] All critical tests passed
- [ ] All high-priority tests passed
- [ ] No P0/P1 bugs remaining
- [ ] Performance benchmarks met
- [ ] Security validation complete

**Developer:** ___________________  
**Date:** ___________________

### QA Team
- [ ] Test plan executed
- [ ] All test cases documented
- [ ] Regression testing complete
- [ ] User acceptance criteria met

**QA Lead:** ___________________  
**Date:** ___________________

---

**Status: READY FOR TESTING**

Please execute this protocol with the two test accounts (`lucasalbers2010` and `lalbers`) to validate all multiplayer functionality is working as expected.
