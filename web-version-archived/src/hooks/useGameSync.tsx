import { useEffect, useRef, useState } from 'react';
import { MultiplayerSyncEngine } from '@/utils/MultiplayerSyncEngine';

/**
 * Hook for multiplayer game synchronization
 * Provides optimistic updates with server reconciliation
 */
export const useGameSync = (gameId: string | undefined) => {
  const syncEngineRef = useRef<MultiplayerSyncEngine | null>(null);
  const [syncStats, setSyncStats] = useState({
    pendingActions: 0,
    queuedEvents: 0,
  });

  useEffect(() => {
    if (!gameId) return;

    // Initialize sync engine
    syncEngineRef.current = new MultiplayerSyncEngine();

    // Subscribe to reconciliation events
    const unsubscribe = syncEngineRef.current.onReconciliation((serverState) => {
      console.log('Reconciling with server state:', serverState);
      // Force update with server state
      window.dispatchEvent(
        new CustomEvent('game-reconciliation', { detail: serverState })
      );
    });

    // Update stats periodically
    const statsInterval = setInterval(() => {
      if (syncEngineRef.current) {
        const stats = syncEngineRef.current.getStats();
        setSyncStats({
          pendingActions: stats.pendingActions,
          queuedEvents: stats.queuedEvents,
        });
      }
    }, 1000);

    return () => {
      unsubscribe();
      clearInterval(statsInterval);
      syncEngineRef.current?.destroy();
    };
  }, [gameId]);

  /**
   * Execute action with optimistic update
   */
  const executeOptimisticAction = (
    actionId: string,
    serverAction: () => Promise<void>,
    optimisticUpdate: () => void,
    rollback: () => void
  ) => {
    if (!syncEngineRef.current) {
      console.warn('Sync engine not initialized');
      return;
    }

    syncEngineRef.current.addOptimisticAction(
      actionId,
      serverAction,
      optimisticUpdate,
      rollback
    );
  };

  /**
   * Validate state consistency
   */
  const validateState = (localState: any, serverState: any): boolean => {
    if (!syncEngineRef.current) return true;
    return syncEngineRef.current.validateState(localState, serverState);
  };

  /**
   * Queue event for processing
   */
  const queueEvent = (type: string, payload: any, playerId: string) => {
    if (!syncEngineRef.current) return;
    syncEngineRef.current.queueEvent(type, payload, playerId);
  };

  return {
    executeOptimisticAction,
    validateState,
    queueEvent,
    syncStats,
  };
};
