import { MousePointer2, Sticker, Type, Square, Trash2, Bug } from 'lucide-react';
import { useUiStore } from '@/store/useUiStore';
import { useBoardStore } from '@/store/useBoardStore';

interface ToolbarProps {
  onDelete: () => void;
}

const tools = [
  { id: 'select' as const, icon: MousePointer2, label: '选择' },
  { id: 'sticker' as const, icon: Sticker, label: '贴纸' },
  { id: 'text' as const, icon: Type, label: '文字' },
  { id: 'rect' as const, icon: Square, label: '矩形' },
] as const;

export default function Toolbar({ onDelete }: ToolbarProps) {
  const activeTool = useUiStore((s) => s.activeTool);
  const setActiveTool = useUiStore((s) => s.setActiveTool);
  const selectedElementId = useBoardStore((s) => s.selectedElementId);
  const showDebugPanel = useUiStore((s) => s.showDebugPanel);
  const setShowDebugPanel = useUiStore((s) => s.setShowDebugPanel);

  return (
    <div
      className="flex flex-col items-center py-3 shrink-0"
      style={{
        width: 56,
        height: '100%',
        background: 'rgba(15, 23, 42, 0.8)',
        backdropFilter: 'blur(12px)',
        borderRight: '1px solid rgba(148, 163, 184, 0.15)',
      }}
    >
      <div className="flex flex-col items-center gap-1">
        {tools.map((tool) => {
          const isActive = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              title={tool.label}
              onClick={() => setActiveTool(tool.id)}
              className="flex items-center justify-center rounded-lg transition-colors"
              style={{
                width: 40,
                height: 40,
                background: isActive
                  ? 'rgba(168, 85, 247, 0.15)'
                  : 'transparent',
                borderLeft: isActive
                  ? '3px solid #A855F7'
                  : '3px solid transparent',
                boxShadow: isActive
                  ? '0 0 8px rgba(168, 85, 247, 0.4)'
                  : 'none',
                color: isActive ? '#c084fc' : '#9ca3af',
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = '#1f2937';
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'transparent';
                }
              }}
            >
              <tool.icon size={20} />
            </button>
          );
        })}
      </div>

      <div className="flex-1" />

      <div className="flex flex-col items-center gap-1">
        <button
          title="删除"
          onClick={onDelete}
          disabled={!selectedElementId}
          className="flex items-center justify-center rounded-lg transition-colors"
          style={{
            width: 40,
            height: 40,
            color: selectedElementId ? '#9ca3af' : '#4b5563',
            opacity: selectedElementId ? 1 : 0.4,
            cursor: selectedElementId ? 'pointer' : 'not-allowed',
          }}
          onMouseEnter={(e) => {
            if (selectedElementId) {
              e.currentTarget.style.background = '#1f2937';
              e.currentTarget.style.color = '#f87171';
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.color = selectedElementId ? '#9ca3af' : '#4b5563';
          }}
        >
          <Trash2 size={20} />
        </button>

        <button
          title="调试面板"
          onClick={() => setShowDebugPanel(!showDebugPanel)}
          className="flex items-center justify-center rounded-lg transition-colors"
          style={{
            width: 40,
            height: 40,
            background: showDebugPanel
              ? 'rgba(168, 85, 247, 0.15)'
              : 'transparent',
            borderLeft: showDebugPanel
              ? '3px solid #A855F7'
              : '3px solid transparent',
            color: showDebugPanel ? '#c084fc' : '#9ca3af',
          }}
          onMouseEnter={(e) => {
            if (!showDebugPanel) {
              e.currentTarget.style.background = '#1f2937';
            }
          }}
          onMouseLeave={(e) => {
            if (!showDebugPanel) {
              e.currentTarget.style.background = 'transparent';
            }
          }}
        >
          <Bug size={18} />
        </button>
      </div>
    </div>
  );
}
