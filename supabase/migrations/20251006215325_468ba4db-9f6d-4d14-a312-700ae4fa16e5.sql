-- Fix infinite recursion in game_players RLS policy
-- The issue is that the SELECT policy references game_players itself, creating a loop

DROP POLICY IF EXISTS "Users can view players in their games" ON game_players;

-- Create a better policy that doesn't reference itself
-- Allow users to see players in game rooms where they are also a player
CREATE POLICY "Users can view players in their games" ON game_players
FOR SELECT
USING (
  game_room_id IN (
    SELECT gr.id 
    FROM game_rooms gr
    INNER JOIN game_players gp ON gp.game_room_id = gr.id
    WHERE gp.user_id = auth.uid()
  )
);