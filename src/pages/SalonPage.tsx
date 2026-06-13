import { useEffect, useCallback, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSync } from '@/hooks/useSync';
import { useBotUsers } from '@/hooks/useBotUsers';
import { useRoomStore } from '@/store/useRoomStore';
import { useBoardStore } from '@/store/useBoardStore';
import { useUiStore } from '@/store/useUiStore';
import Board from '@/components/Board';
import Toolbar from '@/components/Toolbar';
import DanmakuArea from '@/components/DanmakuArea';
import DanmakuInput from '@/components/DanmakuInput';
import MemberList from '@/components/MemberList';
import BroadcastBar from '@/components/BroadcastBar';
import NetworkIndicator from '@/components/NetworkIndicator';
import DegradeBanner from '@/components/DegradeBanner';
import ReconnectMask from '@/components/ReconnectMask';
import DebugPanel from '@/components/DebugPanel';
import Toast from '@/components/Toast';
import { LogOut, Megaphone } from 'lucide-react';

export default function SalonPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const { leaveRoom, sendBroadcast, sendElementDelete } = useSync();
  const currentUser = useRoomStore((s) => s.currentUser);
  const users = useRoomStore((s) => s.users);
  const selectedElementId = useBoardStore((s) => s.selectedElementId);
  const showDebugPanel = useUiStore((s) => s.showDebugPanel);
  const isConnected = useRoomStore((s) => s.isConnected);
  const danmakuList = useRoomStore((s) => s.danmakuList);

  useBotUsers(roomId ?? null);

  const handleLeave = useCallback(() => {
    leaveRoom();
    navigate('/');
  }, [leaveRoom, navigate]);

  const handleDelete = useCallback(() => {
    if (selectedElementId) {
      sendElementDelete(selectedElementId);
    }
  }, [selectedElementId, sendElementDelete]);

  const [broadcastText, setBroadcastText] = useState('');
  const [showBroadcastInput, setShowBroadcastInput] = useState(false);

  useEffect(() => {
    if (!roomId || !currentUser) {
      navigate('/');
    }
  }, [roomId, currentUser, navigate]);

  if (!currentUser) return null;

  return (
    <div className="h-screen flex flex-col overflow-hidden" style={{ background: '#0F172A' }}>
      <BroadcastBar />
      <DegradeBanner />

      <div className="flex flex-1 overflow-hidden">
        <Toolbar onDelete={handleDelete} />

        <div className="flex-1 flex overflow-hidden">
          <div className="flex-1 relative overflow-hidden">
            <Board />
            <DanmakuArea />
          </div>

          <div
            className="shrink-0 flex flex-col border-l"
            style={{
              width: 280,
              background: 'rgba(15, 23, 42, 0.9)',
              borderLeftColor: 'rgba(148, 163, 184, 0.15)',
            }}
          >
            <div className="px-3 py-2 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-white/70">
                  🎪 沙龙房间
                </span>
                <span className="text-[10px] font-mono text-white/30">
                  {roomId?.slice(-6)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {currentUser.role === 'HOST' && (
                  <button
                    onClick={() => setShowBroadcastInput(!showBroadcastInput)}
                    title="发广播"
                    className="text-amber-400/70 hover:text-amber-400 transition-colors"
                  >
                    <Megaphone size={14} />
                  </button>
                )}
                <button
                  onClick={handleLeave}
                  title="离开房间"
                  className="text-white/30 hover:text-red-400 transition-colors"
                >
                  <LogOut size={14} />
                </button>
              </div>
            </div>

            {showBroadcastInput && currentUser.role === 'HOST' && (
              <div className="px-3 py-2 border-b border-white/10 flex items-center gap-2">
                <input
                  type="text"
                  value={broadcastText}
                  onChange={(e) => setBroadcastText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && broadcastText.trim()) {
                      sendBroadcast(broadcastText.trim());
                      setBroadcastText('');
                      setShowBroadcastInput(false);
                    }
                  }}
                  placeholder="输入广播内容..."
                  className="flex-1 bg-white/5 text-white/80 text-xs px-2 py-1.5 rounded-lg border border-white/10 outline-none placeholder-white/30 focus:border-amber-500/40"
                  autoFocus
                />
                <button
                  onClick={() => {
                    if (broadcastText.trim()) {
                      sendBroadcast(broadcastText.trim());
                      setBroadcastText('');
                      setShowBroadcastInput(false);
                    }
                  }}
                  className="px-2 py-1 text-[10px] font-medium rounded-lg bg-amber-500/20 border border-amber-500/30 text-amber-300 hover:bg-amber-500/30 transition-colors"
                >
                  发送
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto">
              <MemberList />
            </div>

            <div className="border-t border-white/10">
              <div className="px-3 py-1.5 border-b border-white/5">
                <span className="text-[10px] text-white/30 uppercase tracking-wider">
                  弹幕 ({danmakuList.length})
                </span>
              </div>
              <div className="max-h-40 overflow-y-auto px-3 py-2 space-y-1">
                {danmakuList.slice(-20).map((d) => (
                  <div key={d.id} className="text-xs flex items-baseline gap-1">
                    <span style={{ color: d.userColor }} className="font-medium shrink-0">
                      {d.userName}
                    </span>
                    <span className="text-white/50">{d.content}</span>
                  </div>
                ))}
              </div>
              <div className="px-3 pb-3 pt-1">
                <DanmakuInput />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute bottom-3 right-[292px] z-50">
        <NetworkIndicator />
      </div>

      <ReconnectMask />
      <Toast />
      {showDebugPanel && <DebugPanel />}
    </div>
  );
}
