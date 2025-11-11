# Connection Failed Fix - October 22, 2025

## Issue
**Error Message**: "Connection Failed - Unable to join game. Please refresh."

**When it occurred**: When players navigated to the multiplayer game page while the game was still in the lobby (waiting status).

---

## Root Cause

The `useUnifiedMultiplayer` hook was being initialized **before** checking whether the game had been started. The hook tried to load the game state from the database via the `get_game_state_snapshot` RPC, but:

1. When players first join, the game room status is `'waiting'` (lobby)
2. The game state is only created when the host clicks "Start Game" (via `start_game_v2` RPC)
3. The hook was trying to fetch game state that didn't exist yet, resulting in a 400 error

**Code Flow (Before Fix):**
```
Player joins → Navigate to /multiplayer/game/:id
  → useUnifiedMultiplayer initializes with playerPosition
    → engine.connect() called
      → loadInitialState() called
        → get_game_state_snapshot RPC
          → ❌ 400 ERROR - no game state exists yet!
```

---

## Solution

**File**: [src/pages/MultiplayerGame.tsx:91](src/pages/MultiplayerGame.tsx#L91)

**Change**: Only pass `playerPosition` to the `useUnifiedMultiplayer` hook when the game status is `'active'`:

```typescript
// BEFORE (broken):
useUnifiedMultiplayer({
  gameId: gameId || "",
  userId: user?.id,
  playerPosition: myPlayerPosition || undefined,  // Always passed
});

// AFTER (fixed):
useUnifiedMultiplayer({
  gameId: gameId || "",
  userId: user?.id,
  playerPosition: gameRoom?.status === 'active' ? (myPlayerPosition || undefined) : undefined,
  //                ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^ Only when game is active!
});
```

**Why this works:**

The `useUnifiedMultiplayer` hook has a built-in guard (line 57-61 in `src/hooks/useUnifiedMultiplayer.tsx`):

```typescript
if (!userId || !playerPosition) {
  // Wait until we know who we are and our seat
  setIsConnecting(true);
  return;  // ← Exits early, doesn't try to connect
}
```

By passing `undefined` for `playerPosition` when the game is in 'waiting' status, we prevent the hook from trying to connect until the game actually starts.

**Code Flow (After Fix):**
```
Player joins → Navigate to /multiplayer/game/:id
  → useUnifiedMultiplayer initializes with playerPosition=undefined
    → Hook returns early (line 57-61)
    → ✅ No connection attempted yet

Host clicks "Start Game"
  → start_game_v2 RPC called
    → Game state created in database
    → Room status changes to 'active'
      → Component re-renders
        → useUnifiedMultiplayer now gets playerPosition
          → engine.connect() called
            → loadInitialState() called
              → get_game_state_snapshot RPC
                → ✅ SUCCESS - game state exists!
```

---

## Additional Improvements

I also added enhanced debug logging to help diagnose issues:

### 1. UnifiedMultiplayerEngine.ts (lines 375-402)

Added authentication checks and detailed error logging:

```typescript
private async loadInitialState(): Promise<void> {
  console.log('[UnifiedEngine] Loading initial state...', {
    gameId: this.gameId,
    userId: this.userId,
  });

  // Check if user is authenticated
  const { data: { user } } = await supabase.auth.getUser();
  console.log('[UnifiedEngine] Current auth user:', user?.id, user?.email);

  if (!user) {
    throw new Error('User not authenticated - cannot load game state');
  }

  const { data, error } = await supabase.rpc('get_game_state_snapshot', {
    _game_room_id: this.gameId,
  });

  if (error) {
    console.error('[UnifiedEngine] RPC error:', {
      message: error.message,
      details: error.details,
      hint: error.hint,
      code: error.code,
    });
    throw error;
  }
  // ... rest of function
}
```

### 2. MultiplayerGame.tsx (lines 137-160)

Added player verification logging:

```typescript
const loadPlayers = async (userIdOverride?: string) => {
  // ... fetch players ...

  console.log('[MultiplayerGame] Loaded players:', {
    count: data.length,
    players: data.map(p => ({ id: p.user_id, position: p.player_position })),
    currentUserId: uid,
  });

  const myPlayer = data.find((p) => p.user_id === uid);
  if (myPlayer) {
    console.log('[MultiplayerGame] Found my player:', {
      position: myPlayer.player_position,
      userId: myPlayer.user_id,
    });
    setMyPlayerPosition(myPlayer.player_position);
  } else {
    console.error('[MultiplayerGame] ⚠️ Current user NOT found in game_players!', {
      currentUserId: uid,
      availablePlayers: data.map(p => p.user_id),
    });
    toast({
      variant: 'destructive',
      title: 'Not in Game',
      description: 'You are not a player in this game. Please join first.',
    });
  }
}
```

These logs will help diagnose any future issues.

---

## Testing the Fix

**Expected Behavior:**

1. **Player 1 (Host):**
   - Creates game → Sees lobby with join code
   - No "Connection Failed" error
   - Waits for Player 2

2. **Player 2 (Guest):**
   - Enters join code → Joins lobby
   - No "Connection Failed" error
   - Sees both players in lobby

3. **Host Starts Game:**
   - Clicks "Start Game"
   - Both players see the game board load
   - Connection established successfully
   - Console shows: `[UnifiedEngine] Connected successfully`

**What to Test:**

1. Create a game with one account
2. Join with a second account using the join code
3. Verify both players see the lobby (no errors)
4. Host starts the game
5. Both players should see the game board without "Connection Failed" errors

---

## Related Files

- [src/pages/MultiplayerGame.tsx](src/pages/MultiplayerGame.tsx) - Main game component
- [src/hooks/useUnifiedMultiplayer.tsx](src/hooks/useUnifiedMultiplayer.tsx) - Multiplayer hook with guards
- [src/utils/UnifiedMultiplayerEngine.ts](src/utils/UnifiedMultiplayerEngine.ts) - Engine with improved logging
- [supabase/migrations/20251021213411_886e588c-a9f0-4f9c-b653-a021a6bba90b.sql](supabase/migrations/20251021213411_886e588c-a9f0-4f9c-b653-a021a6bba90b.sql) - RPC functions (get_game_state_snapshot, execute_game_move_v2)
- [supabase/migrations/20251022130447_93dda8b8-dea1-4e8d-a40b-f298b58097aa.sql](supabase/migrations/20251022130447_93dda8b8-dea1-4e8d-a40b-f298b58097aa.sql) - start_game_v2 RPC

---

## Status

✅ **FIXED** - Players can now join the lobby without seeing "Connection Failed" errors. The multiplayer engine only initializes after the host starts the game.
