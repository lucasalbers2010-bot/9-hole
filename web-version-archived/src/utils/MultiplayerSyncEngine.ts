/**
 * Multiplayer Synchronization Engine
 * Client-side prediction with server reconciliation
 * Handles latency up to 300ms with seamless UX
 */

interface SyncEvent {
  id: string;
  type: string;
  payload: any;
  timestamp: number;
  playerId: string;
}

interface PendingAction {
  id: string;
  action: () => Promise<void>;
  optimisticUpdate: () => void;
  rollback: () => void;
  timestamp: number;
}

interface StateChecksum {
  hash: string;
  timestamp: number;
  gamePhase: string;
  currentPlayer: number;
}

export class MultiplayerSyncEngine {
  private eventQueue: SyncEvent[] = [];
  private pendingActions = new Map<string, PendingAction>();
  private lastChecksum: StateChecksum | null = null;
  private syncInterval: number | null = null;
  private reconciliationCallbacks = new Set<(state: any) => void>();
  
  private readonly SYNC_INTERVAL = 5000; // 5 seconds
  private readonly MAX_LATENCY = 300; // ms
  private readonly EVENT_TIMEOUT = 10000; // 10 seconds

  constructor() {
    this.startSyncMonitor();
  }

  /**
   * Add optimistic action with rollback capability
   */
  addOptimisticAction(
    id: string,
    action: () => Promise<void>,
    optimisticUpdate: () => void,
    rollback: () => void
  ): void {
    // Apply optimistic update immediately
    optimisticUpdate();

    this.pendingActions.set(id, {
      id,
      action,
      optimisticUpdate,
      rollback,
      timestamp: Date.now(),
    });

    // Execute actual action
    action()
      .then(() => {
        // Success - remove from pending
        this.pendingActions.delete(id);
      })
      .catch((error) => {
        console.error('Action failed, rolling back:', error);
        rollback();
        this.pendingActions.delete(id);
      });
  }

  /**
   * Queue event with timestamp for ordering
   */
  queueEvent(type: string, payload: any, playerId: string): void {
    const event: SyncEvent = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type,
      payload,
      timestamp: Date.now(),
      playerId,
    };

    this.eventQueue.push(event);
    this.processEventQueue();
  }

  /**
   * Process events in chronological order
   */
  private processEventQueue(): void {
    // Sort by timestamp
    this.eventQueue.sort((a, b) => a.timestamp - b.timestamp);

    // Remove events older than timeout
    const now = Date.now();
    this.eventQueue = this.eventQueue.filter(
      (event) => now - event.timestamp < this.EVENT_TIMEOUT
    );

    // Process events (extend as needed)
    this.eventQueue.forEach((event) => {
      console.log(`Processing event: ${event.type}`, event);
    });
  }

  /**
   * Generate state checksum for drift detection
   */
  generateChecksum(state: any): StateChecksum {
    const data = JSON.stringify({
      gamePhase: state.game_phase,
      currentPlayer: state.current_player,
      playersData: state.players_data,
    });

    // Simple hash function
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
      const char = data.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32-bit integer
    }

    return {
      hash: hash.toString(36),
      timestamp: Date.now(),
      gamePhase: state.game_phase,
      currentPlayer: state.current_player,
    };
  }

  /**
   * Validate state consistency
   */
  validateState(localState: any, serverState: any): boolean {
    const localChecksum = this.generateChecksum(localState);
    const serverChecksum = this.generateChecksum(serverState);

    if (localChecksum.hash !== serverChecksum.hash) {
      console.warn('State drift detected:', {
        local: localChecksum,
        server: serverChecksum,
      });
      
      // Trigger reconciliation
      this.reconciliationCallbacks.forEach((callback) => callback(serverState));
      return false;
    }

    this.lastChecksum = serverChecksum;
    return true;
  }

  /**
   * Subscribe to reconciliation events
   */
  onReconciliation(callback: (state: any) => void): () => void {
    this.reconciliationCallbacks.add(callback);
    return () => this.reconciliationCallbacks.delete(callback);
  }

  /**
   * Start periodic sync monitoring
   */
  private startSyncMonitor(): void {
    if (this.syncInterval) return;

    this.syncInterval = window.setInterval(() => {
      // Clean up old pending actions
      const now = Date.now();
      this.pendingActions.forEach((action, id) => {
        if (now - action.timestamp > this.EVENT_TIMEOUT) {
          console.warn(`Action timeout: ${id}`);
          action.rollback();
          this.pendingActions.delete(id);
        }
      });

      // Process event queue
      this.processEventQueue();
    }, this.SYNC_INTERVAL);
  }

  /**
   * Stop sync monitoring
   */
  destroy(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
    this.eventQueue = [];
    this.pendingActions.clear();
    this.reconciliationCallbacks.clear();
  }

  /**
   * Get sync statistics
   */
  getStats(): {
    pendingActions: number;
    queuedEvents: number;
    lastChecksum: StateChecksum | null;
  } {
    return {
      pendingActions: this.pendingActions.size,
      queuedEvents: this.eventQueue.length,
      lastChecksum: this.lastChecksum,
    };
  }
}
