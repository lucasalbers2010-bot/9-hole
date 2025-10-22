-- Performance optimization: Add indexes for frequently queried columns

-- Index for game_players lookups by user_id and game_room_id
CREATE INDEX IF NOT EXISTS idx_game_players_user_id ON public.game_players(user_id);
CREATE INDEX IF NOT EXISTS idx_game_players_game_room_id ON public.game_players(game_room_id);
CREATE INDEX IF NOT EXISTS idx_game_players_lookup ON public.game_players(game_room_id, user_id);

-- Index for game_rooms status and host lookups
CREATE INDEX IF NOT EXISTS idx_game_rooms_status ON public.game_rooms(status);
CREATE INDEX IF NOT EXISTS idx_game_rooms_host_user_id ON public.game_rooms(host_user_id);
CREATE INDEX IF NOT EXISTS idx_game_rooms_active ON public.game_rooms(status, updated_at) WHERE status IN ('waiting', 'active');

-- Index for game_states by game_room_id
CREATE INDEX IF NOT EXISTS idx_game_states_game_room_id ON public.game_states(game_room_id);

-- Index for feedback queries
CREATE INDEX IF NOT EXISTS idx_feedback_user_id ON public.feedback(user_id);
CREATE INDEX IF NOT EXISTS idx_feedback_status ON public.feedback(status);
CREATE INDEX IF NOT EXISTS idx_feedback_created_at ON public.feedback(created_at DESC);

-- Index for user_roles lookups
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_lookup ON public.user_roles(user_id, role);

-- Add comment for documentation
COMMENT ON INDEX idx_game_players_lookup IS 'Optimizes game player membership checks';
COMMENT ON INDEX idx_game_rooms_active IS 'Optimizes active game room queries';
COMMENT ON INDEX idx_feedback_created_at IS 'Optimizes feedback sorting by date';