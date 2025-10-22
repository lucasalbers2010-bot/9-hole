# 🎮 Multiplayer Quick Start Guide

## For Players

### Create a Game
1. Login to your account
2. Go to Home → Click "Multiplayer"
3. Select number of players (2-6)
4. Select number of rounds (3-9)
5. Click "Create Game Room"
6. **Share your 5-digit code** with friends

### Join a Game
**Method 1: Direct Link**
- Friend sends you link like `https://yourdomain.com/join?code=12345`
- Click link → Automatically fills code → Click "Join Game"

**Method 2: Manual Entry**
- Go to `/join` or Multiplayer Lobby
- Enter 5-digit code
- Click "Join Game"

### Start Playing
- **Host:** Wait for all players → Click "Start Game Now"
- **Players:** Wait for host to start
- Game begins automatically when ready!

---

## For Developers

### Key Files
```
src/pages/
├── Join.tsx              # Direct join by code
├── MultiplayerLobby.tsx  # Create/manage games
├── MultiplayerGame.tsx   # Main game logic
└── Home.tsx              # Quick play entry

src/components/
└── GameLobbyWaiting.tsx  # Lobby status screen

src/utils/
├── MultiplayerSyncEngine.ts  # Sync utilities (future)
└── GameStateMachine.ts       # State management
```

### Routes
```typescript
/home                      → Home page
/multiplayer-lobby         → Create/join lobby
/join?code={code}          → Direct join
/multiplayer/game/{id}     → Game room (lobby + gameplay)
```

### Database Functions
```sql
join_game_by_code(_join_code text) → uuid
  -- Validates code, adds player, returns room_id

execute_game_move(_game_room_id uuid, ...) → jsonb
  -- Server-side game move validation

archive_game_room(_room_id uuid) → boolean
  -- Soft-delete game room (host only)
```

### Environment Variables
```bash
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_anon_key
```

### Testing Accounts
```
Account 1: lucasalbers2010
Account 2: lalbers
```

---

## Troubleshooting

### "Game code isn't active anymore"
- Code expired (24h TTL)
- Game already finished
- Host deleted the lobby

**Fix:** Get new code from host

---

### Stuck on loading spinner
- Should auto-timeout after 12s
- Error modal should appear
- Click "Retry" or "Go Home"

**If still stuck:**
1. Check network connection
2. Refresh page
3. Try different browser

---

### "This game is full"
- Lobby already has max players
- Check with host for player count

**Fix:** Host needs to create new game with higher max_players

---

### Cards not updating
- Check realtime subscription status (console)
- Verify network connection
- Should auto-reconnect within 8s

**Fix:** Usually self-resolves; if not, refresh

---

### Game won't start
- Ensure all players joined (X/Y matches)
- Only host can start
- Check game_rooms.status = 'waiting'

**Fix:** Host clicks "Start Game Now" button

---

## Performance Tips

### For 60fps Gameplay
```css
.gpu-accelerate {
  transform: translateZ(0);
  will-change: transform;
}
```

### Reduce Realtime Latency
- Use nearest Supabase region
- Enable database connection pooling
- Optimize RLS policies (use indexes)

### Mobile Optimization
- Test on actual devices (not just emulators)
- Use Safari iOS for PWA features
- Test with various screen sizes (notched/non-notched)

---

## Common Code Patterns

### Check if User is in Game
```typescript
const { data: players } = await supabase
  .from("game_players")
  .select("*")
  .eq("game_room_id", gameId)
  .eq("user_id", user.id);

const isInGame = players && players.length > 0;
```

### Subscribe to Game Updates
```typescript
const channel = supabase
  .channel(`game:${gameId}`)
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'game_states',
    filter: `game_room_id=eq.${gameId}`
  }, (payload) => {
    // Handle update
  })
  .subscribe();

// Cleanup
return () => supabase.removeChannel(channel);
```

### Execute Game Move (Server-Side)
```typescript
const { data, error } = await supabase.rpc('execute_game_move', {
  _game_room_id: gameId,
  _action: 'flip_card',
  _card_index: 3,
  _players_data: updatedPlayersData,
  _current_player: nextPlayer
});

if (error) {
  console.error("Move failed:", error);
  // Rollback optimistic update
}
```

---

## Quick Commands

### View Active Games
```sql
SELECT 
  gr.id,
  gr.join_code,
  gr.status,
  COUNT(gp.id) as player_count,
  gr.max_players
FROM game_rooms gr
LEFT JOIN game_players gp ON gp.game_room_id = gr.id
WHERE gr.status IN ('waiting', 'active')
  AND gr.deleted_at IS NULL
GROUP BY gr.id;
```

### Find User's Games
```sql
SELECT gr.*
FROM game_rooms gr
JOIN game_players gp ON gp.game_room_id = gr.id
WHERE gp.user_id = 'user-uuid-here'
  AND gr.status = 'active';
```

### Check Game State
```sql
SELECT 
  gs.game_phase,
  gs.current_player,
  jsonb_array_length(gs.players_data) as player_count,
  jsonb_array_length(gs.deck) as deck_remaining,
  gs.turn_started_at
FROM game_states gs
WHERE gs.game_room_id = 'room-uuid-here';
```

---

## Metrics to Monitor

### Join Success Rate
```
Successful Joins / Total Join Attempts * 100%
Target: > 95%
```

### Average Lobby Wait Time
```
Time from room creation to game start
Target: < 2 minutes
```

### Game Completion Rate
```
Games Finished / Games Started * 100%
Target: > 80%
```

### Realtime Latency (p99)
```
Time from action to other client update
Target: < 500ms
```

---

## Support Contacts

**Bug Reports:** [Create issue in repo]  
**Feature Requests:** [Discussion board]  
**Production Issues:** [Emergency contact]

---

## Changelog

### v1.0.0 (Current)
- ✅ 2-6 player support
- ✅ Real-time synchronization
- ✅ Lobby system with 5-digit codes
- ✅ Error recovery with retry
- ✅ Loading watchdogs (8s + 12s)
- ✅ Race condition prevention
- ✅ Route consistency fixes
- ✅ Mobile optimizations

### v1.1.0 (Planned)
- ⚪ Player disconnection handling
- ⚪ Spectator mode
- ⚪ In-game chat
- ⚪ Achievement system

---

**System Status: ✅ Production Ready**

Last Updated: [Current Date]  
Version: 1.0.0  
Documentation: Complete
