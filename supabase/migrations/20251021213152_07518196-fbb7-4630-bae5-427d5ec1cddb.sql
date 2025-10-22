-- Add synchronization primitives to game_states
-- This enables authoritative server model with sequencing, versioning, and conflict detection

-- Add sync columns to game_states
ALTER TABLE public.game_states
ADD COLUMN IF NOT EXISTS server_seq BIGINT NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS state_version BIGINT NOT NULL DEFAULT 1,
ADD COLUMN IF NOT EXISTS state_hash TEXT,
ADD COLUMN IF NOT EXISTS last_action_by UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS last_action_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS last_client_seq BIGINT;

-- Create index on server_seq for ordering
CREATE INDEX IF NOT EXISTS idx_game_states_server_seq ON public.game_states(game_room_id, server_seq);

-- Create action log table for idempotency and audit
CREATE TABLE IF NOT EXISTS public.game_actions_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_room_id UUID NOT NULL REFERENCES public.game_rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  client_seq BIGINT NOT NULL,
  server_seq BIGINT NOT NULL,
  action_type TEXT NOT NULL,
  action_payload JSONB,
  state_version_before BIGINT,
  state_version_after BIGINT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(game_room_id, user_id, client_seq)
);

CREATE INDEX IF NOT EXISTS idx_game_actions_log_lookup 
ON public.game_actions_log(game_room_id, server_seq DESC);

-- Create heartbeat tracking
CREATE TABLE IF NOT EXISTS public.game_heartbeats (
  game_room_id UUID PRIMARY KEY REFERENCES public.game_rooms(id) ON DELETE CASCADE,
  last_heartbeat_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  server_seq BIGINT NOT NULL DEFAULT 0
);

-- Function to compute state hash
CREATE OR REPLACE FUNCTION public.compute_game_state_hash(
  _players_data JSONB,
  _deck JSONB,
  _discard_pile JSONB,
  _current_player INT,
  _game_phase TEXT
) RETURNS TEXT
LANGUAGE plpgsql STABLE
AS $$
BEGIN
  RETURN encode(
    digest(
      _players_data::text || 
      _deck::text || 
      _discard_pile::text || 
      _current_player::text || 
      _game_phase::text,
      'sha256'
    ),
    'hex'
  );
END;
$$;

-- RLS for action log (players can view their game's actions)
ALTER TABLE public.game_actions_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Players can view game actions"
ON public.game_actions_log
FOR SELECT
USING (
  game_room_id IN (
    SELECT game_room_id FROM public.game_players WHERE user_id = auth.uid()
  )
);

-- RLS for heartbeats (players can view)
ALTER TABLE public.game_heartbeats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Players can view heartbeats"
ON public.game_heartbeats
FOR SELECT
USING (
  game_room_id IN (
    SELECT game_room_id FROM public.game_players WHERE user_id = auth.uid()
  )
);