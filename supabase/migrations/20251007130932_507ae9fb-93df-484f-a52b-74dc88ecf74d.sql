-- Add composite indexes for frequently queried combinations
CREATE INDEX IF NOT EXISTS idx_game_players_room_user 
ON game_players(game_room_id, user_id);

CREATE INDEX IF NOT EXISTS idx_game_rooms_status 
ON game_rooms(status) 
WHERE status IN ('waiting', 'active');

CREATE INDEX IF NOT EXISTS idx_game_states_room 
ON game_states(game_room_id);

CREATE INDEX IF NOT EXISTS idx_user_roles_user_role 
ON user_roles(user_id, role);

CREATE INDEX IF NOT EXISTS idx_feedback_status 
ON feedback(status, created_at DESC);

-- Add index for game room lookups by host
CREATE INDEX IF NOT EXISTS idx_game_rooms_host 
ON game_rooms(host_user_id, status);

-- Optimize for multiplayer queries
CREATE INDEX IF NOT EXISTS idx_game_players_position 
ON game_players(game_room_id, player_position);

-- Add cleanup function for old game rooms (auto-run weekly)
CREATE OR REPLACE FUNCTION cleanup_old_completed_games()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Delete completed games older than 30 days
  DELETE FROM game_rooms
  WHERE status = 'finished'
  AND updated_at < now() - INTERVAL '30 days';
  
  -- Delete paused games older than 7 days (already handled by cleanup_old_paused_games)
  -- This is a redundancy check
  DELETE FROM game_rooms
  WHERE status = 'paused'
  AND paused_at < now() - INTERVAL '7 days';
END;
$$;