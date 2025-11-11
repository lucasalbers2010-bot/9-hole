# Multiplayer Testing Guide - Two Accounts Simultaneously

**Last Updated**: October 22, 2025
**Purpose**: Test multiplayer functionality with `lalbers` and `lucasalbers2010` accounts

---

## Overview

This guide explains how to test multiplayer mode with two different accounts logged in at the same time. Since your app uses Supabase authentication with `localStorage`, you need **browser isolation** to maintain separate sessions.

### Test Accounts
- **Account 1**: `lucasalbers2010` (typically used as Host/Player 1)
- **Account 2**: `lalbers` (typically used as Guest/Player 2)

---

## Method 1: Regular Browser + Incognito Mode ⭐ EASIEST

**Best for**: Quick tests, one-time verification

### Setup Steps

#### Window 1: Regular Browser (Host)
1. Open your **regular browser** (Chrome, Safari, Firefox, Edge)
2. Navigate to: http://localhost:8080/auth
3. Log in with **`lucasalbers2010`**
   - Enter email: `lucasalbers2010@[yourdomain].com` (or however it's registered)
   - Enter password
   - Click "Sign In"
4. You should be redirected to http://localhost:8080/home

#### Window 2: Incognito/Private Mode (Guest)
1. Open an **Incognito/Private window**:
   - **Chrome**: Press `Cmd+Shift+N` (Mac) or `Ctrl+Shift+N` (Windows)
   - **Safari**: Press `Cmd+Shift+N` (Mac)
   - **Firefox**: Press `Cmd+Shift+P` (Mac) or `Ctrl+Shift+P` (Windows)
   - **Edge**: Press `Ctrl+Shift+N`
2. Navigate to: http://localhost:8080/auth
3. Log in with **`lalbers`**
   - Enter email: `lalbers@[yourdomain].com`
   - Enter password
   - Click "Sign In"
4. You should be redirected to http://localhost:8080/home

### ✅ Verification
You should now have:
- **Regular window**: Logged in as `lucasalbers2010`
- **Incognito window**: Logged in as `lalbers`
- Both on http://localhost:8080/home

### Limitations
- Incognito session ends when you close the window
- Need to re-login each time you close incognito
- Good for quick tests only

---

## Method 2: Two Different Browsers

**Best for**: Quick setup without profiles

### Setup Steps

1. **Browser 1** (e.g., Chrome):
   - Go to http://localhost:8080/auth
   - Log in as **`lucasalbers2010`**

2. **Browser 2** (e.g., Safari or Firefox):
   - Go to http://localhost:8080/auth
   - Log in as **`lalbers`**

### ✅ Verification
- Chrome shows `lucasalbers2010` logged in
- Safari/Firefox shows `lalbers` logged in

### Limitations
- Requires two browsers installed
- Sessions may interfere if browsers share storage (rare)

---

## Method 3: Chrome User Profiles ⭐ BEST FOR REPEATED TESTING

**Best for**: Ongoing development, frequent testing, realistic simulation

### Initial Setup (One-Time)

#### Create Profile for Player 1
1. Open **Chrome**
2. Click your **profile icon** (top-right corner)
3. Click **"+ Add"** or **"Add another person"**
4. Set profile name: **"Player 1 - lucasalbers2010"**
5. Choose an avatar/color (e.g., blue)
6. Click **"Add"**
7. A new Chrome window opens with Profile 1
8. Navigate to http://localhost:8080/auth
9. Log in as **`lucasalbers2010`**
10. ✅ Session persists in this profile!

#### Create Profile for Player 2
1. In the **original Chrome window** (or any profile)
2. Click your **profile icon** (top-right corner)
3. Click **"+ Add"** or **"Add another person"**
4. Set profile name: **"Player 2 - lalbers"**
5. Choose a different avatar/color (e.g., green)
6. Click **"Add"**
7. A new Chrome window opens with Profile 2
8. Navigate to http://localhost:8080/auth
9. Log in as **`lalbers`**
10. ✅ Session persists in this profile!

### Daily Usage (After Initial Setup)

1. Open Chrome
2. Click **profile icon** → Select **"Player 1 - lucasalbers2010"**
   - Opens window with `lucasalbers2010` already logged in
3. Click **profile icon** → Select **"Player 2 - lalbers"**
   - Opens another window with `lalbers` already logged in
4. Arrange windows side-by-side
5. Test multiplayer!

### Benefits
- ✅ Sessions persist across Chrome restarts
- ✅ No need to re-login every time
- ✅ Separate history, bookmarks, extensions per profile
- ✅ Most realistic multi-user simulation
- ✅ Can quickly switch between accounts

---

## Firefox Container Tabs (Alternative)

If you prefer Firefox, use **Multi-Account Containers** extension:

### Setup
1. Install **Firefox Multi-Account Containers** extension
2. Create container: "Player 1 - lucasalbers2010" (blue)
3. Create container: "Player 2 - lalbers" (orange)
4. Open tab → Right-click → Reopen in Container → Player 1
5. Log in as `lucasalbers2010`
6. Open new tab → Right-click → Reopen in Container → Player 2
7. Log in as `lalbers`

---

## Testing Multiplayer: Step-by-Step Script

Once you have both accounts logged in (using any method above), follow this script:

### Phase 1: Create & Join Game

#### Host Window (`lucasalbers2010`)
1. Navigate to http://localhost:8080/multiplayer-lobby
2. Click **"Create New Game"**
3. Set game options:
   - **Total Rounds**: 9 (or any number)
   - **Max Players**: 2
4. Click **"Create Game"**
5. ✅ You'll see a **5-digit join code** (e.g., `AB123`)
6. **Copy the join code**

#### Guest Window (`lalbers`)
1. Navigate to http://localhost:8080/multiplayer-lobby
2. Click **"Join Game"** or **"Existing Games"**
3. **Enter the join code** from Host
4. Click **"Join"**
5. ✅ You should see yourself added to the lobby

### Phase 2: Start Game

#### Host Window (`lucasalbers2010`)
1. In the lobby, click **"Start Game"**
2. ✅ Both players should transition to the game screen

#### Both Windows
- Verify you both see:
  - Your own card grid (8 cards face-down)
  - Deck and discard pile in the center
  - "Waiting for Player 1 to flip 2 cards..." message

### Phase 3: Setup Phase (Initial Card Flips)

#### Host Window (`lucasalbers2010` - Player 1)
1. **Click any 2 face-down cards** to flip them
2. ✅ Cards should animate and reveal their values
3. ✅ Counter shows "1/2 flipped" then "2/2 flipped"
4. ✅ Message changes to "Waiting for Player 2..."

#### Guest Window (`lalbers` - Player 2)
1. Wait for Host to finish (you'll see "Waiting for Player 2...")
2. **Click any 2 face-down cards** to flip them
3. ✅ Cards should animate and reveal
4. ✅ After 2nd flip, game transitions to "Playing" phase

### Phase 4: Play Game (Turn-Based)

#### Turn 1 - Player 1 (`lucasalbers2010`)
1. ✅ You see "Your Turn!" badge
2. ✅ Guest window shows "Opponent's Turn"
3. **Draw a card**:
   - **Option A**: Click **Deck** to draw from deck
   - **Option B**: Click **Discard Pile** to take top discard
4. ✅ Drawn card appears with highlight/glow
5. **Replace a card**:
   - Click one of your 8 grid cards
   - ✅ Drawn card replaces the clicked card
   - ✅ Replaced card moves to discard pile
6. ✅ Turn automatically advances to Player 2

#### Turn 2 - Player 2 (`lalbers`)
1. ✅ You see "Your Turn!" badge
2. ✅ Host window shows "Opponent's Turn"
3. Repeat the draw/replace process
4. ✅ Turn advances back to Player 1

#### Alternate Turns
- Continue for **4-6 turns total** to test sync
- Try different actions:
  - Draw from deck
  - Draw from discard
  - Replace different card positions
  - Watch animations sync between windows

### Phase 5: Discard Penalty Test

#### Player 1's Turn
1. Draw a card from the **deck**
2. Instead of replacing, click **Discard Pile** to discard it
3. ✅ Card should move to discard pile
4. ✅ Message: "Penalty: Flip one of your cards"
5. Click a **face-down card** to flip it (penalty)
6. ✅ Turn advances to Player 2

### Phase 6: Real-Time Sync Verification

Watch **both windows** during gameplay:
- ✅ When Player 1 draws, **Player 2 sees it instantly**
- ✅ When Player 1 replaces a card, **Player 2 sees the discard pile update**
- ✅ Turn indicator updates in **both windows**
- ✅ No "Syncing table..." banners persist
- ✅ No "connection problem" errors

---

## Expected Behavior Checklist

Use this checklist during testing:

### Setup Phase
- [ ] Player 1 can flip exactly 2 cards
- [ ] Player 2 waits until Player 1 finishes
- [ ] Player 2 can flip exactly 2 cards
- [ ] Game transitions to "Playing" phase after both setup

### Playing Phase
- [ ] Only current player can draw/replace cards
- [ ] Turn indicator shows "Your Turn" / "Opponent's Turn" correctly
- [ ] Drawn card highlights in current player's window
- [ ] Card replacements sync to opponent's window instantly
- [ ] Discard pile updates in both windows
- [ ] Deck count decreases in both windows

### Animations
- [ ] Card flips animate smoothly
- [ ] Card draws have flip animation
- [ ] Card replacements have smooth transition
- [ ] No flickering or visual glitches

### Real-Time Sync
- [ ] Actions appear in opponent's window within 1 second
- [ ] No "Syncing table..." banner during normal play
- [ ] Connection quality indicator shows "Good" or "Excellent"

### Error Handling
- [ ] If you click opponent's cards, nothing happens
- [ ] If you try to act out-of-turn, toast shows "Not Your Turn"
- [ ] If connection drops, "Syncing table..." banner appears

---

## Troubleshooting

### Problem: Both windows show the same account

**Cause**: You're using the same browser without isolation.

**Solution**:
1. Use **Incognito mode** for second account (Method 1)
2. Or use **Chrome Profiles** (Method 3)
3. Or use **two different browsers** (Method 2)

**How to verify**:
- Check top-right corner for username/email
- Navigate to http://localhost:8080/settings
- Confirm different accounts in each window

---

### Problem: "Not logged in" after switching windows

**Cause**: Session expired or browser cache issue.

**Solution**:
1. Refresh the page
2. If still logged out, go to http://localhost:8080/auth
3. Log in again
4. If using Chrome Profiles, session should persist

---

### Problem: Join code doesn't work

**Causes**:
1. Code expired (game rooms expire after 1 hour by default)
2. Game already started
3. Max players reached

**Solution**:
1. Host creates a **new game**
2. Get fresh join code
3. Guest joins immediately
4. Start game promptly

---

### Problem: "Connection problem" or "Syncing table..." persists

**Causes**:
1. Dev server not running
2. Supabase connection issue
3. Network problem

**Solution**:
1. Check dev server is running:
   ```bash
   # Should see: "Local: http://localhost:8080/"
   ```
2. Verify Supabase connection:
   - Open browser DevTools → Console
   - Look for Supabase connection logs
   - Should see: `[Realtime] Connected`
3. Check network tab for failed requests
4. Restart dev server if needed:
   ```bash
   # Press Ctrl+C, then:
   npm run dev
   ```

---

### Problem: Actions not syncing between windows

**Causes**:
1. Real-time subscription not established
2. Game state out of sync
3. Network latency

**Solution**:
1. Open DevTools Console in **both windows**
2. Look for real-time logs:
   - `[Realtime] Connected`
   - `[Realtime] Subscribed to game:abc123`
3. If missing, refresh **both windows**
4. Check connection quality indicator (top-right)
5. Force resync: Refresh one window and rejoin

---

### Problem: Can't click cards during setup/play

**Causes**:
1. Not your turn
2. Engine not ready (still connecting)
3. Game state loading

**Solution**:
1. Wait for "Your Turn!" badge
2. Wait for "Syncing table..." banner to disappear
3. Check DevTools console for errors
4. If stuck >10 seconds, refresh page

---

## Browser DevTools Debugging

### Monitor Real-Time Connection

1. Open **DevTools** (F12 or Cmd+Option+I)
2. Go to **Console** tab
3. Look for these logs:

```javascript
// Good signs:
[Realtime] Connected
[Realtime] Subscribed to game:abc123
[Realtime] Received update: {...}

// Bad signs:
[Realtime] Disconnected
[Realtime] Channel error
Failed to fetch game state
```

### Check localStorage Session

1. Open **DevTools** → **Application** tab (Chrome) or **Storage** tab (Firefox)
2. Expand **Local Storage** → `http://localhost:8080`
3. Look for Supabase keys:
   - `supabase.auth.token`
   - `supabase.auth.refreshToken`
4. Verify different tokens in each window/profile

### Monitor Network Requests

1. Open **DevTools** → **Network** tab
2. Filter by:
   - **WS** (WebSocket) - Real-time connection
   - **Fetch/XHR** - API calls
3. Watch for:
   - ✅ Green status codes (200, 201)
   - ❌ Red errors (401, 403, 500)

### View Game State

In **DevTools Console**, run:

```javascript
// Check current user
const { data: { user } } = await supabase.auth.getUser();
console.log('Current user:', user?.email);

// Check game state (if in game)
const { data } = await supabase
  .from('game_states')
  .select('*')
  .eq('game_room_id', 'YOUR_GAME_ID')
  .single();
console.log('Game state:', data);

// Check real-time status
const channel = supabase.channel('test');
channel.subscribe((status) => {
  console.log('Realtime status:', status);
});
```

---

## Advanced Testing Scenarios

### Test Reconnection Handling

1. Start a game with both accounts
2. In Player 1 window: Open DevTools → **Network** tab
3. Click **Offline** checkbox
4. Wait 5 seconds
5. Uncheck **Offline**
6. ✅ Should see "Syncing table..." briefly
7. ✅ Connection should restore within 2 seconds
8. ✅ Game state should sync back

### Test Concurrent Actions (Race Conditions)

1. Have both players try to draw simultaneously
2. Only the current player's action should succeed
3. Other player should see "Not Your Turn" toast

### Test Network Latency

1. Open DevTools → **Network** tab
2. Change throttling to **Slow 3G** or **Fast 3G**
3. Play several turns
4. ✅ Actions should still sync (just slower)
5. ✅ Connection quality indicator shows "Fair" or "Poor"

### Test Browser Refresh

1. During Player 1's turn, refresh Player 1's window
2. ✅ Should reconnect automatically
3. ✅ Game state should reload
4. ✅ Should still be Player 1's turn

### Test Game Completion

1. Play until all cards are revealed for one player
2. ✅ Game should end
3. ✅ Both players see victory/defeat screen
4. ✅ Scores calculated correctly

---

## Quick Reference: Browser Shortcuts

### Chrome
| Action | Mac | Windows/Linux |
|--------|-----|---------------|
| New Incognito Window | `Cmd+Shift+N` | `Ctrl+Shift+N` |
| Open DevTools | `Cmd+Option+I` | `Ctrl+Shift+I` |
| Hard Refresh | `Cmd+Shift+R` | `Ctrl+Shift+R` |
| Switch Profile | Click profile icon | Click profile icon |

### Safari
| Action | Mac |
|--------|-----|
| New Private Window | `Cmd+Shift+N` |
| Open DevTools | `Cmd+Option+I` |
| Hard Refresh | `Cmd+Shift+R` |

### Firefox
| Action | Mac | Windows/Linux |
|--------|-----|---------------|
| New Private Window | `Cmd+Shift+P` | `Ctrl+Shift+P` |
| Open DevTools | `Cmd+Option+I` | `Ctrl+Shift+I` |
| Hard Refresh | `Cmd+Shift+R` | `Ctrl+Shift+R` |

---

## Summary: Recommended Workflow

### For Quick One-Time Tests
1. Use **Regular + Incognito** (Method 1)
2. Log in both accounts
3. Test multiplayer
4. Close incognito when done

### For Ongoing Development
1. Set up **Chrome Profiles** (Method 3) - **one-time setup**
2. Keep both profiles running
3. Test anytime without re-logging in
4. Fastest iteration cycle

### Before Each Test Session
1. Verify dev server is running: http://localhost:8080/
2. Check Supabase connection: [SUPABASE_CONNECTION_STATUS.md](SUPABASE_CONNECTION_STATUS.md)
3. Clear browser cache if experiencing issues
4. Open DevTools console to monitor logs

---

## Related Documentation

- [claude.md](claude.md) - Full project documentation
- [SUPABASE_CONNECTION_STATUS.md](SUPABASE_CONNECTION_STATUS.md) - Supabase setup
- [MULTIPLAYER_HOTFIX_COMPLETE.md](MULTIPLAYER_HOTFIX_COMPLETE.md) - Multiplayer architecture
- [MULTIPLAYER_VALIDATION_COMPLETE.md](MULTIPLAYER_VALIDATION_COMPLETE.md) - Test results

---

**Happy Testing!** 🎮⛳

If you encounter issues not covered here, check the browser console logs and refer to the troubleshooting section above.
