import { useEffect, useRef, useState } from 'react';
import { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface UseRealtimeConnectionProps {
  channelName: string;
  onReconnect?: () => void;
}

/**
 * Hook to manage Supabase Realtime connection with automatic reconnection
 */
export const useRealtimeConnection = ({ 
  channelName, 
  onReconnect 
}: UseRealtimeConnectionProps) => {
  const [isConnected, setIsConnected] = useState(false);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const { toast } = useToast();
  const maxReconnectAttempts = 5;

  useEffect(() => {
    let reconnectTimeout: NodeJS.Timeout;

    const connect = () => {
      const channel = supabase.channel(channelName);
      channelRef.current = channel;

      channel.subscribe((status) => {
        console.log(`Realtime connection status: ${status}`);
        
        if (status === 'SUBSCRIBED') {
          setIsConnected(true);
          setReconnectAttempts(0);
          console.log(`✅ Connected to channel: ${channelName}`);
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setIsConnected(false);
          
          if (reconnectAttempts < maxReconnectAttempts) {
            const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000);
            console.log(`⚠️ Connection error. Reconnecting in ${delay}ms...`);
            
            reconnectTimeout = setTimeout(() => {
              setReconnectAttempts(prev => prev + 1);
              connect();
            }, delay);
          } else {
            toast({
              variant: 'destructive',
              title: 'Connection Lost',
              description: 'Unable to maintain realtime connection. Please refresh the page.',
            });
          }
        } else if (status === 'CLOSED') {
          setIsConnected(false);
          console.log(`🔌 Channel closed: ${channelName}`);
        }
      });
    };

    connect();

    // Handle page visibility change
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !isConnected) {
        console.log('📱 Page visible, checking connection...');
        if (channelRef.current) {
          channelRef.current.unsubscribe();
        }
        setReconnectAttempts(0);
        connect();
        onReconnect?.();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearTimeout(reconnectTimeout);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [channelName, onReconnect, reconnectAttempts]);

  return { 
    isConnected, 
    channel: channelRef.current,
    reconnectAttempts 
  };
};
