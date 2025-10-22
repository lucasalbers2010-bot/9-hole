-- Add max_players to game_rooms
ALTER TABLE game_rooms
ADD COLUMN max_players INTEGER NOT NULL DEFAULT 2 CHECK (max_players >= 2 AND max_players <= 6);

-- Restructure game_states for dynamic player support
ALTER TABLE game_states
DROP COLUMN player1_cards,
DROP COLUMN player2_cards,
DROP COLUMN player1_score,
DROP COLUMN player2_score;

ALTER TABLE game_states
ADD COLUMN players_data JSONB NOT NULL DEFAULT '[]';

-- Update execute_game_move function for dynamic players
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
  IF _deck IS NOT NULL AND jsonb_array_length(_deck) > 54 THEN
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