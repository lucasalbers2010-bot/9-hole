/**
 * Game State Machine - Authoritative game flow control
 * Ensures deterministic, predictable game state transitions
 */

export type GamePhase = 'setup' | 'initial_flip' | 'playing' | 'ai_turn' | 'round_end' | 'game_end';
export type Player = 'player' | 'ai';

export interface GameCard {
  value: number;
  revealed: boolean;
  animating?: 'flip' | 'move' | 'draw' | null;
}

export interface GameState {
  phase: GamePhase;
  currentPlayer: Player;
  playerCards: GameCard[];
  aiCards: GameCard[];
  deck: GameCard[];
  discardPile: GameCard[];
  drawnCard: GameCard | null;
  selectedCardIndex: number | null;
  cardsFlippedCount: number;
  currentRound: number;
  totalRounds: number;
  playerRoundsWon: number;
  aiRoundsWon: number;
  playerScore: number;
  aiScore: number;
}

type StateTransition = {
  from: GamePhase[];
  to: GamePhase;
  condition?: (state: GameState) => boolean;
  action?: (state: GameState) => Partial<GameState>;
};

export class GameStateMachine {
  private state: GameState;
  private listeners = new Set<(state: GameState) => void>();
  private pendingActions: (() => void)[] = [];
  private isProcessing = false;

  constructor(initialState: GameState) {
    this.state = { ...initialState };
  }

  /**
   * Get current immutable state snapshot
   */
  getState(): Readonly<GameState> {
    return { ...this.state };
  }

  /**
   * Subscribe to state changes
   */
  subscribe(listener: (state: GameState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * Update state with validation
   */
  updateState(updates: Partial<GameState>): void {
    const newState = { ...this.state, ...updates };
    
    // Validate state integrity
    if (!this.validateState(newState)) {
      console.error('Invalid state transition attempted:', updates);
      return;
    }

    this.state = newState;
    this.notifyListeners();
  }

  /**
   * Transition to new phase with validation
   */
  transition(toPhase: GamePhase, updates: Partial<GameState> = {}): boolean {
    const validTransitions: Record<GamePhase, GamePhase[]> = {
      'setup': ['initial_flip'],
      'initial_flip': ['playing'],
      'playing': ['ai_turn', 'round_end'],
      'ai_turn': ['playing', 'round_end'],
      'round_end': ['setup', 'game_end'],
      'game_end': ['setup'],
    };

    const allowed = validTransitions[this.state.phase];
    if (!allowed?.includes(toPhase)) {
      console.warn(`Invalid transition: ${this.state.phase} → ${toPhase}`);
      return false;
    }

    this.updateState({ ...updates, phase: toPhase });
    return true;
  }

  /**
   * Queue action for sequential processing
   */
  queueAction(action: () => void): void {
    this.pendingActions.push(action);
    this.processQueue();
  }

  /**
   * Process action queue sequentially
   */
  private async processQueue(): Promise<void> {
    if (this.isProcessing || this.pendingActions.length === 0) return;

    this.isProcessing = true;
    
    while (this.pendingActions.length > 0) {
      const action = this.pendingActions.shift();
      if (action) {
        try {
          await action();
        } catch (error) {
          console.error('Error processing action:', error);
        }
      }
    }

    this.isProcessing = false;
  }

  /**
   * Clear all pending actions (for state reset)
   */
  clearQueue(): void {
    this.pendingActions = [];
    this.isProcessing = false;
  }

  /**
   * Validate state integrity
   */
  private validateState(state: GameState): boolean {
    // Ensure player cards are valid
    if (state.playerCards.length > 8) return false;
    if (state.aiCards.length > 8) return false;
    
    // Ensure flipped count matches reality
    const actualFlipped = state.playerCards.filter(c => c.revealed).length;
    if (state.phase === 'initial_flip' && actualFlipped > 2) return false;
    
    // Ensure only one player is active
    if (state.phase === 'playing' && state.currentPlayer !== 'player') return false;
    if (state.phase === 'ai_turn' && state.currentPlayer !== 'ai') return false;

    return true;
  }

  /**
   * Notify all listeners of state change
   */
  private notifyListeners(): void {
    const snapshot = this.getState();
    this.listeners.forEach(listener => listener(snapshot));
  }

  /**
   * Reset to initial state
   */
  reset(initialState: GameState): void {
    this.clearQueue();
    this.state = { ...initialState };
    this.notifyListeners();
  }
}
