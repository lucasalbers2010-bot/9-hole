-- Create game rooms table
CREATE TABLE public.game_rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'active', 'paused', 'finished')),
  total_rounds INTEGER NOT NULL DEFAULT 1,
  current_round INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  paused_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create game players table
CREATE TABLE public.game_players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_room_id UUID NOT NULL REFERENCES public.game_rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  player_position INTEGER NOT NULL CHECK (player_position IN (1, 2)),
  rounds_won INTEGER NOT NULL DEFAULT 0,
  is_ready BOOLEAN NOT NULL DEFAULT false,
  autoplay_enabled BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(game_room_id, user_id),
  UNIQUE(game_room_id, player_position)
);

-- Create game states table
CREATE TABLE public.game_states (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_room_id UUID NOT NULL REFERENCES public.game_rooms(id) ON DELETE CASCADE,
  player1_cards JSONB NOT NULL,
  player2_cards JSONB NOT NULL,
  deck JSONB NOT NULL,
  discard_pile JSONB NOT NULL,
  current_player INTEGER NOT NULL CHECK (current_player IN (1, 2)),
  game_phase TEXT NOT NULL CHECK (game_phase IN ('setup', 'playing', 'finished')),
  player1_score INTEGER NOT NULL DEFAULT 0,
  player2_score INTEGER NOT NULL DEFAULT 0,
  turn_started_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(game_room_id)
);

-- Enable RLS
ALTER TABLE public.game_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_states ENABLE ROW LEVEL SECURITY;

-- RLS Policies for game_rooms
CREATE POLICY "Users can view game rooms they're in"
  ON public.game_rooms FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.game_players
      WHERE game_players.game_room_id = game_rooms.id
      AND game_players.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create game rooms"
  ON public.game_rooms FOR INSERT
  WITH CHECK (auth.uid() = host_user_id);

CREATE POLICY "Host can update their game rooms"
  ON public.game_rooms FOR UPDATE
  USING (auth.uid() = host_user_id);

-- RLS Policies for game_players
CREATE POLICY "Users can view players in their games"
  ON public.game_players FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.game_players gp
      WHERE gp.game_room_id = game_players.game_room_id
      AND gp.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can join games as players"
  ON public.game_players FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own player data"
  ON public.game_players FOR UPDATE
  USING (auth.uid() = user_id);

-- RLS Policies for game_states
CREATE POLICY "Users can view game states for their games"
  ON public.game_states FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.game_players
      WHERE game_players.game_room_id = game_states.game_room_id
      AND game_players.user_id = auth.uid()
    )
  );

CREATE POLICY "Players can update game states"
  ON public.game_states FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.game_players
      WHERE game_players.game_room_id = game_states.game_room_id
      AND game_players.user_id = auth.uid()
    )
  );

CREATE POLICY "Players can modify game states"
  ON public.game_states FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.game_players
      WHERE game_players.game_room_id = game_states.game_room_id
      AND game_players.user_id = auth.uid()
    )
  );

-- Enable realtime for game updates
ALTER PUBLICATION supabase_realtime ADD TABLE public.game_rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE public.game_players;
ALTER PUBLICATION supabase_realtime ADD TABLE public.game_states;

-- Function to clean up old paused games (7 days)
CREATE OR REPLACE FUNCTION public.cleanup_old_paused_games()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM public.game_rooms
  WHERE status = 'paused'
  AND paused_at < now() - INTERVAL '7 days';
END;
$$;