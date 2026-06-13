import { create } from 'zustand';
import type { ElementType } from '../types';

interface UiState {
  showStickerPicker: boolean;
  showColorPicker: boolean;
  showDebugPanel: boolean;
  activeTool: ElementType | 'select' | null;
  showReconnectMask: boolean;
  toastMessage: string | null;
  toastType: 'info' | 'warning' | 'error' | 'success';

  setShowStickerPicker: (show: boolean) => void;
  setShowColorPicker: (show: boolean) => void;
  setShowDebugPanel: (show: boolean) => void;
  setActiveTool: (tool: ElementType | 'select' | null) => void;
  setShowReconnectMask: (show: boolean) => void;
  showToast: (message: string, type?: 'info' | 'warning' | 'error' | 'success') => void;
  hideToast: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  showStickerPicker: false,
  showColorPicker: false,
  showDebugPanel: false,
  activeTool: 'select',
  showReconnectMask: false,
  toastMessage: null,
  toastType: 'info',

  setShowStickerPicker: (show) => set({ showStickerPicker: show }),
  setShowColorPicker: (show) => set({ showColorPicker: show }),
  setShowDebugPanel: (show) => set({ showDebugPanel: show }),
  setActiveTool: (tool) => set({ activeTool: tool }),
  setShowReconnectMask: (show) => set({ showReconnectMask: show }),
  showToast: (message, type = 'info') => {
    set({ toastMessage: message, toastType: type });
    setTimeout(() => {
      set({ toastMessage: null });
    }, 3000);
  },
  hideToast: () => set({ toastMessage: null }),
}));
