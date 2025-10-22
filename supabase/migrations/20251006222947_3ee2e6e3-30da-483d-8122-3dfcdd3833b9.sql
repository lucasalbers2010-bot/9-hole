-- Create validation function for card values
CREATE OR REPLACE FUNCTION public.validate_cards(_cards jsonb)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SET search_path = public
AS $$
BEGIN
  -- Check all cards have valid values (0-12)
  RETURN NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(_cards) AS card
    WHERE (card->>'value')::int NOT BETWEEN 0 AND 12
  );
END;
$$;

-- Add role management policies for user_roles table
CREATE POLICY "Admins can assign roles" ON public.user_roles
FOR INSERT
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update roles" ON public.user_roles
FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can revoke roles" ON public.user_roles
FOR DELETE
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Add users table policies to prevent direct manipulation
CREATE POLICY "No direct user inserts" ON public.users
FOR INSERT
WITH CHECK (false);

CREATE POLICY "No user deletions" ON public.users
FOR DELETE
USING (false);

-- Update execute_game_move with comprehensive security validation
CREATE OR REPLACE FUNCTION public.execute_game_move(
  _game_room_id uuid,
  _action text,
  _card_index int DEFAULT NULL,
  _drawn_card jsonb DEFAULT NULL,
  _from_discard boolean DEFAULT false,
  _player1_cards jsonb DEFAULT NULL,
  _player2_cards jsonb DEFAULT NULL,
  _deck jsonb DEFAULT NULL,
  _discard_pile jsonb DEFAULT NULL,
  _current_player int DEFAULT NULL,
  _game_phase text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _state record;
  _player_pos int;
  _time_elapsed int;
  _result jsonb;
  _new_p1_score int;
  _new_p2_score int;
BEGIN
  -- Get current game state with row lock
  SELECT * INTO _state FROM game_states
  WHERE game_room_id = _game_room_id FOR UPDATE;
  
  IF _state IS NULL THEN
    RAISE EXCEPTION 'Game not found';
  END IF;
  
  -- Get player position
  SELECT player_position INTO _player_pos
  FROM game_players
  WHERE game_room_id = _game_room_id AND user_id = auth.uid();
  
  IF _player_pos IS NULL THEN
    RAISE EXCEPTION 'Player not in game';
  END IF;
  
  -- Verify it's player's turn (except during setup phase)
  IF _state.game_phase != 'setup' AND _state.current_player != _player_pos THEN
    RAISE EXCEPTION 'Not your turn';
  END IF;
  
  -- Check turn timer (45 seconds max)
  IF _state.turn_started_at IS NOT NULL THEN
    SELECT EXTRACT(EPOCH FROM (now() - _state.turn_started_at))::int INTO _time_elapsed;
    IF _time_elapsed > 45 THEN
      RAISE EXCEPTION 'Turn time expired';
    END IF;
  END IF;
  
  -- SECURITY: Validate player only modifies their own cards
  IF _player_pos = 1 AND _player2_cards IS NOT NULL THEN
    RAISE EXCEPTION 'Cannot modify opponent cards';
  END IF;
  
  IF _player_pos = 2 AND _player1_cards IS NOT NULL THEN
    RAISE EXCEPTION 'Cannot modify opponent cards';
  END IF;
  
  -- SECURITY: Validate card values are in range [0-12]
  IF _player1_cards IS NOT NULL AND NOT validate_cards(_player1_cards) THEN
    RAISE EXCEPTION 'Invalid card values in player 1 cards';
  END IF;
  
  IF _player2_cards IS NOT NULL AND NOT validate_cards(_player2_cards) THEN
    RAISE EXCEPTION 'Invalid card values in player 2 cards';
  END IF;
  
  -- SECURITY: Validate deck integrity
  IF _deck IS NOT NULL AND jsonb_array_length(_deck) > 54 THEN
    RAISE EXCEPTION 'Invalid deck size';
  END IF;
  
  -- SECURITY: Calculate scores server-side (not from client input)
  IF COALESCE(_game_phase, _state.game_phase) = 'complete' THEN
    SELECT COALESCE(SUM((card->>'value')::int), 0) INTO _new_p1_score
    FROM jsonb_array_elements(COALESCE(_player1_cards, _state.player1_cards)) AS card;
    
    SELECT COALESCE(SUM((card->>'value')::int), 0) INTO _new_p2_score
    FROM jsonb_array_elements(COALESCE(_player2_cards, _state.player2_cards)) AS card;
  ELSE
    _new_p1_score := _state.player1_score;
    _new_p2_score := _state.player2_score;
  END IF;
  
  -- Update game state with validated values
  UPDATE game_states SET
    player1_cards = COALESCE(_player1_cards, player1_cards),
    player2_cards = COALESCE(_player2_cards, player2_cards),
    deck = COALESCE(_deck, deck),
    discard_pile = COALESCE(_discard_pile, discard_pile),
    current_player = COALESCE(_current_player, current_player),
    game_phase = COALESCE(_game_phase, game_phase),
    player1_score = _new_p1_score,
    player2_score = _new_p2_score,
    turn_started_at = CASE 
      WHEN _current_player IS NOT NULL AND _current_player != _state.current_player 
      THEN now() 
      ELSE turn_started_at 
    END,
    updated_at = now()
  WHERE game_room_id = _game_room_id
  RETURNING jsonb_build_object(
    'player1_cards', player1_cards,
    'player2_cards', player2_cards,
    'deck', deck,
    'discard_pile', discard_pile,
    'current_player', current_player,
    'game_phase', game_phase,
    'player1_score', player1_score,
    'player2_score', player2_score,
    'turn_started_at', turn_started_at
  ) INTO _result;
  
  RETURN _result;
END;
$$;