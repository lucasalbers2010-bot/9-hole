-- Fix function search path security warning for compute_game_state_hash
DROP FUNCTION IF EXISTS public.compute_game_state_hash(JSONB, JSONB, JSONB, INT, TEXT);

CREATE OR REPLACE FUNCTION public.compute_game_state_hash(
  _players_data JSONB,
  _deck JSONB,
  _discard_pile JSONB,
  _current_player INT,
  _game_phase TEXT
) RETURNS TEXT
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path TO 'public'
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