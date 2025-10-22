-- ============================================================================
-- AUTHORITATIVE START FLOW RPC
-- ============================================================================
-- Creates initial game state server-side with proper sequencing
-- Idempotent: returns existing state if already initialized

CREATE OR REPLACE FUNCTION public.start_game_v2(
  _game_room_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  _room RECORD;
  _player RECORD;
  _initial_deck JSONB;
  _players_data JSONB := '[]'::jsonb;
  _existing_state RECORD;
  _state_hash TEXT;
  _player_hand JSONB;
  _card_idx INT;
  _val INT;
  _i INT;
BEGIN
  -- Verify caller is host
  SELECT * INTO _room FROM game_rooms WHERE id = _game_room_id;
  
  IF _room IS NULL THEN
    RAISE EXCEPTION 'ROOM_NOT_FOUND';
  END IF;
  
  IF _room.host_user_id != auth.uid() THEN
    RAISE EXCEPTION 'ONLY_HOST_CAN_START';
  END IF;
  
  -- Check if already started (idempotency)
  SELECT * INTO _existing_state FROM game_states WHERE game_room_id = _game_room_id;
  
  IF _existing_state IS NOT NULL THEN
    -- Already initialized, return existing state
    RETURN jsonb_build_object(
      'success', true,
      'already_started', true,
      'server_seq', _existing_state.server_seq,
      'state_version', _existing_state.state_version,
      'state_hash', _existing_state.state_hash,
      'game_phase', _existing_state.game_phase,
      'setup_stage', _existing_state.setup_stage
    );
  END IF;
  
  -- Generate deck (8 sets of 0-12 + -5)
  _initial_deck := '[]'::jsonb;
  FOR _i IN 1..8 LOOP
    FOR _val IN 0..12 LOOP
      _initial_deck := _initial_deck || jsonb_build_array(
        jsonb_build_object('value', _val, 'revealed', false)
      );
    END LOOP;
    -- Add -5 (Hole-in-One)
    _initial_deck := _initial_deck || jsonb_build_array(
      jsonb_build_object('value', -5, 'revealed', false)
    );
  END LOOP;
  
  -- Deal 8 cards to each player
  FOR _player IN 
    SELECT user_id, player_position 
    FROM game_players 
    WHERE game_room_id = _game_room_id 
    ORDER BY player_position
  LOOP
    _player_hand := '[]'::jsonb;
    FOR _card_idx IN 1..8 LOOP
      _player_hand := _player_hand || jsonb_build_array(
        jsonb_build_object('value', (random() * 12)::int, 'revealed', false)
      );
    END LOOP;
    
    _players_data := _players_data || jsonb_build_array(
      jsonb_build_object(
        'player_id', _player.user_id,
        'position', _player.player_position,
        'cards', _player_hand,
        'score', 0,
        'cards_flipped_count', 0
      )
    );
  END LOOP;
  
  -- Compute initial hash
  _state_hash := compute_game_state_hash(
    _players_data,
    _initial_deck,
    '[]'::jsonb,
    1,
    'setup'
  );
  
  -- Insert initial game state
  INSERT INTO game_states (
    game_room_id,
    players_data,
    deck,
    discard_pile,
    current_player,
    game_phase,
    setup_stage,
    server_seq,
    state_version,
    state_hash,
    turn_started_at
  ) VALUES (
    _game_room_id,
    _players_data,
    _initial_deck,
    '[]'::jsonb,
    1,
    'setup',
    'P1_FLIPS',
    1,
    1,
    _state_hash,
    NOW()
  );
  
  -- Update room status to active
  UPDATE game_rooms
  SET status = 'active',
      updated_at = NOW()
  WHERE id = _game_room_id;
  
  -- Return success
  RETURN jsonb_build_object(
    'success', true,
    'server_seq', 1,
    'state_version', 1,
    'state_hash', _state_hash,
    'game_phase', 'setup',
    'setup_stage', 'P1_FLIPS'
  );
END;
$$;

-- Enable realtime for game_states if not already
ALTER TABLE game_states REPLICA IDENTITY FULL;

-- Add publication if not already present
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND schemaname = 'public' 
    AND tablename = 'game_states'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE game_states;
  END IF;
END $$;