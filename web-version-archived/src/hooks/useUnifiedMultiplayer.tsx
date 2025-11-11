/**
 * Unified Multiplayer Hook
 * 
 * Apple-grade React integration for multiplayer games
 * Single hook for all multiplayer needs
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { 
  UnifiedMultiplayerEngine,
  GameState,
  PlayerPresence,
  ActionResult,
} from '@/utils/UnifiedMultiplayerEngine';
import { useToast } from '@/hooks/use-toast';

interface UseUnifiedMultiplayerOptions {
  gameId: string;
  userId?: string;
  playerPosition?: number;
  onGameEnd?: () => void;
}

export const useUnifiedMultiplayer = ({
  gameId,
  userId,
  playerPosition,
  onGameEnd,
}: UseUnifiedMultiplayerOptions) => {
  const { toast } = useToast();
  
  // Engine instance
  const engineRef = useRef<UnifiedMultiplayerEngine | null>(null);
  const lastErrorToastRef = useRef<number>(0);
  
  // State
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [presence, setPresence] = useState<Record<string, PlayerPresence>>({});
  const [isReady, setIsReady] = useState(false);
  const [readinessFlags, setReadinessFlags] = useState({
    channelConnected: false,
    stateLoaded: false,
    presenceEstablished: false,
    isMyTurn: false,
  });
  const [connectionReady, setConnectionReady] = useState(false);
  const [engineInteractive, setEngineInteractive] = useState(false);
  const [connectionQuality, setConnectionQuality] = useState<'excellent' | 'good' | 'poor' | 'disconnected'>('disconnected');
  const [isConnecting, setIsConnecting] = useState(true);

  /**
   * Initialize engine and connect
   */
  useEffect(() => {
    console.log('[useUnifiedMultiplayer] Initializing', { gameId, userId, playerPosition });
    
    if (!userId || !playerPosition) {
      // Wait until we know who we are and our seat
      setIsConnecting(true);
      return;
    }
    
    const engine = new UnifiedMultiplayerEngine(gameId, userId);
    engineRef.current = engine;

    // Register callbacks
    engine.onUpdate((state) => {
      setGameState(state);
      
      // Check for game end
      if (state.game_phase === 'finished' && onGameEnd) {
        onGameEnd();
      }
    });

    engine.onPresenceChange((presence) => {
      setPresence(presence);
    });

    engine.onReadinessChange((ready, flags) => {
      // Ready from engine = connection-level readiness (no turn requirement)
      setIsReady(ready);
      setReadinessFlags(flags);

      const gates = flags.channelConnected && flags.stateLoaded && flags.presenceEstablished;
      setConnectionReady(gates);
    });

    engine.onErrorOccurred((error) => {
      console.error('[useUnifiedMultiplayer] Engine error', error);
      
      // Only show user-facing errors at most every 10s and ignore benign turn errors
      const now = Date.now();
      if (!error.message.includes('Not your turn') && now - lastErrorToastRef.current > 10000) {
        lastErrorToastRef.current = now;
        toast({
          variant: 'destructive',
          title: 'Connection Issue',
          description: 'Attempting to recover...',
        });
      }
    });

    // Connect to game
    engine.connect(playerPosition)
      .then(() => {
        console.log('[useUnifiedMultiplayer] Connected successfully');
        setIsConnecting(false);
        
        toast({
          title: 'Connected',
          description: 'Game is ready!',
        });
      })
      .catch((error) => {
        console.error('[useUnifiedMultiplayer] Connection failed', error);
        setIsConnecting(false);
        
        toast({
          variant: 'destructive',
          title: 'Connection Failed',
          description: 'Unable to join game. Please refresh.',
        });
      });

    // Update connection quality periodically
    const qualityInterval = setInterval(() => {
      if (engine) {
        setConnectionQuality(engine.getConnectionQuality());
      }
    }, 2000);

    // Cleanup on unmount
    return () => {
      clearInterval(qualityInterval);
      engine.disconnect();
      engineRef.current = null;
    };
  }, [gameId, userId, playerPosition, onGameEnd, toast]);

  // Stabilize interactive controls after 400ms of healthy gates (prevents flapping)
  useEffect(() => {
    let t: any;
    if (connectionReady && readinessFlags.isMyTurn) {
      t = setTimeout(() => setEngineInteractive(true), 400);
    } else {
      setEngineInteractive(false);
    }
    return () => t && clearTimeout(t);
  }, [connectionReady, readinessFlags.isMyTurn]);

  /**
   * Submit action with optimistic update
   */
  const submitAction = useCallback(
    async (
      actionType: string,
      optimisticUpdate: () => void,
      rollback: () => void,
      payload: {
        players_data?: any[];
        deck?: any[];
        discard_pile?: any[];
        current_player?: number;
        game_phase?: string;
        card_index?: number;
      }
    ): Promise<ActionResult> => {
      if (!engineRef.current) {
        return {
          success: false,
          error: 'Engine not initialized',
        };
      }

      return engineRef.current.submitAction(
        actionType,
        optimisticUpdate,
        rollback,
        payload
      );
    },
    []
  );

  /**
   * Get current game state
   */
  const getCurrentState = useCallback(() => {
    return engineRef.current?.getState() || null;
  }, []);

  /**
   * Get specific player data
   */
  const getPlayerData = useCallback((position: number) => {
    const state = engineRef.current?.getState();
    if (!state) return null;
    
    return state.players_data.find(p => p.position === position) || null;
  }, []);

  /**
   * Get my player data
   */
  const getMyPlayerData = useCallback(() => {
    return getPlayerData(playerPosition);
  }, [playerPosition, getPlayerData]);

  /**
   * Check if it's my turn
   */
  const isMyTurn = useCallback(() => {
    return readinessFlags.isMyTurn;
  }, [readinessFlags.isMyTurn]);

  /**
   * Get connected players count
   */
  const getConnectedPlayersCount = useCallback(() => {
    return Object.values(presence).filter(p => p.online).length;
  }, [presence]);

  /**
   * Check if all players are online
   */
  const areAllPlayersOnline = useCallback(() => {
    const state = engineRef.current?.getState();
    if (!state) return false;
    
    const totalPlayers = state.players_data.length;
    const onlinePlayers = getConnectedPlayersCount();
    
    return onlinePlayers === totalPlayers;
  }, [getConnectedPlayersCount]);

  /**
   * Force resync with server snapshot
   */
  const forceResync = useCallback(async () => {
    if (!engineRef.current) return;
    
    try {
      await engineRef.current.requestSnapshot();
    } catch (error) {
      console.error('[useUnifiedMultiplayer] Force resync failed', error);
    }
  }, []);

  return {
    // State
    gameState,
    presence,
    connectionQuality,
    isReady, // connection-level readiness (no turn requirement)
    readinessFlags,
    connectionReady,
    engineInteractive,
    isConnecting,
    
    // Actions
    submitAction,
    getCurrentState,
    getPlayerData,
    getMyPlayerData,
    isMyTurn,
    forceResync,
    
    // Presence info
    getConnectedPlayersCount,
    areAllPlayersOnline,
  };
};
