import { Loader2 } from 'lucide-react';
import { useRoomStore } from '@/store/useRoomStore';
import { useUiStore } from '@/store/useUiStore';

export default function ReconnectMask() {
  const showReconnectMask = useUiStore((s) => s.showReconnectMask);
  const reconnectCount = useRoomStore((s) => s.reconnectCount);

  if (!showReconnectMask) return null;

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="w-10 h-10 text-white animate-spin" />
        <p className="text-white text-lg font-medium animate-reconnect-pulse">
          连接断开，正在重连...
        </p>
        {reconnectCount > 0 && (
          <p className="text-white/60 text-sm">
            第 {reconnectCount} 次重连
          </p>
        )}
      </div>
    </div>
  );
}
