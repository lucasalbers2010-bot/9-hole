-- Update execute_game_move function to support setup phase and new game_phase parameter
CREATE OR REPLACE FUNCTION execute_game_move(
  _game_room_id UUID,
  _action TEXT,
  _card_index INT DEFAULT NULL,
  _players_data JSONB DEFAULT NULL,
  _discard_pile JSONB DEFAULT NULL,
  _deck JSONB DEFAULT NULL,
  _current_player INT DEFAULT NULL,
  _game_phase TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  _result JSONB;
  _updated_at TIMESTAMPTZ;
BEGIN
  _updated_at := NOW();
  
  -- Update game state with all provided parameters
  UPDATE game_states
  SET 
    players_data = COALESCE(_players_data, players_data),
    discard_pile = COALESCE(_discard_pile, discard_pile),
    deck = COALESCE(_deck, deck),
    current_player = COALESCE(_current_player, current_player),
    game_phase = COALESCE(_game_phase, game_phase),
    turn_started_at = CASE 
      WHEN _current_player IS NOT NULL AND _current_player != current_player 
      THEN _updated_at 
      ELSE turn_started_at 
    END,
    updated_at = _updated_at
  WHERE game_room_id = _game_room_id;
  
  -- Return updated state
  SELECT jsonb_build_object(
    'success', true,
    'action', _action,
    'updated_at', _updated_at
  ) INTO _result;
  
  RETURN _result;
END;
$$;