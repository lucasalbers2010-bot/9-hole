-- Fix infinite recursion in RLS policies by using security definer functions

-- Create function to check if user is in a game room
CREATE OR REPLACE FUNCTION public.user_in_game_room(_game_room_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.game_players
    WHERE game_room_id = _game_room_id
      AND user_id = _user_id
  )
$$;

-- Create function to get user's game rooms
CREATE OR REPLACE FUNCTION public.user_game_rooms(_user_id uuid)
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT game_room_id
  FROM public.game_players
  WHERE user_id = _user_id
$$;

-- Drop existing problematic policies
DROP POLICY IF EXISTS "Users can view game rooms they're in" ON public.game_rooms;
DROP POLICY IF EXISTS "Users can view players in their games" ON public.game_players;

-- Recreate policies using security definer functions
CREATE POLICY "Users can view game rooms they're in" 
ON public.game_rooms
FOR SELECT
USING (id IN (SELECT public.user_game_rooms(auth.uid())));

CREATE POLICY "Users can view players in their games" 
ON public.game_players
FOR SELECT
USING (public.user_in_game_room(game_room_id, auth.uid()));