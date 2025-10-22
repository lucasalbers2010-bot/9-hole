import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

/**
 * Secure admin authentication hook
 * Verifies admin status server-side using RLS policies
 * Implements automatic session refresh and security monitoring
 */
export const useSecureAdmin = () => {
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    let mounted = true;
    let sessionCheckInterval: NodeJS.Timeout;

    const checkAdminStatus = async () => {
      try {
        // Get current session
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) throw sessionError;
        
        if (!session?.user) {
          if (mounted) {
            navigate('/auth', { replace: true });
          }
          return;
        }

        setUserId(session.user.id);

        // Server-side admin verification using RLS
        const { data, error } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', session.user.id)
          .eq('role', 'admin')
          .maybeSingle();

        if (error) {
          console.error('Admin verification error:', error);
          throw new Error('Failed to verify admin status');
        }

        if (!data && mounted) {
          toast({
            variant: 'destructive',
            title: 'Access Denied',
            description: 'Admin privileges required',
          });
          navigate('/home', { replace: true });
          return;
        }

        if (mounted) {
          setIsAdmin(!!data);
          
          // Log admin access (fire and forget)
          if (data) {
            void supabase.rpc('log_admin_action', {
              _action: 'admin_panel_access',
              _resource_type: 'admin_panel'
            });
          }
        }
      } catch (error: any) {
        console.error('Admin check error:', error);
        if (mounted) {
          toast({
            variant: 'destructive',
            title: 'Security Error',
            description: 'Unable to verify credentials',
          });
          navigate('/home', { replace: true });
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    // Initial check
    checkAdminStatus();

    // Periodic session validation (every 5 minutes)
    sessionCheckInterval = setInterval(() => {
      checkAdminStatus();
    }, 5 * 60 * 1000);

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session) {
        if (mounted) {
          navigate('/auth', { replace: true });
        }
      }
    });

    return () => {
      mounted = false;
      clearInterval(sessionCheckInterval);
      subscription.unsubscribe();
    };
  }, [navigate, toast]);

  return { isAdmin, loading, userId };
};
