-- Add seed test data function for easy testing
CREATE OR REPLACE FUNCTION public.seed_test_data()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  open_code TEXT;
  active_code TEXT;
  open_room_id UUID;
  active_room_id UUID;
  current_user_id UUID;
BEGIN
  current_user_id := auth.uid();
  
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Must be authenticated to seed test data';
  END IF;
  
  -- Generate codes
  open_code := public.generate_join_code();
  active_code := public.generate_join_code();
  
  -- Create open lobby (waiting status)
  INSERT INTO public.game_rooms (
    host_user_id,
    join_code,
    max_players,
    total_rounds,
    status,
    expires_at
  ) VALUES (
    current_user_id,
    open_code,
    6,
    9,
    'waiting',
    now() + INTERVAL '24 hours'
  ) RETURNING id INTO open_room_id;
  
  -- Add host as player in open lobby
  INSERT INTO public.game_players (
    game_room_id,
    user_id,
    player_position,
    is_ready
  ) VALUES (
    open_room_id,
    current_user_id,
    1,
    true
  );
  
  -- Create active lobby (in progress)
  INSERT INTO public.game_rooms (
    host_user_id,
    join_code,
    max_players,
    total_rounds,
    status,
    expires_at
  ) VALUES (
    current_user_id,
    active_code,
    6,
    9,
    'active',
    now() + INTERVAL '24 hours'
  ) RETURNING id INTO active_room_id;
  
  -- Add host as player in active lobby
  INSERT INTO public.game_players (
    game_room_id,
    user_id,
    player_position,
    is_ready
  ) VALUES (
    active_room_id,
    current_user_id,
    1,
    true
  );
  
  -- Create basic game state for active lobby
  INSERT INTO public.game_states (
    game_room_id,
    players_data,
    deck,
    discard_pile,
    current_player,
    game_phase,
    turn_started_at
  ) VALUES (
    active_room_id,
    jsonb_build_array(
      jsonb_build_object(
        'player_id', current_user_id,
        'position', 1,
        'score', 0,
        'cards', jsonb_build_array(
          jsonb_build_object('value', 5, 'revealed', true),
          jsonb_build_object('value', 3, 'revealed', true),
          jsonb_build_object('value', 7, 'revealed', false),
          jsonb_build_object('value', 2, 'revealed', false),
          jsonb_build_object('value', 9, 'revealed', false),
          jsonb_build_object('value', 1, 'revealed', false),
          jsonb_build_object('value', 4, 'revealed', false),
          jsonb_build_object('value', 6, 'revealed', false)
        )
      )
    ),
    '[]'::jsonb,
    jsonb_build_array(jsonb_build_object('value', 8, 'revealed', true)),
    1,
    'playing',
    now()
  );
  
  RETURN jsonb_build_object(
    'success', true,
    'open_lobby', jsonb_build_object(
      'code', open_code,
      'room_id', open_room_id
    ),
    'active_lobby', jsonb_build_object(
      'code', active_code,
      'room_id', active_room_id
    )
  );
END;
$$;