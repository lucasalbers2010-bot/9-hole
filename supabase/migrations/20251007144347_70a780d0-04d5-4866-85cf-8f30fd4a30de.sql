-- Add soft delete support to critical tables
-- This prevents accidental data loss and enables data recovery

-- Add deleted_at column to feedback table
ALTER TABLE public.feedback 
ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

-- Add deleted_at column to game_rooms table
ALTER TABLE public.game_rooms 
ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

-- Add deleted_at column to user_roles table
ALTER TABLE public.user_roles 
ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

-- Create indexes for soft delete queries
CREATE INDEX IF NOT EXISTS idx_feedback_deleted_at 
ON public.feedback(deleted_at) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_game_rooms_deleted_at 
ON public.game_rooms(deleted_at) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_user_roles_deleted_at 
ON public.user_roles(deleted_at) WHERE deleted_at IS NULL;

-- Update RLS policies to exclude soft-deleted records
-- Feedback policies
DROP POLICY IF EXISTS "Users can view their own feedback" ON public.feedback;
CREATE POLICY "Users can view their own feedback"
ON public.feedback
FOR SELECT
TO authenticated
USING (auth.uid() = user_id AND deleted_at IS NULL);

DROP POLICY IF EXISTS "Admins can view all feedback" ON public.feedback;
CREATE POLICY "Admins can view all feedback"
ON public.feedback
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role) AND deleted_at IS NULL);

-- Game rooms policies
DROP POLICY IF EXISTS "Hosts can view their own game rooms" ON public.game_rooms;
CREATE POLICY "Hosts can view their own game rooms"
ON public.game_rooms
FOR SELECT
TO authenticated
USING (auth.uid() = host_user_id AND deleted_at IS NULL);

DROP POLICY IF EXISTS "Users can view game rooms they're in" ON public.game_rooms;
CREATE POLICY "Users can view game rooms they're in"
ON public.game_rooms
FOR SELECT
TO authenticated
USING (id IN (SELECT user_game_rooms(auth.uid())) AND deleted_at IS NULL);

-- User roles policies
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
CREATE POLICY "Users can view their own roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id AND deleted_at IS NULL);

-- Create soft delete function
CREATE OR REPLACE FUNCTION public.soft_delete(_table_name text, _record_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  EXECUTE format(
    'UPDATE %I SET deleted_at = now() WHERE id = $1 AND deleted_at IS NULL',
    _table_name
  ) USING _record_id;
  
  RETURN FOUND;
END;
$$;

-- Create restore function for admins
CREATE OR REPLACE FUNCTION public.restore_deleted(_table_name text, _record_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only admins can restore
  IF NOT has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Only admins can restore deleted records';
  END IF;

  EXECUTE format(
    'UPDATE %I SET deleted_at = NULL WHERE id = $1 AND deleted_at IS NOT NULL',
    _table_name
  ) USING _record_id;
  
  RETURN FOUND;
END;
$$;