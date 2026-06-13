import { useState } from 'react';
import { networkSimulator } from '@/sync/NetworkSimulator';
import { mockRoomServer } from '@/sync/MockRoomServer';
import { useRoomStore } from '@/store/useRoomStore';
import { useUiStore } from '@/store/useUiStore';
import { genId } from '@/utils/id';
import { pickUserColor, STICKERS } from '@/utils/color';
import { X, Plus, Minus, Wifi, WifiOff } from 'lucide-react';
import type { User } from '@/types';

const EXTRA_BOT_NAMES = ['小D', '小E', '小F', '小G', '小H', '小I', '小J', '小K', '小L', '小M'];
const EXTRA_BOT_AVATARS = ['🎮', '🌟', '🎯', '🎪', '🎭', '🔮', '⚡', '🌙', '☀️', '🌸'];

export default function DebugPanel() {
  const [rtt, setRtt] = useState(networkSimulator.getConfig().rtt);
  const [packetLoss, setPacketLoss] = useState(networkSimulator.getConfig().packetLoss * 100);
  const roomId = useRoomStore((s) => s.roomId);
  const users = useRoomStore((s) => s.users);
  const setShowDebugPanel = useUiStore((s) => s.setShowDebugPanel);
  const showToast = useUiStore((s) => s.showToast);
  const [extraBotCount, setExtraBotCount] = useState(0);
  const extraBotIdsRef = useState<string[]>([]);

  const handleRttChange = (value: number) => {
    setRtt(value);
    networkSimulator.setConfig({ rtt: value });
  };

  const handlePacketLossChange = (value: number) => {
    setPacketLoss(value);
    networkSimulator.setConfig({ packetLoss: value / 100 });
  };

  const handleForceOffline = () => {
    networkSimulator.setForceOffline(true);
    showToast('模拟断线 3 秒...', 'warning');
    setTimeout(() => {
      networkSimulator.setForceOffline(false);
      showToast('已恢复连接', 'success');
    }, 3000);
  };

  const handleAddBots = () => {
    if (!roomId) return;
    const room = mockRoomServer.getRoom(roomId);
    if (!room) return;

    const count = Math.min(10, 30 - room.userCount);
    const newIds: string[] = [];
    for (let i = 0; i < count; i++) {
      const idx = (extraBotCount + i) % EXTRA_BOT_NAMES.length;
      const user: User = {
        id: genId('ebot'),
        name: EXTRA_BOT_NAMES[idx],
        avatar: EXTRA_BOT_AVATARS[idx],
        role: 'MEMBER',
        joinedAt: Date.now(),
        color: pickUserColor(extraBotCount + i),
      };
      room.addUser(user);
      newIds.push(user.id);
    }
    extraBotIdsRef[1]([...extraBotIdsRef[0], ...newIds]);
    setExtraBotCount((c) => c + count);
  };

  const handleRemoveBots = () => {
    if (!roomId) return;
    const room = mockRoomServer.getRoom(roomId);
    if (!room) return;

    const idsToRemove = extraBotIdsRef[0].slice(-10);
    idsToRemove.forEach((id) => room.removeUser(id));
    extraBotIdsRef[1](extraBotIdsRef[0].slice(0, -idsToRemove.length));
    setExtraBotCount((c) => Math.max(0, c - idsToRemove.length));
  };

  const handleForceDegrade = () => {
    networkSimulator.setConfig({ rtt: 600, packetLoss: 0.2 });
    setRtt(600);
    setPacketLoss(20);
  };

  return (
    <div className="fixed top-0 right-0 h-full w-80 z-[200] glass-strong shadow-2xl flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <h2 className="text-sm font-semibold text-white/80 font-mono">
          🔧 Debug Panel
        </h2>
        <button
          onClick={() => setShowDebugPanel(false)}
          className="text-white/40 hover:text-white/80 transition-colors"
        >
          <X size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5 text-sm">
        <section>
          <h3 className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-3">
            网络模拟
          </h3>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs text-white/60 mb-1">
                <span>RTT</span>
                <span className="font-mono">{rtt}ms</span>
              </div>
              <input
                type="range"
                min={0}
                max={2000}
                step={50}
                value={rtt}
                onChange={(e) => handleRttChange(Number(e.target.value))}
                className="w-full accent-purple-500"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs text-white/60 mb-1">
                <span>丢包率</span>
                <span className="font-mono">{packetLoss.toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={50}
                step={1}
                value={packetLoss}
                onChange={(e) => handlePacketLossChange(Number(e.target.value))}
                className="w-full accent-purple-500"
              />
            </div>
          </div>
        </section>

        <section>
          <h3 className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-3">
            快捷操作
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleForceOffline}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-red-500/15 border border-red-500/30 text-red-300 text-xs font-medium hover:bg-red-500/25 transition-colors"
            >
              <WifiOff size={14} />
              断线 3s
            </button>
            <button
              onClick={handleForceDegrade}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-yellow-500/15 border border-yellow-500/30 text-yellow-300 text-xs font-medium hover:bg-yellow-500/25 transition-colors"
            >
              <Wifi size={14} />
              强制降级
            </button>
          </div>
        </section>

        <section>
          <h3 className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-3">
            模拟用户 ({users.size}/30)
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleAddBots}
              disabled={users.size >= 30}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium hover:bg-emerald-500/25 transition-colors disabled:opacity-40"
            >
              <Plus size={14} />
              +10 人
            </button>
            <button
              onClick={handleRemoveBots}
              disabled={extraBotCount <= 0}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-500/15 border border-slate-500/30 text-slate-300 text-xs font-medium hover:bg-slate-500/25 transition-colors disabled:opacity-40"
            >
              <Minus size={14} />
              -10 人
            </button>
          </div>
        </section>

        <section>
          <h3 className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-3">
            重置
          </h3>
          <button
            onClick={() => {
              networkSimulator.setConfig({ rtt: 50, packetLoss: 0, forceOffline: false });
              setRtt(50);
              setPacketLoss(0);
            }}
            className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white/60 text-xs font-medium hover:bg-white/10 transition-colors"
          >
            恢复网络默认值
          </button>
        </section>
      </div>
    </div>
  );
}
