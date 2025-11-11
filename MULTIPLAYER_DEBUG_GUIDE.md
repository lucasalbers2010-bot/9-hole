# Multiplayer 400 Error - Debug Guide

**Issue**: Getting 400 error from `get_game_state_snapshot` RPC when trying to load multiplayer game.

**Date**: October 22, 2025

---

## What I've Added

I've enhanced the logging in the codebase to help diagnose the exact issue. The changes are in:

1. **[UnifiedMultiplayerEngine.ts:375-402](src/utils/UnifiedMultiplayerEngine.ts#L375-L402)** - Added authentication checks and detailed error logging
2. **[MultiplayerGame.tsx:118-165](src/pages/MultiplayerGame.tsx#L118-L165)** - Added player loading verification and warnings

---

## How to Diagnose the Issue

### Step 1: Open Browser Console

1. **Refresh your localhost** (http://localhost:8080/)
2. Open **Browser DevTools** (F12 or Cmd+Option+I)
3. Go to **Console** tab
4. Clear the console

### Step 2: Start the Multiplayer Test

Follow the [MULTIPLAYER_TESTING_GUIDE.md](MULTIPLAYER_TESTING_GUIDE.md) to set up two accounts:

1. **Window 1** (Regular browser): Log in as `lucasalbers2010`
2. **Window 2** (Incognito): Log in as `lalbers`

### Step 3: Create and Join Game

**In Window 1 (lucasalbers2010 - Host):**
1. Go to http://localhost:8080/multiplayer-lobby
2. Click "Create New Game"
3. Set options and click "Create Game"
4. **DO NOT START YET** - Wait for Player 2 to join first
5. Copy the 5-digit join code

**In Window 2 (lalbers - Guest):**
1. Go to http://localhost:8080/join
2. Enter the 5-digit code
3. Click "Join Game"
4. You should be taken to the game lobby

### Step 4: Verify Both Players Are in the Lobby

**In both windows**, check the console for:

```
[MultiplayerGame] Loaded players: {
  count: 2,
  players: [
    { id: "user-id-1", position: 1 },
    { id: "user-id-2", position: 2 }
  ],
  currentUserId: "user-id-..."
}
```

**IMPORTANT CHECK:**
- The `count` should be **2**
- Both user IDs should be listed
- Each window should show `Found my player` with their own user ID

### Step 5: Start the Game

**In Window 1 (Host only):**
1. Once you see both players in the lobby, click "Start Game"
2. Watch the console in **both windows**

### Step 6: Check for Error Logs

If the 400 error occurs, you should now see detailed logs:

**Expected logs (successful connection):**
```
[UnifiedEngine] Loading initial state... { gameId: "...", userId: "..." }
[UnifiedEngine] Current auth user: user-id-xxx user@example.com
[UnifiedEngine] Initial state loaded { server_seq: 1, state_version: 1 }
```

**Error logs (if 400 occurs):**
```
[UnifiedEngine] Loading initial state... { gameId: "...", userId: "..." }
[UnifiedEngine] Current auth user: null undefined  ← AUTH PROBLEM
[UnifiedEngine] RPC error: {
  message: "...",
  details: "...",
  hint: "...",
  code: "..."
}
```

OR

```
[MultiplayerGame] ⚠️ Current user NOT found in game_players!  ← PLAYER NOT JOINED
{
  currentUserId: "user-id-xxx",
  availablePlayers: ["user-id-yyy"]
}
```

---

## Common Scenarios and Solutions

### Scenario 1: User Not Authenticated

**Symptom:**
```
[UnifiedEngine] Current auth user: null undefined
```

**Cause:** Authentication session lost or not properly loaded

**Solution:**
1. Log out completely from both windows
2. Clear browser cache and localStorage
3. Log in again
4. Retry the test

### Scenario 2: Player Not in game_players Table

**Symptom:**
```
[MultiplayerGame] ⚠️ Current user NOT found in game_players!
```

**Cause:** The join flow didn't properly add the player to the database

**Solution:**
1. Check the join response in Network tab
2. Look for the `join_game_by_code` RPC call
3. Check if it returned success
4. Manually verify in Supabase dashboard:
   - Go to your Supabase project
   - Open Table Editor
   - Look at `game_players` table
   - Verify both users are listed for the game_room_id

### Scenario 3: Game Started Before Player 2 Joined

**Symptom:**
- Player 1 sees the game
- Player 2 gets 400 error
- Console shows `count: 1` in Player 1's window

**Cause:** Host started the game before the second player joined

**Solution:**
1. **DON'T START THE GAME until both players have joined the lobby**
2. This is the most common issue!
3. The `start_game_v2` RPC creates the game state based on who's in `game_players` at that moment
4. If you start with 1 player, the game is created for 1 player only

**Proper Flow:**
1. Host creates game → gets join code
2. Guest enters join code → joins lobby
3. **VERIFY:** Both players see each other in the lobby
4. **THEN:** Host clicks "Start Game"

### Scenario 4: RLS Policy Blocking Access

**Symptom:**
```
[UnifiedEngine] RPC error: { code: "42501", message: "permission denied" }
```

**Cause:** Row Level Security (RLS) policy preventing access

**Solution:**
- This shouldn't happen with the current setup, but if it does:
1. Check Supabase dashboard → Authentication → Policies
2. Verify `game_states` table has proper RLS policies
3. Check that `get_game_state_snapshot` function has `SECURITY DEFINER`

---

## What to Report Back

Once you've run through the test, please provide:

1. **Console logs** from both windows (copy/paste the key lines)
2. **Screenshots** of the error (if any)
3. **Which scenario** above matches your issue (1, 2, 3, or 4)
4. **Confirmation**: Did you wait for both players to join before starting?

**Example good report:**
```
Window 1 (lucasalbers2010):
  [MultiplayerGame] Loaded players: { count: 2, players: [...] }
  [MultiplayerGame] Found my player: { position: 1, userId: "xxx" }

Window 2 (lalbers):
  [MultiplayerGame] Loaded players: { count: 2, players: [...] }
  [UnifiedEngine] Current auth user: null undefined  ← THIS IS THE PROBLEM!

I waited for both players to join before starting.
This looks like Scenario 1 - authentication issue in Window 2.
```

---

## Quick Fix If Issue Persists

If you continue to get the 400 error after trying the above:

1. **Check Supabase Dashboard**:
   - Go to your Supabase project
   - Open Table Editor → `game_players` table
   - Verify your user ID appears for the game room

2. **Check Authentication**:
   - In console, run:
   ```javascript
   const { data: { user } } = await supabase.auth.getUser();
   console.log('Current user:', user);
   ```
   - You should see your user object, not null

3. **Force Re-authenticate**:
   - Go to http://localhost:8080/auth
   - Log out
   - Log in again
   - Retry multiplayer

---

## Next Steps After Diagnosis

Once we identify the exact issue from the logs, I can:

1. Fix the authentication flow if needed
2. Fix the join flow if players aren't being added properly
3. Add a check to prevent starting the game until all players have joined
4. Update the RPC function if there's a server-side issue

**The enhanced logging should give us a clear picture of what's failing!** 🔍
