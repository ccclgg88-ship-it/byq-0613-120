import { useRoomStore } from '@/store/useRoomStore';

export default function DegradeBanner() {
  const isDegraded = useRoomStore((s) => s.networkStatus.isDegraded);

  if (!isDegraded) return null;

  return (
    <div className="w-full px-4 py-2 bg-blue-500/15 border-b border-blue-500/30 backdrop-blur text-blue-300 text-sm text-center animate-degrade-breathe">
      当前网络较差，弹幕已暂停，画板同步正常
    </div>
  );
}
