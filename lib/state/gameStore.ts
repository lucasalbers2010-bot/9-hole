/**
 * Centralized Game State Store - SINGLETON
 * Single source of truth for scorecard data
 * Atomic writes with replace-by-index (no appends)
 * Guaranteed single instance via globalThis
 */

import { create } from 'zustand';

export type GameState = {
  humanHoleScores: (number | undefined)[];
  aiHoleScores: (number | undefined)[];
  scoreWriteVersion: number;
  commitHoleScore: (holeIdx: number, you: number, ai: number) => void;
  reset: (holes?: number) => void;
};

const createStore = () => {
  const store = create<GameState>((set) => ({
    humanHoleScores: Array(9).fill(undefined),
    aiHoleScores: Array(9).fill(undefined),
    scoreWriteVersion: 0,

    /**
     * Atomic score commit: writes both player scores at specific hole index
     * Replace-by-index pattern (NOT append) to avoid off-by-one errors
     */
    commitHoleScore: (holeIdx, you, ai) => {
      set(state => {
        const human = state.humanHoleScores.slice();
        const aiArr = state.aiHoleScores.slice();

        // Replace at specific index (NOT append)
        human[holeIdx] = you;
        aiArr[holeIdx] = ai;

        if (__DEV__) {
          console.log('[STORE BEFORE]', {
            hole: holeIdx,
            oldHuman: state.humanHoleScores,
            oldAI: state.aiHoleScores
          });
          console.log('[STORE AFTER]', {
            hole: holeIdx,
            newHuman: human,
            newAI: aiArr,
            writtenYou: human[holeIdx],
            writtenAI: aiArr[holeIdx]
          });
        }

        return {
          humanHoleScores: human,
          aiHoleScores: aiArr,
          scoreWriteVersion: state.scoreWriteVersion + 1,
        };
      });
    },

    reset: (holes = 9) => {
      set({
        humanHoleScores: Array(holes).fill(undefined),
        aiHoleScores: Array(holes).fill(undefined),
        scoreWriteVersion: 0,
      });
      if (__DEV__) {
        console.log('[STORE RESET]', { holes });
      }
    },
  }));

  return store;
};

// Guarantee a single instance across the entire app using globalThis
const STORE_KEY = '__NINE_HOLE_GAME_STORE__';

type GlobalWithStore = typeof globalThis & {
  [STORE_KEY]?: {
    id: string;
    store: ReturnType<typeof createStore>;
  };
};

const global = globalThis as GlobalWithStore;

if (!global[STORE_KEY]) {
  const storeId = Math.random().toString(36).slice(2, 10);
  global[STORE_KEY] = {
    id: storeId,
    store: createStore(),
  };
  if (__DEV__) {
    console.log('[STORE CREATED] Singleton store initialized with ID:', storeId);
  }
}

// Export store ID for verification
export const __storeId: string = global[STORE_KEY]!.id;

// Export the singleton store
export const useGameStore = global[STORE_KEY]!.store;
