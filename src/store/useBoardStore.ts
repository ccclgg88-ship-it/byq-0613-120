import { create } from 'zustand';
import type { BoardElement, ConflictInfo } from '../types';

interface BoardState {
  elements: Map<string, BoardElement>;
  selectedElementId: string | null;
  pendingOps: Set<string>;
  conflicts: ConflictInfo[];
  zIndexCounter: number;

  setElements: (elements: BoardElement[]) => void;
  addElement: (element: BoardElement) => void;
  updateElement: (id: string, patch: Partial<BoardElement>) => void;
  deleteElement: (id: string) => void;
  getElement: (id: string) => BoardElement | undefined;
  setSelectedElementId: (id: string | null) => void;
  addPendingOp: (opId: string) => void;
  removePendingOp: (opId: string) => void;
  addConflict: (elementId: string) => void;
  clearConflict: (elementId: string) => void;
  getNextZIndex: () => number;
  reset: () => void;
}

export const useBoardStore = create<BoardState>((set, get) => ({
  elements: new Map(),
  selectedElementId: null,
  pendingOps: new Set(),
  conflicts: [],
  zIndexCounter: 100,

  setElements: (elements) => {
    const map = new Map<string, BoardElement>();
    let maxZ = 100;
    elements.forEach((el) => {
      map.set(el.id, el);
      if (el.zIndex > maxZ) maxZ = el.zIndex;
    });
    set({ elements: map, zIndexCounter: maxZ + 1 });
  },

  addElement: (element) =>
    set((state) => {
      const newElements = new Map(state.elements);
      newElements.set(element.id, element);
      return { elements: newElements };
    }),

  updateElement: (id, patch) =>
    set((state) => {
      const element = state.elements.get(id);
      if (!element) return state;
      const newElements = new Map(state.elements);
      newElements.set(id, { ...element, ...patch });
      return { elements: newElements };
    }),

  deleteElement: (id) =>
    set((state) => {
      const newElements = new Map(state.elements);
      newElements.delete(id);
      return {
        elements: newElements,
        selectedElementId: state.selectedElementId === id ? null : state.selectedElementId,
      };
    }),

  getElement: (id) => get().elements.get(id),

  setSelectedElementId: (id) => set({ selectedElementId: id }),

  addPendingOp: (opId) =>
    set((state) => {
      const newPending = new Set(state.pendingOps);
      newPending.add(opId);
      return { pendingOps: newPending };
    }),

  removePendingOp: (opId) =>
    set((state) => {
      const newPending = new Set(state.pendingOps);
      newPending.delete(opId);
      return { pendingOps: newPending };
    }),

  addConflict: (elementId) =>
    set((state) => ({
      conflicts: [...state.conflicts, { elementId, timestamp: Date.now() }],
    })),

  clearConflict: (elementId) =>
    set((state) => ({
      conflicts: state.conflicts.filter((c) => c.elementId !== elementId),
    })),

  getNextZIndex: () => {
    const next = get().zIndexCounter;
    set((state) => ({ zIndexCounter: state.zIndexCounter + 1 }));
    return next;
  },

  reset: () =>
    set({
      elements: new Map(),
      selectedElementId: null,
      pendingOps: new Set(),
      conflicts: [],
      zIndexCounter: 100,
    }),
}));
