import { useEffect, useRef, useState, useCallback } from 'react';
import { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

// Backward compatibility - export original simple version
export { useRealtimeConnection as useRealtimeConnectionOriginal } from './useRealtimeConnection.original';

export type ConnectionState = 'connected' | 'connecting' | 'disconnected' | 'error';

interface UseRealtimeConnectionOptions {
  channelName: string;
  onMessage?: (payload: any) => void;
  onPresenceSync?: (state: any) => void;
  enablePresence?: boolean;
  autoReconnect?: boolean;
  maxRetries?: number;
  retryDelay?: number;
  onReconnect?: () => void;
}

interface RealtimeConnectionStatus {
  state: ConnectionState;
  channel: RealtimeChannel | null;
  reconnect: () => void;
  disconnect: () => void;
  send: (event: string, payload: any) => void;
  isConnected: boolean;
}

/**
 * Enhanced WebSocket connection hook with automatic reconnection
 * Implements exponential backoff and connection state monitoring
 */
export const useEnhancedRealtimeConnection = ({
  channelName,
  onMessage,
  onPresenceSync,
  enablePresence = false,
  autoReconnect = true,
  maxRetries = 5,
  retryDelay = 1000,
  onReconnect,
}: UseRealtimeConnectionOptions): RealtimeConnectionStatus => {
  const [state, setState] = useState<ConnectionState>('connecting');
  const channelRef = useRef<RealtimeChannel | null>(null);
  const retryCountRef = useRef(0);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();
  const { toast } = useToast();

  const disconnect = useCallback(() => {
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    setState('disconnected');
  }, []);

  const connect = useCallback(() => {
    // Clean up existing channel
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
    }

    setState('connecting');

    // Create new channel
    const channel = supabase.channel(channelName, {
      config: {
        broadcast: { self: true },
        presence: { key: channelName },
      },
    });

    // Set up message handler
    if (onMessage) {
      channel.on('broadcast', { event: '*' }, (payload) => {
        onMessage(payload);
      });
    }

    // Set up presence tracking
    if (enablePresence && onPresenceSync) {
      channel.on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        onPresenceSync(state);
      });
    }

    // Subscribe with connection status tracking
    channel
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setState('connected');
          const hadRetries = retryCountRef.current > 0;
          retryCountRef.current = 0; // Reset retry count on success
          
          if (hadRetries) {
            toast({
              title: 'Reconnected',
              description: 'Connection restored successfully',
            });
            onReconnect?.();
          }
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setState('error');
          
          // Attempt reconnection with exponential backoff
          if (autoReconnect && retryCountRef.current < maxRetries) {
            const delay = retryDelay * Math.pow(2, retryCountRef.current);
            retryCountRef.current++;
            
            toast({
              title: 'Connection Lost',
              description: `Reconnecting in ${delay / 1000}s... (Attempt ${retryCountRef.current}/${maxRetries})`,
            });

            reconnectTimeoutRef.current = setTimeout(() => {
              connect();
            }, delay);
          } else if (retryCountRef.current >= maxRetries) {
            toast({
              variant: 'destructive',
              title: 'Connection Failed',
              description: 'Unable to establish connection. Please refresh the page.',
            });
          }
        } else if (status === 'CLOSED') {
          setState('disconnected');
        }
      });

    channelRef.current = channel;
  }, [channelName, onMessage, onPresenceSync, enablePresence, autoReconnect, maxRetries, retryDelay, toast, onReconnect]);

  const reconnect = useCallback(() => {
    retryCountRef.current = 0;
    connect();
  }, [connect]);

  const send = useCallback((event: string, payload: any) => {
    if (channelRef.current && state === 'connected') {
      channelRef.current.send({
        type: 'broadcast',
        event,
        payload,
      });
    } else {
      console.warn('Cannot send message: channel not connected');
    }
  }, [state]);

  // Initial connection
  useEffect(() => {
    connect();

    // Cleanup on unmount
    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  // Monitor online/offline status
  useEffect(() => {
    const handleOnline = () => {
      if (state === 'disconnected' || state === 'error') {
        toast({
          title: 'Back Online',
          description: 'Reconnecting...',
        });
        reconnect();
      }
    };

    const handleOffline = () => {
      setState('disconnected');
      toast({
        variant: 'destructive',
        title: 'No Internet Connection',
        description: 'You are offline. Connection will resume when online.',
      });
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [state, reconnect, toast]);

  return {
    state,
    channel: channelRef.current,
    reconnect,
    disconnect,
    send,
    isConnected: state === 'connected',
  };
};
