-- Allow hosts to view their own game rooms so INSERT ... RETURNING works
CREATE POLICY "Hosts can view their own game rooms"
ON public.game_rooms
FOR SELECT
TO authenticated
USING (auth.uid() = host_user_id);