import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSync } from '@/hooks/useSync';
import { mockRoomServer } from '@/sync/MockRoomServer';
import { genId } from '@/utils/id';
import { pickUserColor, STICKERS } from '@/utils/color';
import { useUiStore } from '@/store/useUiStore';
import Toast from '@/components/Toast';
import type { User } from '@/types';

export default function EntryPage() {
  const navigate = useNavigate();
  const { joinRoom } = useSync();
  const showToast = useUiStore((s) => s.showToast);

  const [roomId, setRoomId] = useState('');
  const [nickname, setNickname] = useState('');
  const [roomCount, setRoomCount] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (roomId.trim()) {
      const room = mockRoomServer.getRoom(roomId.trim());
      setRoomCount(room ? room.userCount : 0);
    } else {
      setRoomCount(0);
    }
  }, [roomId]);

  const buildUser = (role: 'HOST' | 'MEMBER'): User => {
    const id = genId('u');
    const seed = Math.floor(Math.random() * 1000);
    const avatar = STICKERS[Math.floor(Math.random() * STICKERS.length)];
    return {
      id,
      name: nickname.trim() || '匿名用户',
      avatar,
      role,
      joinedAt: Date.now(),
      color: pickUserColor(seed),
    };
  };

  const handleCreate = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const newRoomId = genId('room');
      mockRoomServer.getOrCreateRoom(newRoomId);
      const user = buildUser('HOST');
      const ok = await joinRoom(newRoomId, user);
      if (ok) {
        navigate(`/room/${newRoomId}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async () => {
    if (loading) return;
    const trimmed = roomId.trim();
    if (!trimmed) {
      showToast('请输入房间号', 'warning');
      return;
    }
    setLoading(true);
    try {
      const room = mockRoomServer.getRoom(trimmed);
      if (!room) {
        showToast('房间不存在', 'error');
        setLoading(false);
        return;
      }
      if (room.isFull()) {
        showToast('房间已满，无法加入', 'error');
        setLoading(false);
        return;
      }
      const user = buildUser('MEMBER');
      const ok = await joinRoom(trimmed, user);
      if (ok) {
        navigate(`/room/${trimmed}`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{ background: '#0F172A' }}
      className="min-h-screen flex items-center justify-center p-4"
    >
      <div className="glass-strong rounded-2xl p-8 w-full max-w-md">
        <h1 className="neon-text text-3xl font-bold text-center mb-8">
          在线共创沙龙
        </h1>

        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-sm text-[var(--text-secondary)] mb-1.5">
              房间号
            </label>
            <input
              type="text"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              placeholder="输入房间号加入已有房间"
              className="w-full rounded-lg px-4 py-2.5 text-sm outline-none transition-all duration-200"
              style={{
                background: '#1E293B',
                border: '1px solid rgba(148, 163, 184, 0.15)',
                color: 'var(--text-primary)',
              }}
              onFocus={(e) => {
                e.target.style.boxShadow =
                  '0 0 0 1px var(--accent-purple), 0 0 15px -3px var(--glow-purple)';
              }}
              onBlur={(e) => {
                e.target.style.boxShadow = 'none';
              }}
            />
          </div>

          <div>
            <label className="block text-sm text-[var(--text-secondary)] mb-1.5">
              昵称
            </label>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="给自己取个名字"
              className="w-full rounded-lg px-4 py-2.5 text-sm outline-none transition-all duration-200"
              style={{
                background: '#1E293B',
                border: '1px solid rgba(148, 163, 184, 0.15)',
                color: 'var(--text-primary)',
              }}
              onFocus={(e) => {
                e.target.style.boxShadow =
                  '0 0 0 1px var(--accent-cyan), 0 0 15px -3px var(--glow-cyan)';
              }}
              onBlur={(e) => {
                e.target.style.boxShadow = 'none';
              }}
            />
          </div>
        </div>

        {roomId.trim() && (
          <p className="text-center text-sm text-[var(--text-muted)] mb-6">
            当前 {roomCount}/30 人在房间
          </p>
        )}

        <div className="flex gap-3">
          <button
            onClick={handleCreate}
            disabled={loading}
            className="btn-glass flex-1 py-2.5 text-sm font-semibold text-[var(--text-primary)] disabled:opacity-50"
          >
            创建房间
          </button>
          <button
            onClick={handleJoin}
            disabled={loading}
            className="btn-glass flex-1 py-2.5 text-sm font-semibold text-[var(--text-primary)] disabled:opacity-50"
          >
            加入房间
          </button>
        </div>
      </div>
      <Toast />
    </div>
  );
}
