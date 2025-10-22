-- ============================================================
-- ORDERED SETUP SEQUENCE: P1 2/2 → P2 2/2 → P1 STARTS PLAY
-- ============================================================
-- Add setup_stage to track ordered setup progression
-- Enforce only active setup player can flip
-- Start gameplay with Player 1 after both complete setup
-- ============================================================

-- Add setup_stage column to game_states
ALTER TABLE game_states ADD COLUMN IF NOT EXISTS setup_stage text DEFAULT 'P1_FLIPS';

-- Update execute_game_move_v2 to enforce ordered setup
DROP FUNCTION IF EXISTS public.execute_game_move_v2(uuid, text, bigint, bigint, jsonb, jsonb, jsonb, integer, text, integer);

CREATE OR REPLACE FUNCTION public.execute_game_move_v2(
  _game_room_id uuid,
  _action_type text,
  _client_seq bigint,
  _expected_state_version bigint,
  _players_data jsonb DEFAULT NULL,
  _deck jsonb DEFAULT NULL,
  _discard_pile jsonb DEFAULT NULL,
  _current_player integer DEFAULT NULL,
  _game_phase text DEFAULT NULL,
  _card_index integer DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _state RECORD;
  _player_pos INT;
  _new_server_seq BIGINT;
  _new_state_version BIGINT;
  _new_state_hash TEXT;
  _result JSONB;
  _state_version_before BIGINT;
  _my_player_data JSONB;
  _current_flip_count INT;
  _p1_data JSONB;
  _p2_data JSONB;
  _p1_flips INT;
  _p2_flips INT;
  _new_setup_stage TEXT;
BEGIN
  -- Lock row for update (prevent race conditions)
  SELECT * INTO _state FROM game_states
  WHERE game_room_id = _game_room_id
  FOR UPDATE;

  IF _state IS NULL THEN
    RAISE EXCEPTION 'GAME_NOT_FOUND';
  END IF;

  -- Get player position
  SELECT player_position INTO _player_pos
  FROM game_players
  WHERE game_room_id = _game_room_id AND user_id = auth.uid();

  IF _player_pos IS NULL THEN
    RAISE EXCEPTION 'PLAYER_NOT_IN_GAME';
  END IF;

  -- ============================================================
  -- IDEMPOTENCY: Check if action already processed
  -- ============================================================
  IF EXISTS (
    SELECT 1 FROM game_actions_log
    WHERE game_room_id = _game_room_id
      AND user_id = auth.uid()
      AND client_seq = _client_seq
  ) THEN
    SELECT jsonb_build_object(
      'success', true,
      'duplicate', true,
      'server_seq', server_seq,
      'state_version', state_version_after
    ) INTO _result
    FROM game_actions_log
    WHERE game_room_id = _game_room_id
      AND user_id = auth.uid()
      AND client_seq = _client_seq;
    
    RETURN _result;
  END IF;

  -- Validate expected state version (optimistic locking)
  IF _expected_state_version IS NOT NULL AND _state.state_version != _expected_state_version THEN
    RAISE EXCEPTION 'STATE_VERSION_MISMATCH: Expected %, got %', _expected_state_version, _state.state_version;
  END IF;

  -- ============================================================
  -- ORDERED SETUP PHASE VALIDATION
  -- ============================================================
  IF _action_type = 'setup_flip' AND _state.game_phase = 'setup' THEN
    -- Extract current player's data from existing state
    SELECT elem INTO _my_player_data
    FROM jsonb_array_elements(_state.players_data) AS elem
    WHERE (elem->>'position')::int = _player_pos;
    
    IF _my_player_data IS NULL THEN
      RAISE EXCEPTION 'Player data not found';
    END IF;
    
    _current_flip_count := COALESCE((_my_player_data->>'cards_flipped_count')::int, 0);
    
    -- ORDERED SETUP: Check if it's this player's turn to flip
    IF (_state.setup_stage = 'P1_FLIPS' AND _player_pos != 1) THEN
      RETURN jsonb_build_object(
        'success', false,
        'reason', 'NOT_YOUR_SETUP_TURN',
        'setup_stage', _state.setup_stage,
        'message', 'Player 1 is flipping their cards'
      );
    END IF;
    
    IF (_state.setup_stage = 'P2_FLIPS' AND _player_pos != 2) THEN
      RETURN jsonb_build_object(
        'success', false,
        'reason', 'NOT_YOUR_SETUP_TURN',
        'setup_stage', _state.setup_stage,
        'message', 'Player 2 is flipping their cards'
      );
    END IF;
    
    -- HARD LIMIT: Reject if already at 2 flips
    IF _current_flip_count >= 2 THEN
      RETURN jsonb_build_object(
        'success', false,
        'reason', 'SETUP_FLIP_LIMIT_REACHED',
        'current_count', _current_flip_count,
        'limit', 2,
        'message', 'You have already flipped 2 cards'
      );
    END IF;
    
    -- Validate card index and not already revealed
    IF _card_index IS NULL OR _card_index < 0 OR _card_index > 7 THEN
      RAISE EXCEPTION 'Invalid card index';
    END IF;
    
    IF (_my_player_data->'cards'->_card_index->>'revealed')::boolean THEN
      RETURN jsonb_build_object(
        'success', false,
        'reason', 'CARD_ALREADY_REVEALED',
        'card_index', _card_index
      );
    END IF;
  END IF;

  -- ============================================================
  -- GAMEPLAY PHASE: STRICT TURN VALIDATION
  -- ============================================================
  IF _state.game_phase = 'playing' THEN
    IF _state.current_player != _player_pos THEN
      RETURN jsonb_build_object(
        'success', false,
        'reason', 'NOT_YOUR_TURN',
        'current_player', _state.current_player,
        'your_position', _player_pos,
        'message', 'Wait for your turn'
      );
    END IF;
  END IF;

  -- Save state version before modification
  _state_version_before := _state.state_version;

  -- Increment sequences
  _new_server_seq := COALESCE(_state.server_seq, 0) + 1;
  _new_state_version := _state.state_version + 1;

  -- ============================================================
  -- SETUP STAGE PROGRESSION LOGIC
  -- ============================================================
  _new_setup_stage := _state.setup_stage;
  
  IF _state.game_phase = 'setup' AND _players_data IS NOT NULL THEN
    -- Extract P1 and P2 data
    SELECT elem INTO _p1_data
    FROM jsonb_array_elements(_players_data) AS elem
    WHERE (elem->>'position')::int = 1;
    
    SELECT elem INTO _p2_data
    FROM jsonb_array_elements(_players_data) AS elem
    WHERE (elem->>'position')::int = 2;
    
    _p1_flips := COALESCE((_p1_data->>'cards_flipped_count')::int, 0);
    _p2_flips := COALESCE((_p2_data->>'cards_flipped_count')::int, 0);
    
    -- Advance setup stage based on flip counts
    IF _state.setup_stage = 'P1_FLIPS' AND _p1_flips >= 2 THEN
      _new_setup_stage := 'P2_FLIPS';
    END IF;
    
    IF _state.setup_stage = 'P2_FLIPS' AND _p2_flips >= 2 THEN
      _new_setup_stage := 'SETUP_COMPLETE';
      _game_phase := 'playing';
      _current_player := 1; -- Player 1 starts gameplay
    END IF;
  END IF;

  -- Update game state
  UPDATE game_states SET
    players_data = COALESCE(_players_data, players_data),
    deck = COALESCE(_deck, deck),
    discard_pile = COALESCE(_discard_pile, discard_pile),
    current_player = COALESCE(_current_player, current_player),
    game_phase = COALESCE(_game_phase, game_phase),
    setup_stage = _new_setup_stage,
    server_seq = _new_server_seq,
    state_version = _new_state_version,
    last_action_by = auth.uid(),
    last_action_at = NOW(),
    last_client_seq = _client_seq,
    turn_started_at = CASE 
      WHEN _current_player IS NOT NULL AND _current_player != _state.current_player 
      THEN NOW() 
      ELSE turn_started_at 
    END,
    updated_at = NOW()
  WHERE game_room_id = _game_room_id
  RETURNING 
    players_data, deck, discard_pile, current_player, game_phase, setup_stage,
    compute_game_state_hash(players_data, deck, discard_pile, current_player, game_phase)
  INTO 
    _result;

  -- Extract hash
  _new_state_hash := _result->>'compute_game_state_hash';

  -- Update hash column
  UPDATE game_states SET state_hash = _new_state_hash
  WHERE game_room_id = _game_room_id;

  -- Log action
  INSERT INTO game_actions_log (
    game_room_id, user_id, client_seq, server_seq,
    action_type, action_payload,
    state_version_before, state_version_after
  ) VALUES (
    _game_room_id, auth.uid(), _client_seq, _new_server_seq,
    _action_type,
    jsonb_build_object(
      'players_data', _players_data,
      'deck', _deck,
      'discard_pile', _discard_pile,
      'current_player', _current_player,
      'game_phase', _game_phase,
      'card_index', _card_index
    ),
    _state_version_before, _new_state_version
  );

  -- Update heartbeat
  INSERT INTO game_heartbeats (game_room_id, last_heartbeat_at, server_seq)
  VALUES (_game_room_id, NOW(), _new_server_seq)
  ON CONFLICT (game_room_id) DO UPDATE SET
    last_heartbeat_at = NOW(),
    server_seq = _new_server_seq;

  -- Return ACK with full state
  RETURN jsonb_build_object(
    'success', true,
    'server_seq', _new_server_seq,
    'state_version', _new_state_version,
    'state_hash', _new_state_hash,
    'players_data', COALESCE(_players_data, _state.players_data),
    'deck', COALESCE(_deck, _state.deck),
    'discard_pile', COALESCE(_discard_pile, _state.discard_pile),
    'current_player', COALESCE(_current_player, _state.current_player),
    'game_phase', COALESCE(_game_phase, _state.game_phase),
    'setup_stage', _new_setup_stage
  );
END;
$$;