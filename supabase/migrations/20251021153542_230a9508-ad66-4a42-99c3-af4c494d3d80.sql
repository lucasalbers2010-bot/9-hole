-- Add join code functionality and soft delete support
-- Add join_code column with unique constraint
ALTER TABLE public.game_rooms 
ADD COLUMN IF NOT EXISTS join_code TEXT UNIQUE;

-- Create function to generate 5-digit join codes
CREATE OR REPLACE FUNCTION public.generate_join_code()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  code TEXT;
  exists BOOLEAN;
  attempts INT := 0;
BEGIN
  LOOP
    -- Generate 5-digit code with leading zeros
    code := LPAD(FLOOR(RANDOM() * 100000)::TEXT, 5, '0');
    
    -- Check if code exists in active lobbies
    SELECT EXISTS(
      SELECT 1 FROM public.game_rooms 
      WHERE join_code = code 
        AND deleted_at IS NULL 
        AND status NOT IN ('archived', 'finished')
        AND expires_at > now()
    ) INTO exists;
    
    EXIT WHEN NOT exists OR attempts > 100;
    attempts := attempts + 1;
  END LOOP;
  
  IF attempts > 100 THEN
    RAISE EXCEPTION 'Unable to generate unique join code';
  END IF;
  
  RETURN code;
END;
$$;

-- Trigger to auto-generate join code on insert
CREATE OR REPLACE FUNCTION public.set_join_code()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.join_code IS NULL THEN
    NEW.join_code := public.generate_join_code();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_join_code_trigger ON public.game_rooms;
CREATE TRIGGER set_join_code_trigger
BEFORE INSERT ON public.game_rooms
FOR EACH ROW
EXECUTE FUNCTION public.set_join_code();

-- Function to regenerate join code (for host)
CREATE OR REPLACE FUNCTION public.regenerate_join_code(_room_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_code TEXT;
  room_host UUID;
BEGIN
  -- Check ownership
  SELECT host_user_id INTO room_host
  FROM public.game_rooms
  WHERE id = _room_id AND deleted_at IS NULL;
  
  IF room_host != auth.uid() THEN
    RAISE EXCEPTION 'Only the lobby owner can regenerate code';
  END IF;
  
  -- Generate new code
  new_code := public.generate_join_code();
  
  -- Update room with new code and extended expiration
  UPDATE public.game_rooms
  SET join_code = new_code,
      expires_at = now() + INTERVAL '24 hours',
      updated_at = now()
  WHERE id = _room_id;
  
  RETURN new_code;
END;
$$;

-- Function to soft delete/archive a game room
CREATE OR REPLACE FUNCTION public.archive_game_room(_room_id UUID, _force BOOLEAN DEFAULT false)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  room_status TEXT;
  room_host UUID;
BEGIN
  -- Get room info
  SELECT status, host_user_id INTO room_status, room_host
  FROM public.game_rooms
  WHERE id = _room_id AND deleted_at IS NULL;
  
  -- Check ownership
  IF room_host != auth.uid() THEN
    RAISE EXCEPTION 'Only the lobby owner can delete this game';
  END IF;
  
  -- Delete the room (soft delete)
  UPDATE public.game_rooms
  SET deleted_at = now(),
      updated_at = now()
  WHERE id = _room_id;
  
  RETURN true;
END;
$$;

-- Function to cleanup expired lobbies (run periodically)
CREATE OR REPLACE FUNCTION public.cleanup_expired_lobbies()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Archive expired lobbies
  UPDATE public.game_rooms
  SET status = 'archived',
      deleted_at = now()
  WHERE deleted_at IS NULL
    AND status NOT IN ('archived', 'finished')
    AND expires_at < now();
    
  -- Archive empty waiting lobbies older than 1 hour
  UPDATE public.game_rooms gr
  SET status = 'archived',
      deleted_at = now()
  WHERE gr.deleted_at IS NULL
    AND gr.status = 'waiting'
    AND gr.created_at < now() - INTERVAL '1 hour'
    AND NOT EXISTS (
      SELECT 1 FROM public.game_players gp 
      WHERE gp.game_room_id = gr.id
    );
END;
$$;

-- Function to join game by code (secure)
CREATE OR REPLACE FUNCTION public.join_game_by_code(_join_code TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  room RECORD;
  max_players INT;
  pos INT := 1;
  existing_player_id UUID;
BEGIN
  -- Find room regardless of RLS
  SELECT * INTO room
  FROM public.game_rooms
  WHERE join_code = _join_code
    AND deleted_at IS NULL
    AND (expires_at IS NULL OR expires_at > now());

  IF room IS NULL THEN
    RAISE EXCEPTION 'LOBBY_NOT_FOUND_OR_EXPIRED';
  END IF;

  -- Only allow waiting or active
  IF room.status NOT IN ('waiting', 'active') THEN
    RAISE EXCEPTION 'LOBBY_NOT_OPEN';
  END IF;

  -- Cap players at 6
  max_players := LEAST(COALESCE(room.max_players, 2), 6);

  -- Check if already in game → idempotent success
  SELECT id INTO existing_player_id
  FROM public.game_players
  WHERE game_room_id = room.id AND user_id = auth.uid();

  IF existing_player_id IS NOT NULL THEN
    -- Already joined, return success
    RETURN room.id;
  END IF;

  -- Lock current players to prevent race conditions
  PERFORM 1 FROM public.game_players WHERE game_room_id = room.id FOR UPDATE;

  -- Check if full
  IF (SELECT COUNT(*) FROM public.game_players WHERE game_room_id = room.id) >= max_players THEN
    RAISE EXCEPTION 'LOBBY_FULL';
  END IF;

  -- Find next available position 1..max_players
  pos := 1;
  WHILE pos <= max_players LOOP
    EXIT WHEN NOT EXISTS (
      SELECT 1 FROM public.game_players 
      WHERE game_room_id = room.id AND player_position = pos
    );
    pos := pos + 1;
  END LOOP;

  -- Insert player
  INSERT INTO public.game_players (game_room_id, user_id, player_position, is_ready)
  VALUES (room.id, auth.uid(), pos, true);

  -- If lobby just became full, set active
  IF room.status = 'waiting' AND 
     (SELECT COUNT(*) FROM public.game_players WHERE game_room_id = room.id) >= max_players THEN
    UPDATE public.game_rooms SET status = 'active', updated_at = now()
    WHERE id = room.id;
  END IF;

  RETURN room.id;
END;
$$;