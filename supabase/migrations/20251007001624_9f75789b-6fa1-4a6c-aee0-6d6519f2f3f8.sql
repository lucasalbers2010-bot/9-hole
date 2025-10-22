-- Add performance indexes for frequently queried tables

-- Indexes for game_players table (frequently joined on game_room_id and user_id)
CREATE INDEX IF NOT EXISTS idx_game_players_game_room_id ON public.game_players(game_room_id);
CREATE INDEX IF NOT EXISTS idx_game_players_user_id ON public.game_players(user_id);
CREATE INDEX IF NOT EXISTS idx_game_players_composite ON public.game_players(game_room_id, user_id);

-- Indexes for game_states table (frequently queried by game_room_id)
CREATE INDEX IF NOT EXISTS idx_game_states_game_room_id ON public.game_states(game_room_id);
CREATE INDEX IF NOT EXISTS idx_game_states_updated_at ON public.game_states(updated_at DESC);

-- Indexes for game_rooms table
CREATE INDEX IF NOT EXISTS idx_game_rooms_host_user_id ON public.game_rooms(host_user_id);
CREATE INDEX IF NOT EXISTS idx_game_rooms_status ON public.game_rooms(status);
CREATE INDEX IF NOT EXISTS idx_game_rooms_created_at ON public.game_rooms(created_at DESC);

-- Indexes for feedback table
CREATE INDEX IF NOT EXISTS idx_feedback_user_id ON public.feedback(user_id);
CREATE INDEX IF NOT EXISTS idx_feedback_status ON public.feedback(status);
CREATE INDEX IF NOT EXISTS idx_feedback_created_at ON public.feedback(created_at DESC);

-- Indexes for user_roles table
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles(role);