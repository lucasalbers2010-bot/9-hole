-- Family Trophy Tournament System

-- Family Trophy table to track trophy ownership
CREATE TABLE public.family_trophies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_name TEXT NOT NULL UNIQUE,
  wins INTEGER NOT NULL DEFAULT 0,
  current_holder BOOLEAN NOT NULL DEFAULT false,
  last_won_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Family tournament sessions
CREATE TABLE public.family_tournaments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_code TEXT NOT NULL UNIQUE,
  family_a_name TEXT NOT NULL,
  family_b_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting', -- waiting, family_a_playing, family_b_playing, finals, completed
  family_a_champion_id UUID,
  family_b_champion_id UUID,
  winner_family TEXT,
  final_game_id UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Family tournament participants
CREATE TABLE public.family_tournament_players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID NOT NULL REFERENCES public.family_tournaments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  family_side TEXT NOT NULL, -- 'family_a' or 'family_b'
  player_name TEXT NOT NULL,
  is_champion BOOLEAN NOT NULL DEFAULT false,
  eliminated_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(tournament_id, user_id)
);

-- Family tournament match history
CREATE TABLE public.family_tournament_matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID NOT NULL REFERENCES public.family_tournaments(id) ON DELETE CASCADE,
  match_type TEXT NOT NULL, -- 'internal_a', 'internal_b', 'finals'
  round_number INTEGER NOT NULL,
  player1_id UUID NOT NULL,
  player2_id UUID NOT NULL,
  winner_id UUID,
  game_room_id UUID,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.family_trophies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.family_tournaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.family_tournament_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.family_tournament_matches ENABLE ROW LEVEL SECURITY;

-- RLS Policies for family_trophies
CREATE POLICY "Anyone can view trophy standings"
  ON public.family_trophies FOR SELECT
  USING (true);

CREATE POLICY "System can update trophies"
  ON public.family_trophies FOR ALL
  USING (true);

-- RLS Policies for family_tournaments
CREATE POLICY "Users can view tournaments they're in"
  ON public.family_tournaments FOR SELECT
  USING (
    id IN (
      SELECT tournament_id FROM public.family_tournament_players
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Authenticated users can create tournaments"
  ON public.family_tournaments FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Tournament participants can update"
  ON public.family_tournaments FOR UPDATE
  USING (
    id IN (
      SELECT tournament_id FROM public.family_tournament_players
      WHERE user_id = auth.uid()
    )
  );

-- RLS Policies for family_tournament_players
CREATE POLICY "Users can view players in their tournaments"
  ON public.family_tournament_players FOR SELECT
  USING (
    tournament_id IN (
      SELECT tournament_id FROM public.family_tournament_players
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can join tournaments"
  ON public.family_tournament_players FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for family_tournament_matches
CREATE POLICY "Users can view matches in their tournaments"
  ON public.family_tournament_matches FOR SELECT
  USING (
    tournament_id IN (
      SELECT tournament_id FROM public.family_tournament_players
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "System can manage matches"
  ON public.family_tournament_matches FOR ALL
  USING (true);

-- Triggers for updated_at
CREATE TRIGGER update_family_trophies_updated_at
  BEFORE UPDATE ON public.family_trophies
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_family_tournaments_updated_at
  BEFORE UPDATE ON public.family_tournaments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Function to generate unique tournament code
CREATE OR REPLACE FUNCTION public.generate_tournament_code()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  code TEXT;
  exists BOOLEAN;
BEGIN
  LOOP
    code := UPPER(SUBSTRING(MD5(RANDOM()::TEXT) FROM 1 FOR 6));
    SELECT EXISTS(SELECT 1 FROM public.family_tournaments WHERE tournament_code = code) INTO exists;
    EXIT WHEN NOT exists;
  END LOOP;
  RETURN code;
END;
$$;