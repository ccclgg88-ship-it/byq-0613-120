import { useState, useRef, useEffect } from 'react';
import type { BoardElement } from '@/types';
import { useBoardStore } from '@/store/useBoardStore';
import { cn } from '@/lib/utils';

interface BoardElementProps {
  element: BoardElement;
  onUpdate: (patch: Partial<BoardElement>) => void;
  onDelete: () => void;
}

export default function BoardElement({ element, onUpdate, onDelete }: BoardElementProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(element.content);
  const dragStartRef = useRef({ x: 0, y: 0, elX: 0, elY: 0 });
  const selectedElementId = useBoardStore((s) => s.selectedElementId);
  const setSelectedElementId = useBoardStore((s) => s.setSelectedElementId);
  const conflicts = useBoardStore((s) => s.conflicts);
  const getNextZIndex = useBoardStore((s) => s.getNextZIndex);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const isSelected = selectedElementId === element.id;
  const hasConflict = conflicts.some((c) => c.elementId === element.id);

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.select();
    }
  }, [isEditing]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (isEditing) return;
    e.stopPropagation();
    setSelectedElementId(element.id);
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      elX: element.x,
      elY: element.y,
    };
    onUpdate({ zIndex: getNextZIndex() });

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const dx = moveEvent.clientX - dragStartRef.current.x;
      const dy = moveEvent.clientY - dragStartRef.current.y;
      onUpdate({
        x: dragStartRef.current.elX + dx,
        y: dragStartRef.current.elY + dy,
      });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (element.type === 'sticker') return;
    setIsEditing(true);
    setEditContent(element.content);
  };

  const handleBlur = () => {
    setIsEditing(false);
    if (editContent !== element.content && editContent.trim()) {
      onUpdate({ content: editContent.trim() });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleBlur();
    }
    if (e.key === 'Escape') {
      setIsEditing(false);
      setEditContent(element.content);
    }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (!isEditing && isSelected) {
        e.stopPropagation();
        onDelete();
      }
    }
  };

  const renderContent = () => {
    if (isEditing) {
      return (
        <textarea
          ref={textareaRef}
          value={editContent}
          onChange={(e) => setEditContent(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          className="w-full h-full bg-transparent resize-none outline-none text-center"
          style={{
            fontSize: element.type === 'rect' ? '14px' : '16px',
            color: '#F8FAFC',
          }}
        />
      );
    }

    switch (element.type) {
      case 'sticker':
        return (
          <div className="w-full h-full flex items-center justify-center text-5xl select-none">
            {element.content}
          </div>
        );
      case 'text':
        return (
          <div
            className="w-full h-full flex items-center justify-center text-center px-2 select-none"
            style={{ fontSize: '16px', color: '#F8FAFC', fontWeight: 500 }}
          >
            {element.content}
          </div>
        );
      case 'rect':
        return (
          <div
            className="w-full h-full flex items-center justify-center text-center px-2 select-none rounded-lg border-2"
            style={{
              backgroundColor: element.content || 'rgba(168, 85, 247, 0.35)',
              borderColor: element.content
                ? element.content.replace('0.35', '0.6')
                : 'rgba(168, 85, 247, 0.6)',
              fontSize: '13px',
              color: '#94A3B8',
            }}
          >
            <span className="text-xs opacity-70">色块</span>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div
      className={cn(
        'absolute cursor-move transition-shadow animate-element-enter',
        isSelected && 'ring-2 ring-purple-500 ring-offset-2 ring-offset-[#0F172A] rounded-lg',
        hasConflict && 'animate-pulse ring-2 ring-red-500',
        isDragging && 'shadow-xl shadow-purple-500/20',
      )}
      style={{
        left: element.x,
        top: element.y,
        width: element.width,
        height: element.height,
        zIndex: element.zIndex,
        transform: `rotate(${element.rotation}deg)`,
      }}
      onMouseDown={handleMouseDown}
      onDoubleClick={handleDoubleClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
    >
      {renderContent()}

      {isSelected && !isEditing && (
        <div className="absolute -top-1 -right-1 w-3 h-3 bg-purple-500 rounded-full shadow-lg shadow-purple-500/50" />
      )}

      {hasConflict && (
        <div className="absolute -top-6 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-red-500/90 text-white text-xs rounded whitespace-nowrap shadow-lg">
          冲突
        </div>
      )}
    </div>
  );
}
