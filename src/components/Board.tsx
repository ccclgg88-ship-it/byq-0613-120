import { useRef, useState, useCallback } from 'react';
import { useBoardStore } from '@/store/useBoardStore';
import { useUiStore } from '@/store/useUiStore';
import BoardElement from './BoardElement';
import { STICKERS, RECT_COLORS } from '@/utils/color';
import { useSync } from '@/hooks/useSync';

export default function Board() {
  const boardRef = useRef<HTMLDivElement>(null);
  const elements = useBoardStore((s) => s.elements);
  const setSelectedElementId = useBoardStore((s) => s.setSelectedElementId);
  const activeTool = useUiStore((s) => s.activeTool);
  const showStickerPicker = useUiStore((s) => s.showStickerPicker);
  const showColorPicker = useUiStore((s) => s.showColorPicker);
  const setShowStickerPicker = useUiStore((s) => s.setShowStickerPicker);
  const setShowColorPicker = useUiStore((s) => s.setShowColorPicker);
  const [pickerPosition, setPickerPosition] = useState({ x: 0, y: 0 });

  const { createElement, sendElementUpdate, sendElementDelete } = useSync();

  const getBoardCoords = useCallback((e: React.MouseEvent) => {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }, []);

  const handleBoardClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target !== boardRef.current) return;
      setSelectedElementId(null);

      const { x, y } = getBoardCoords(e);

      if (activeTool === 'sticker') {
        setPickerPosition({ x, y });
        setShowStickerPicker(true);
      } else if (activeTool === 'text') {
        createElement('text', x - 100, y - 40, '双击编辑文字');
      } else if (activeTool === 'rect') {
        setPickerPosition({ x, y });
        setShowColorPicker(true);
      }
    },
    [activeTool, setSelectedElementId, getBoardCoords, createElement, setShowStickerPicker, setShowColorPicker],
  );

  const handleStickerSelect = (sticker: string) => {
    createElement('sticker', pickerPosition.x - 60, pickerPosition.y - 60, sticker);
    setShowStickerPicker(false);
  };

  const handleColorSelect = (color: string) => {
    createElement('rect', pickerPosition.x - 90, pickerPosition.y - 60, color);
    setShowColorPicker(false);
  };

  const handleElementUpdate = (id: string, patch: any) => {
    const element = elements.get(id);
    if (!element) return;
    sendElementUpdate(id, patch, element.version);
  };

  const handleElementDelete = (id: string) => {
    sendElementDelete(id);
  };

  const sortedElements = Array.from(elements.values()).sort((a, b) => a.zIndex - b.zIndex);

  return (
    <div className="relative flex-1 overflow-hidden">
      <div
        ref={boardRef}
        className="absolute inset-0 cursor-crosshair board-grid"
        style={{ background: '#0F172A' }}
        onClick={handleBoardClick}
      >
        {sortedElements.map((element) => (
          <BoardElement
            key={element.id}
            element={element}
            onUpdate={(patch) => handleElementUpdate(element.id, patch)}
            onDelete={() => handleElementDelete(element.id)}
          />
        ))}
      </div>

      {showStickerPicker && (
        <div
          className="absolute z-50 glass-strong rounded-xl p-3 shadow-2xl"
          style={{ left: pickerPosition.x, top: pickerPosition.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="grid grid-cols-5 gap-2">
            {STICKERS.map((sticker) => (
              <button
                key={sticker}
                className="w-10 h-10 flex items-center justify-center text-2xl hover:bg-white/10 rounded-lg transition-colors"
                onClick={() => handleStickerSelect(sticker)}
              >
                {sticker}
              </button>
            ))}
          </div>
        </div>
      )}

      {showColorPicker && (
        <div
          className="absolute z-50 glass-strong rounded-xl p-3 shadow-2xl"
          style={{ left: pickerPosition.x, top: pickerPosition.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="grid grid-cols-4 gap-2">
            {RECT_COLORS.map((color) => (
              <button
                key={color}
                className="w-10 h-10 rounded-lg border-2 border-white/20 hover:scale-110 transition-transform shadow-md"
                style={{ backgroundColor: color }}
                onClick={() => handleColorSelect(color)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
