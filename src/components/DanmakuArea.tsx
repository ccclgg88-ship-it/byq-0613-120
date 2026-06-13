import { useEffect, useRef, useState, useCallback } from 'react';
import { useRoomStore } from '@/store/useRoomStore';
import type { DanmakuItem } from '@/types';

interface VisibleDanmaku extends DanmakuItem {
  top: number;
  speed: number;
  startX: number;
  startTime: number;
}

const MAX_VISIBLE = 15;
const CONTAINER_HEIGHT = 320;
const TRACK_HEIGHT = 32;
const TRACK_COUNT = Math.floor(CONTAINER_HEIGHT / TRACK_HEIGHT);

export default function DanmakuArea() {
  const danmakuList = useRoomStore((s) => s.danmakuList);
  const isDegraded = useRoomStore((s) => s.networkStatus.isDegraded);
  const [visibleDanmaku, setVisibleDanmaku] = useState<VisibleDanmaku[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const processedIdsRef = useRef<Set<string>>(new Set());
  const trackOccupancyRef = useRef<number[]>(new Array(TRACK_COUNT).fill(0));

  const addDanmakuToView = useCallback((item: DanmakuItem) => {
    const now = performance.now();
    const containerWidth = containerRef.current?.offsetWidth ?? 800;
    const speed = containerWidth / ((3 + Math.random() * 2) * 1000);

    let bestTrack = 0;
    let earliestTime = Infinity;
    for (let i = 0; i < TRACK_COUNT; i++) {
      if (trackOccupancyRef.current[i] < earliestTime) {
        earliestTime = trackOccupancyRef.current[i];
        bestTrack = i;
      }
    }

    trackOccupancyRef.current[bestTrack] = now + 2000;

    const vd: VisibleDanmaku = {
      ...item,
      top: bestTrack * TRACK_HEIGHT,
      speed,
      startX: containerWidth,
      startTime: now,
    };

    setVisibleDanmaku((prev) => {
      const next = [...prev, vd];
      return next.length > MAX_VISIBLE ? next.slice(-MAX_VISIBLE) : next;
    });
  }, []);

  useEffect(() => {
    const newItems = danmakuList.filter(
      (item) => !processedIdsRef.current.has(item.id),
    );
    newItems.forEach((item) => {
      processedIdsRef.current.add(item.id);
      if (!isDegraded) {
        addDanmakuToView(item);
      }
    });

    if (danmakuList.length > 200) {
      const kept: Set<string> = new Set(danmakuList.slice(-100).map((d: DanmakuItem) => d.id));
      processedIdsRef.current = kept;
    }
  }, [danmakuList, isDegraded, addDanmakuToView]);

  useEffect(() => {
    if (isDegraded) return;

    const animate = () => {
      const now = performance.now();
      setVisibleDanmaku((prev) =>
        prev.filter((d) => {
          const elapsed = now - d.startTime;
          const currentX = d.startX - d.speed * elapsed;
          return currentX > -400;
        }),
      );
      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [isDegraded]);

  if (isDegraded) {
    return (
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-10">
        <span className="text-white/30 text-sm tracking-wider">
          弹幕已暂停
        </span>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 pointer-events-none overflow-hidden z-10"
      style={{ height: CONTAINER_HEIGHT }}
    >
      {visibleDanmaku.map((d) => {
        const elapsed = performance.now() - d.startTime;
        const x = d.startX - d.speed * elapsed;
        return (
          <div
            key={d.id}
            className="absolute whitespace-nowrap text-sm font-medium"
            style={{
              transform: `translateX(${x}px)`,
              top: d.top,
              color: 'rgba(255,255,255,0.75)',
              textShadow: '0 1px 3px rgba(0,0,0,0.6), 0 0 8px rgba(0,0,0,0.3)',
            }}
          >
            <span style={{ color: d.userColor }}>{d.userName}</span>
            <span className="ml-1">{d.content}</span>
          </div>
        );
      })}
    </div>
  );
}
