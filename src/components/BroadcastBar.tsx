import { useEffect, useState } from 'react';
import { useRoomStore } from '@/store/useRoomStore';

export default function BroadcastBar() {
  const activeBroadcast = useRoomStore((s) => s.activeBroadcast);
  const setActiveBroadcast = useRoomStore((s) => s.setActiveBroadcast);
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!activeBroadcast) {
      setVisible(false);
      setLeaving(false);
      return;
    }

    setVisible(true);
    setLeaving(false);

    const timer = setTimeout(() => {
      setLeaving(true);
      setTimeout(() => {
        setVisible(false);
        setLeaving(false);
        setActiveBroadcast(null);
      }, 400);
    }, 5000);

    return () => clearTimeout(timer);
  }, [activeBroadcast, setActiveBroadcast]);

  if (!visible || !activeBroadcast) return null;

  return (
    <div
      className={`
        w-full px-4 py-2
        bg-gradient-to-r from-amber-500/20 to-amber-600/20
        border-b border-amber-500/30
        backdrop-blur
        text-amber-200 text-sm text-center
        ${leaving ? 'animate-broadcast-out' : 'animate-broadcast-in'}
      `}
    >
      📢 主持人广播: {activeBroadcast.content}
    </div>
  );
}
