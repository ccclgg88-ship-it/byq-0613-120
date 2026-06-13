import { useState } from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import { useRoomStore } from '@/store/useRoomStore';

const QUALITY_CONFIG = {
  EXCELLENT: { dot: 'bg-emerald-400', label: '优秀', color: 'text-emerald-400' },
  GOOD: { dot: 'bg-yellow-400', label: '良好', color: 'text-yellow-400' },
  POOR: { dot: 'bg-red-400', label: '较差', color: 'text-red-400' },
  OFFLINE: { dot: 'bg-gray-500', label: '离线', color: 'text-gray-500' },
} as const;

export default function NetworkIndicator() {
  const networkStatus = useRoomStore((s) => s.networkStatus);
  const [hovered, setHovered] = useState(false);

  const config = QUALITY_CONFIG[networkStatus.quality];
  const Icon = networkStatus.quality === 'OFFLINE' ? WifiOff : Wifi;

  return (
    <div
      className="relative"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 backdrop-blur border border-white/10 text-xs">
        <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
        <Icon className={`w-3.5 h-3.5 ${config.color}`} />
        <span className={`${config.color} font-medium`}>{config.label}</span>
      </div>

      {hovered && networkStatus.quality !== 'OFFLINE' && (
        <div className="absolute bottom-full right-0 mb-2 px-3 py-2 rounded-lg bg-slate-800 border border-white/10 text-xs text-slate-300 whitespace-nowrap z-50 shadow-xl">
          <div>RTT: {networkStatus.rtt}ms</div>
          <div>丢包率: {networkStatus.packetLoss}%</div>
        </div>
      )}
    </div>
  );
}
