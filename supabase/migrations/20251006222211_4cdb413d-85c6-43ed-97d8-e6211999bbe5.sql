-- Fix search_path on existing functions using CREATE OR REPLACE
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.users (id, email, display_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.cleanup_old_paused_games()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  DELETE FROM public.game_rooms
  WHERE status = 'paused'
  AND paused_at < now() - INTERVAL '7 days';
END;
$$;

-- Add DELETE policies
CREATE POLICY "Hosts can delete their games" ON public.game_rooms
FOR DELETE USING (auth.uid() = host_user_id);

CREATE POLICY "Players can remove themselves" ON public.game_players
FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "No direct game_state deletion" ON public.game_states
FOR DELETE USING (false);

CREATE POLICY "Users delete own feedback" ON public.feedback
FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Admins can delete feedback" ON public.feedback
FOR DELETE USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Remove broad UPDATE policy on game_states
DROP POLICY IF EXISTS "Players can modify game states" ON public.game_states;

-- Create SECURITY DEFINER function to validate and execute game moves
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
  _game_phase text DEFAULT NULL,
  _player1_score int DEFAULT NULL,
  _player2_score int DEFAULT NULL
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
  
  -- Update game state with provided values
  UPDATE game_states SET
    player1_cards = COALESCE(_player1_cards, player1_cards),
    player2_cards = COALESCE(_player2_cards, player2_cards),
    deck = COALESCE(_deck, deck),
    discard_pile = COALESCE(_discard_pile, discard_pile),
    current_player = COALESCE(_current_player, current_player),
    game_phase = COALESCE(_game_phase, game_phase),
    player1_score = COALESCE(_player1_score, player1_score),
    player2_score = COALESCE(_player2_score, player2_score),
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