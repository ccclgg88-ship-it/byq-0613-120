import { useState, useCallback } from 'react';
import { useRoomStore } from '@/store/useRoomStore';
import { useSync } from '@/hooks/useSync';

export default function DanmakuInput() {
  const [content, setContent] = useState('');
  const isDegraded = useRoomStore((s) => s.networkStatus.isDegraded);
  const { sendDanmaku } = useSync();

  const handleSend = useCallback(() => {
    const trimmed = content.trim();
    if (!trimmed || isDegraded) return;
    sendDanmaku(trimmed);
    setContent('');
  }, [content, isDegraded, sendDanmaku]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend],
  );

  return (
    <div className="relative group">
      <div className="flex items-center gap-2 p-2 bg-white/5 backdrop-blur-md rounded-xl border border-white/10">
        <input
          type="text"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isDegraded}
          placeholder={isDegraded ? '弹幕已暂停' : '发送弹幕...'}
          className="flex-1 bg-transparent text-white/80 text-sm placeholder-white/30 outline-none px-2 py-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
        />
        <button
          onClick={handleSend}
          disabled={isDegraded || !content.trim()}
          className="shrink-0 px-3 py-1.5 text-xs font-medium rounded-lg bg-purple-500/80 hover:bg-purple-500 text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
          发送
        </button>
      </div>
      {isDegraded && (
        <div className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-black/80 text-white/60 text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
          网络较差，弹幕已暂停
        </div>
      )}
    </div>
  );
}
