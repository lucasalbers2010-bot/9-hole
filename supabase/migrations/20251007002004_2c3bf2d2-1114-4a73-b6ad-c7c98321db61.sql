-- Enable leaked password protection for enhanced security
-- Update auth configuration to enable password strength checks

-- Note: This setting is controlled through Supabase dashboard
-- Authentication -> Password Protection settings
-- Enable "Leaked Password Protection" to prevent users from using compromised passwords

-- Additional security enhancements
-- Add constraint to ensure display names are not empty
ALTER TABLE public.users 
ADD CONSTRAINT display_name_not_empty CHECK (
  display_name IS NULL OR length(trim(display_name)) > 0
);

-- Add index for email lookups (case-insensitive)
CREATE INDEX IF NOT EXISTS idx_users_email_lower ON public.users(lower(email));