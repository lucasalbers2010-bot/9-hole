-- Allow -5 card values and ensure realtime reliability + join code trigger

-- 1) Update validate_cards to accept -5 as a valid value
CREATE OR REPLACE FUNCTION public.validate_cards(_cards jsonb)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SET search_path TO 'public'
AS $function$
BEGIN
  -- Check all cards have valid values (0-12 or -5 for Hole-in-One)
  RETURN NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(_cards) AS card
    WHERE (
      (card->>'value') IS NULL OR
      (
        (card->>'value')::int NOT BETWEEN 0 AND 12
        AND (card->>'value')::int != -5
      )
    )
  );
END;
$function$;

-- 2) Ensure realtime change payloads are complete and enabled
DO $$
BEGIN
  -- REPLICA IDENTITY FULL for complete row images
  IF NOT EXISTS (
    SELECT 1 FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_class i ON i.oid = c.reltoastrelid
    WHERE n.nspname = 'public' AND c.relname = 'game_states'
  ) THEN
    -- No-op: table existence check is implicit; proceed
    NULL;
  END IF;

  EXECUTE 'ALTER TABLE public.game_states REPLICA IDENTITY FULL';
  EXECUTE 'ALTER TABLE public.game_rooms REPLICA IDENTITY FULL';

  -- Add tables to supabase_realtime publication if not already present
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'game_states'
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.game_states';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'game_rooms'
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.game_rooms';
  END IF;
END $$;

-- 3) Ensure join code is auto-set on insert
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'tr_set_join_code'
  ) THEN
    CREATE TRIGGER tr_set_join_code
    BEFORE INSERT ON public.game_rooms
    FOR EACH ROW
    EXECUTE FUNCTION public.set_join_code();
  END IF;
END $$;