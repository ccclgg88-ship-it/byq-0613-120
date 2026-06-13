import { useEffect, useRef, useCallback } from 'react';
import { useRoomStore } from '@/store/useRoomStore';
import { useBoardStore } from '@/store/useBoardStore';
import { mockRoomServer } from '@/sync/MockRoomServer';
import { genId } from '@/utils/id';
import { pickUserColor, STICKERS } from '@/utils/color';
import type { User } from '@/types';

const BOT_NAMES = ['小A', '小B', '小C'];
const BOT_AVATARS = ['🤖', '🎨', '🧠'];
const DANMAKU_MESSAGES = [
  '这个想法不错！', '继续继续～', '我也这么觉得',
  '换个角度试试？', '有点意思', '赞！',
  '可以展开说说', '灵感来了', '有道理',
  '这个方向好', '记录一下', '回头再看',
];

const BOT_COLORS = ['#22D3EE', '#F472B6', '#34D399'];

function createBotUser(index: number): User {
  return {
    id: genId('bot'),
    name: BOT_NAMES[index],
    avatar: BOT_AVATARS[index],
    role: 'MEMBER',
    joinedAt: Date.now(),
    color: BOT_COLORS[index],
  };
}

export function useBotUsers(roomId: string | null) {
  const botsRef = useRef<User[]>([]);
  const timersRef = useRef<number[]>([]);
  const addDanmaku = useRoomStore((s) => s.addDanmaku);
  const elements = useBoardStore((s) => s.elements);

  const startBots = useCallback(() => {
    if (!roomId) return;

    botsRef.current = [createBotUser(0), createBotUser(1), createBotUser(2)];

    const room = mockRoomServer.getRoom(roomId);
    if (!room) return;

    botsRef.current.forEach((bot) => {
      room.addUser(bot);
    });

    botsRef.current.forEach((bot, idx) => {
      const timer = window.setInterval(() => {
        const currentRoom = mockRoomServer.getRoom(roomId);
        if (!currentRoom) return;

        const action = Math.random();
        if (action < 0.4) {
          const msg = DANMAKU_MESSAGES[Math.floor(Math.random() * DANMAKU_MESSAGES.length)];
          addDanmaku({
            id: genId('dm'),
            userId: bot.id,
            userName: bot.name,
            userColor: bot.color,
            content: msg,
            timestamp: Date.now(),
          });
        } else if (action < 0.7) {
          const elArr = Array.from(elements.values());
          if (elArr.length > 0) {
            const el = elArr[Math.floor(Math.random() * elArr.length)];
            const dx = (Math.random() - 0.5) * 40;
            const dy = (Math.random() - 0.5) * 40;
            const patch = {
              x: el.x + dx,
              y: el.y + dy,
            };
            currentRoom.applyElementUpdate(bot.id, el.id, patch, el.version);
          }
        } else {
          const stickerIdx = Math.floor(Math.random() * STICKERS.length);
          const content = STICKERS[stickerIdx];
          const zIndex = useBoardStore.getState().getNextZIndex();
          currentRoom.applyElementCreate(bot.id, {
            id: genId('el'),
            type: 'sticker',
            x: 100 + Math.random() * 600,
            y: 100 + Math.random() * 400,
            width: 120,
            height: 120,
            rotation: 0,
            content,
            createdBy: bot.id,
            zIndex,
          });
        }
      }, 2000 + idx * 800 + Math.random() * 2000);

      timersRef.current.push(timer);
    });
  }, [roomId, addDanmaku, elements]);

  const stopBots = useCallback(() => {
    timersRef.current.forEach((t) => clearInterval(t));
    timersRef.current = [];

    if (roomId) {
      const room = mockRoomServer.getRoom(roomId);
      if (room) {
        botsRef.current.forEach((bot) => room.removeUser(bot.id));
      }
    }
    botsRef.current = [];
  }, [roomId]);

  useEffect(() => {
    if (roomId) {
      startBots();
    }
    return () => {
      stopBots();
    };
  }, [roomId, startBots, stopBots]);

  return { startBots, stopBots, bots: botsRef.current };
}
