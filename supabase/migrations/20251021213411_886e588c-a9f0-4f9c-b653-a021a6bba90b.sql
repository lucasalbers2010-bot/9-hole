-- Create authoritative game move RPC with sequencing and versioning
-- Replaces old execute_game_move with proper sync primitives

DROP FUNCTION IF EXISTS public.execute_game_move(UUID, TEXT, INT, JSONB, JSONB, JSONB, INT, TEXT);

CREATE OR REPLACE FUNCTION public.execute_game_move_v2(
  _game_room_id UUID,
  _action_type TEXT,
  _client_seq BIGINT,
  _expected_state_version BIGINT,
  _players_data JSONB DEFAULT NULL,
  _deck JSONB DEFAULT NULL,
  _discard_pile JSONB DEFAULT NULL,
  _current_player INT DEFAULT NULL,
  _game_phase TEXT DEFAULT NULL,
  _card_index INT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _state RECORD;
  _player_pos INT;
  _new_server_seq BIGINT;
  _new_state_version BIGINT;
  _new_state_hash TEXT;
  _result JSONB;
  _state_version_before BIGINT;
BEGIN
  -- Lock row for update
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

  -- Check idempotency: has this action already been processed?
  IF EXISTS (
    SELECT 1 FROM game_actions_log
    WHERE game_room_id = _game_room_id
      AND user_id = auth.uid()
      AND client_seq = _client_seq
  ) THEN
    -- Return existing result (idempotent)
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

  -- Validate turn (except setup phase where multiple players can act)
  IF _state.game_phase != 'setup' AND _state.current_player != _player_pos THEN
    -- Return hint event, don't error
    RETURN jsonb_build_object(
      'success', false,
      'reason', 'NOT_YOUR_TURN',
      'current_player', _state.current_player,
      'your_position', _player_pos
    );
  END IF;

  -- Save state version before modification
  _state_version_before := _state.state_version;

  -- Increment sequences
  _new_server_seq := COALESCE(_state.server_seq, 0) + 1;
  _new_state_version := _state.state_version + 1;

  -- Update game state
  UPDATE game_states SET
    players_data = COALESCE(_players_data, players_data),
    deck = COALESCE(_deck, deck),
    discard_pile = COALESCE(_discard_pile, discard_pile),
    current_player = COALESCE(_current_player, current_player),
    game_phase = COALESCE(_game_phase, game_phase),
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
    players_data, deck, discard_pile, current_player, game_phase,
    compute_game_state_hash(players_data, deck, discard_pile, current_player, game_phase)
  INTO 
    _result;

  -- Extract hash
  _new_state_hash := _result->>'compute_game_state_hash';

  -- Update hash column
  UPDATE game_states SET state_hash = _new_state_hash
  WHERE game_room_id = _game_room_id;

  -- Log action for idempotency and audit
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
    'game_phase', COALESCE(_game_phase, _state.game_phase)
  );
END;
$$;

-- Create snapshot retrieval function
CREATE OR REPLACE FUNCTION public.get_game_state_snapshot(
  _game_room_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _result JSONB;
BEGIN
  -- Check player is in game
  IF NOT EXISTS (
    SELECT 1 FROM game_players
    WHERE game_room_id = _game_room_id AND user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'PLAYER_NOT_IN_GAME';
  END IF;

  SELECT jsonb_build_object(
    'server_seq', server_seq,
    'state_version', state_version,
    'state_hash', state_hash,
    'players_data', players_data,
    'deck', deck,
    'discard_pile', discard_pile,
    'current_player', current_player,
    'game_phase', game_phase,
    'turn_started_at', turn_started_at,
    'updated_at', updated_at
  ) INTO _result
  FROM game_states
  WHERE game_room_id = _game_room_id;

  IF _result IS NULL THEN
    RAISE EXCEPTION 'GAME_NOT_FOUND';
  END IF;

  RETURN _result;
END;
$$;