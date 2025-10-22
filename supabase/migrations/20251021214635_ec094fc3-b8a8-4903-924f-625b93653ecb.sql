-- ================================================================
-- 9-HOLE MULTIPLAYER SETUP PHASE FIX
-- Enforce strict 2-flip limit per player during setup
-- ================================================================

-- Drop existing execute_game_move if it exists to recreate with proper validation
DROP FUNCTION IF EXISTS public.execute_game_move(uuid, text, integer, jsonb, boolean, jsonb, jsonb, jsonb, integer, text);

-- Recreate execute_game_move with AUTHORITATIVE setup flip validation
CREATE OR REPLACE FUNCTION public.execute_game_move(
  _game_room_id uuid,
  _action text,
  _card_index integer DEFAULT NULL,
  _drawn_card jsonb DEFAULT NULL,
  _from_discard boolean DEFAULT false,
  _players_data jsonb DEFAULT NULL,
  _deck jsonb DEFAULT NULL,
  _discard_pile jsonb DEFAULT NULL,
  _current_player integer DEFAULT NULL,
  _game_phase text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _state record;
  _player_pos int;
  _time_elapsed int;
  _result jsonb;
  _my_player_data jsonb;
  _current_flip_count int;
BEGIN
  -- Get current game state with row lock (prevent race conditions)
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
  
  -- ============================================================
  -- AUTHORITATIVE SETUP PHASE VALIDATION (2-FLIP LIMIT)
  -- ============================================================
  IF _action = 'setup_flip' AND _state.game_phase = 'setup' THEN
    -- Extract current player's data from existing state
    SELECT elem INTO _my_player_data
    FROM jsonb_array_elements(_state.players_data) AS elem
    WHERE (elem->>'position')::int = _player_pos;
    
    IF _my_player_data IS NULL THEN
      RAISE EXCEPTION 'Player data not found';
    END IF;
    
    -- Get current flip count from SERVER state (authoritative)
    _current_flip_count := COALESCE((_my_player_data->>'cards_flipped_count')::int, 0);
    
    -- HARD LIMIT: Reject if already at 2 flips
    IF _current_flip_count >= 2 THEN
      -- Return benign rejection (not error) with hint
      RETURN jsonb_build_object(
        'success', false,
        'reason', 'SETUP_FLIP_LIMIT_REACHED',
        'current_count', _current_flip_count,
        'limit', 2,
        'message', 'You have already flipped 2 cards'
      );
    END IF;
    
    -- Validate card index
    IF _card_index IS NULL OR _card_index < 0 OR _card_index > 7 THEN
      RAISE EXCEPTION 'Invalid card index';
    END IF;
    
    -- Validate card not already revealed
    IF (_my_player_data->'cards'->_card_index->>'revealed')::boolean THEN
      RETURN jsonb_build_object(
        'success', false,
        'reason', 'CARD_ALREADY_REVEALED',
        'card_index', _card_index
      );
    END IF;
  END IF;
  
  -- Verify it's player's turn (except during setup phase where order doesn't matter as much)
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
  
  -- SECURITY: Validate player only modifies their own cards in players_data
  IF _players_data IS NOT NULL THEN
    -- Check that player only modified their own cards
    DECLARE
      _player_data jsonb;
    BEGIN
      FOR _player_data IN SELECT * FROM jsonb_array_elements(_players_data)
      LOOP
        IF (_player_data->>'position')::int = _player_pos THEN
          -- Validate this player's cards
          IF NOT validate_cards(_player_data->'cards') THEN
            RAISE EXCEPTION 'Invalid card values';
          END IF;
        ELSE
          -- Ensure other players' data wasn't modified
          IF _player_data != (
            SELECT elem FROM jsonb_array_elements(_state.players_data) elem
            WHERE (elem->>'position')::int = (_player_data->>'position')::int
          ) THEN
            RAISE EXCEPTION 'Cannot modify other players data';
          END IF;
        END IF;
      END LOOP;
    END;
  END IF;
  
  -- SECURITY: Validate deck integrity
  IF _deck IS NOT NULL AND jsonb_array_length(_deck) > 136 THEN
    RAISE EXCEPTION 'Invalid deck size';
  END IF;
  
  -- Update game state with validated values
  UPDATE game_states SET
    players_data = COALESCE(_players_data, players_data),
    deck = COALESCE(_deck, deck),
    discard_pile = COALESCE(_discard_pile, discard_pile),
    current_player = COALESCE(_current_player, current_player),
    game_phase = COALESCE(_game_phase, game_phase),
    turn_started_at = CASE 
      WHEN _current_player IS NOT NULL AND _current_player != _state.current_player 
      THEN now() 
      ELSE turn_started_at 
    END,
    updated_at = now()
  WHERE game_room_id = _game_room_id
  RETURNING jsonb_build_object(
    'success', true,
    'players_data', players_data,
    'deck', deck,
    'discard_pile', discard_pile,
    'current_player', current_player,
    'game_phase', game_phase,
    'turn_started_at', turn_started_at
  ) INTO _result;
  
  RETURN _result;
END;
$function$;