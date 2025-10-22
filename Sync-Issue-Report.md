# Multiplayer Syncing Error - Root Cause Analysis

## Executive Summary
Current multiplayer implementation has **NO synchronization guarantees**, leading to race conditions, state divergence, and "syncing errors."

---

## Critical Issues Identified

### 1. **NO Sequencing or Versioning**
**File:** `src/pages/MultiplayerGame.tsx` (lines 342-360, 405-413)
- ❌ No `server_seq` or `client_seq` tracking
- ❌ No `state_version` or `state_hash` validation
- ❌ Optimistic updates applied immediately with no rollback on conflict
- ❌ No idempotency checks → duplicate actions can be processed

**Impact:** Race conditions cause state divergence when multiple players act simultaneously.

---

### 2. **Fire-and-Forget RPC Calls**
**File:** `src/pages/MultiplayerGame.tsx` (lines 342-360)
```typescript
// Current (BROKEN):
await supabase.rpc("execute_game_move", { ... });
if (rpcError) { await loadGameState(); } // Too late - already diverged
```

**Problem:** No acknowledgment or ordering. If RPC fails silently, local state is desynced but client doesn't know.

---

### 3. **Realtime Subscription is "Last Write Wins"**
**File:** `src/pages/MultiplayerGame.tsx` (lines 594-638)
```typescript
payload.new && setGameState(payload.new);
```

**Problem:**
- No ordering guarantee for postgres_changes events
- Missing updates if reconnect happens
- No snapshot recovery mechanism
- Replaces entire state without merging or validating sequence

---

### 4. **No Turn Gating on Server**
**Database Function:** `execute_game_move` (migrations)
- ❌ Server does not validate `current_player === acting_player`
- ❌ Client checks are bypassed by malicious/buggy clients
- ❌ No rejection with hint event for out-of-turn actions

---

### 5. **No Watchdog or Health Checks**
- ❌ No detection of stalled broadcast
- ❌ No auto-resubscribe on channel death
- ❌ No heartbeat from server
- ❌ Users stuck in infinite "Waiting..." with no recovery

---

### 6. **Client-Side Prediction Without Reconciliation**
**File:** `src/pages/MultiplayerGame.tsx` (lines 311-328)
- Optimistic update applied immediately
- Animation triggered before server ACK
- No rollback mechanism if server rejects
- Local state can drift permanently

---

## Failing Scenarios

### Scenario A: Simultaneous Setup Flips
1. Player 1 flips card @ position 0, `client_seq=1`
2. Player 2 flips card @ position 1, `client_seq=1` (same!)
3. Both RPCs race to server
4. Database has no deduplication → both applied
5. Realtime broadcasts 2 conflicting states
6. Clients apply last-write-wins → **DIVERGENCE**

### Scenario B: Reconnect Mid-Turn
1. Player 1 draws a card
2. Network drops before RPC completes
3. Realtime subscription closed
4. Player 1 reconnects
5. Local state has drawn card, server has old state
6. No snapshot recovery → **PERMANENT DESYNC**

### Scenario C: Out-of-Order Delivery
1. Server processes actions: A → B → C
2. Realtime delivers: A → C → B (network reorder)
3. Client applies C before B
4. State transition invalid, game breaks
5. No retry or snapshot → **STUCK**

---

## Technical Debt Audit

| Component | Issue | Severity |
|-----------|-------|----------|
| `execute_game_move` RPC | No sequencing, no version check | 🔴 Critical |
| Realtime subscription | No ordering, no gap detection | 🔴 Critical |
| Client optimistic update | No rollback mechanism | 🔴 Critical |
| Reconnect flow | No snapshot recovery | 🔴 Critical |
| Turn validation | Client-side only | 🟠 High |
| Watchdog | Non-existent | 🟠 High |
| Error UI | Generic toast, no retry | 🟡 Medium |

---

## Root Cause Summary

**The multiplayer system has ZERO synchronization primitives:**
- No sequence numbers
- No state versioning
- No idempotency
- No ordering guarantees
- No conflict resolution
- No snapshot recovery

**This is a fundamentally distributed system problem solved with client-side only logic.**

---

## Proposed Solution Architecture

### Authoritative Server Model
```
Client Action → RPC(_game_room_id, _action, _client_seq, _state_version)
                ↓
Server: Validate → Apply → Increment server_seq → Broadcast ACK+DIFF
                ↓
Clients: Buffer → Order by server_seq → Apply DIFF → Update local version
                ↓
On Gap/Hash Mismatch: Request SNAPSHOT → Rebase local state
```

### Key Mechanisms
1. **Sequencing:** `client_seq` (per-client), `server_seq` (per-match, monotonic)
2. **Versioning:** `state_version` (incremented on every change), `state_hash` (SHA-256)
3. **Idempotency:** Track `(match_id, user_id, client_seq)` → ignore duplicates
4. **Ordering:** Buffer out-of-order diffs, apply only when prior seq received
5. **Recovery:** Snapshot endpoint + rebase logic
6. **Watchdog:** Timeout → re-subscribe → snapshot

---

## Files to Modify

### Database
- `supabase/migrations/add_sync_columns.sql` - Add seq, version, hash columns
- `supabase/migrations/create_sync_rpcs.sql` - New RPCs for sync model

### Client
- `src/pages/MultiplayerGame.tsx` - Implement buffering, ordering, snapshot recovery
- `src/hooks/useAuthoritativeSync.tsx` - New hook for sync logic
- `src/utils/SyncEngine.ts` - Sequence buffering, hash validation

### Monitoring
- `Sync-Debug-Log.json` - Event log with all seq/version/hash data
- `Sync-Fix-Report.md` - Implementation report
- Tests: `SyncOrder.test.ts`, `Idempotency.test.ts`, `Reconnect.test.ts`

---

**Next Steps:** Implement authoritative sync model with all primitives.
