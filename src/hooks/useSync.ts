import { useEffect, useRef, useCallback } from 'react';
import { useBoardStore } from '@/store/useBoardStore';
import { useRoomStore } from '@/store/useRoomStore';
import { useUiStore } from '@/store/useUiStore';
import { mockRoomServer } from '@/sync/MockRoomServer';
import { networkSimulator } from '@/sync/NetworkSimulator';
import type {
  BoardElement,
  DanmakuItem,
  BroadcastItem,
  Operation,
  User,
  ElementType,
} from '@/types';
import { genId } from '@/utils/id';

const DANMAKU_MAX = 50;
const DEGRADE_RTT_THRESHOLD = 300;
const POOR_RTT_THRESHOLD = 500;
const RECONNECT_DELAY_BASE = 1000;
const RECONNECT_MAX_DELAY = 8000;

export function useSync() {
  const roomIdRef = useRef<string | null>(null);
  const userIdRef = useRef<string | null>(null);
  const lastOpIdRef = useRef<string>('');
  const unsubscribeRef = useRef<(() => void) | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const reconnectDelayRef = useRef(RECONNECT_DELAY_BASE);
  const rttIntervalRef = useRef<number | null>(null);

  const setElements = useBoardStore((s) => s.setElements);
  const addElement = useBoardStore((s) => s.addElement);
  const updateElement = useBoardStore((s) => s.updateElement);
  const deleteElement = useBoardStore((s) => s.deleteElement);
  const addConflict = useBoardStore((s) => s.addConflict);
  const removePendingOp = useBoardStore((s) => s.removePendingOp);
  const resetBoard = useBoardStore((s) => s.reset);

  const setRoomId = useRoomStore((s) => s.setRoomId);
  const setCurrentUser = useRoomStore((s) => s.setCurrentUser);
  const setUsers = useRoomStore((s) => s.setUsers);
  const addUser = useRoomStore((s) => s.addUser);
  const removeUser = useRoomStore((s) => s.removeUser);
  const addDanmaku = useRoomStore((s) => s.addDanmaku);
  const setDanmakuList = useRoomStore((s) => s.setDanmakuList);
  const setActiveBroadcast = useRoomStore((s) => s.setActiveBroadcast);
  const setNetworkStatus = useRoomStore((s) => s.setNetworkStatus);
  const setConnected = useRoomStore((s) => s.setConnected);
  const incrementReconnectCount = useRoomStore((s) => s.incrementReconnectCount);
  const resetReconnectCount = useRoomStore((s) => s.resetReconnectCount);
  const resetRoom = useRoomStore((s) => s.reset);
  const networkStatus = useRoomStore((s) => s.networkStatus);

  const showToast = useUiStore((s) => s.showToast);
  const setShowReconnectMask = useUiStore((s) => s.setShowReconnectMask);

  const handleOp = useCallback((op: Operation) => {
    const userId = userIdRef.current;
    if (!userId) return;

    if (op.id > lastOpIdRef.current) {
      lastOpIdRef.current = op.id;
    }

    const currentNetworkStatus = useRoomStore.getState().networkStatus;

    switch (op.type) {
      case 'ELEMENT_CREATE': {
        const el = op.payload as BoardElement;
        addElement(el);
        break;
      }
      case 'ELEMENT_UPDATE': {
        const el = op.payload as BoardElement;
        updateElement(el.id, el);
        break;
      }
      case 'ELEMENT_DELETE': {
        deleteElement(op.payload.id);
        break;
      }
      case 'DANMAKU_SEND': {
        const danmaku = op.payload as DanmakuItem;
        if (!currentNetworkStatus.isDegraded) {
          addDanmaku(danmaku);
        }
        break;
      }
      case 'BROADCAST_SEND': {
        const broadcast = op.payload as BroadcastItem;
        setActiveBroadcast(broadcast);
        if (op.userId !== userId) {
          showToast(`📢 ${broadcast.userName}: ${broadcast.content}`, 'info');
        }
        break;
      }
      case 'USER_JOIN': {
        const user = op.payload as User;
        if (user.id !== userId) {
          addUser(user);
        }
        break;
      }
      case 'USER_LEAVE': {
        const user = op.payload as User;
        if (user.id !== userId) {
          removeUser(user.id);
        }
        break;
      }
    }
  }, [addElement, updateElement, deleteElement, addDanmaku, setActiveBroadcast, addUser, removeUser, showToast]);

  const measureNetwork = useCallback(async () => {
    const rtt = await networkSimulator.measureRtt();
    if (rtt < 0) {
      return;
    }

    let quality: 'EXCELLENT' | 'GOOD' | 'POOR' = 'EXCELLENT';
    let isDegraded = false;

    if (rtt >= POOR_RTT_THRESHOLD) {
      quality = 'POOR';
      isDegraded = true;
    } else if (rtt >= DEGRADE_RTT_THRESHOLD) {
      quality = 'GOOD';
      isDegraded = true;
    }

    const packetLoss = networkSimulator.getConfig().packetLoss;

    setNetworkStatus({
      quality,
      rtt: Math.round(rtt),
      packetLoss,
      isDegraded,
    });

    if (isDegraded && !networkStatus.isDegraded) {
      showToast('网络变差，已进入降级模式（弹幕暂停）', 'warning');
    } else if (!isDegraded && networkStatus.isDegraded) {
      showToast('网络恢复，弹幕已恢复', 'success');
    }
  }, [setNetworkStatus, showToast, networkStatus.isDegraded]);

  const doConnect = useCallback(async () => {
    const roomId = roomIdRef.current;
    const userId = userIdRef.current;
    if (!roomId || !userId) return false;

    try {
      const result = await networkSimulator.send(() => {
        const room = mockRoomServer.getRoom(roomId);
        if (!room) return null;

        const elements = room.getElements();
        const users = room.getUsers();
        const danmaku = room.getDanmaku(DANMAKU_MAX);
        const activeBroadcast = room.activeBroadcast;

        return { elements, users, danmaku, activeBroadcast };
      });

      if (!result) return false;

      setElements(result.elements);
      setUsers(result.users);
      setDanmakuList(result.danmaku);
      setActiveBroadcast(result.activeBroadcast);

      const room = mockRoomServer.getRoom(roomId);
      if (room) {
        lastOpIdRef.current = room.opLog.length > 0 ? room.opLog[room.opLog.length - 1].id : '';
        unsubscribeRef.current = room.subscribe(handleOp);
      }

      setConnected(true);
      setShowReconnectMask(false);
      resetReconnectCount();
      reconnectDelayRef.current = RECONNECT_DELAY_BASE;

      return true;
    } catch (e) {
      return false;
    }
  }, [setElements, setUsers, setDanmakuList, setActiveBroadcast, setConnected, setShowReconnectMask, resetReconnectCount, handleOp]);

  const scheduleReconnect = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
    }

    incrementReconnectCount();
    setShowReconnectMask(true);
    setConnected(false);

    const delay = reconnectDelayRef.current;
    reconnectDelayRef.current = Math.min(reconnectDelayRef.current * 2, RECONNECT_MAX_DELAY);

    reconnectTimerRef.current = window.setTimeout(async () => {
      const success = await doConnect();
      if (!success) {
        scheduleReconnect();
      } else {
        const roomId = roomIdRef.current;
        if (roomId) {
          const room = mockRoomServer.getRoom(roomId);
          if (room) {
            const missedOps = room.getOpsAfter(lastOpIdRef.current);
            missedOps.forEach((op) => handleOp(op));
          }
        }
      }
    }, delay);
  }, [incrementReconnectCount, setShowReconnectMask, setConnected, doConnect, handleOp]);

  const joinRoom = useCallback(async (roomId: string, user: User): Promise<boolean> => {
    roomIdRef.current = roomId;
    userIdRef.current = user.id;

    try {
      const result = await networkSimulator.send(() => {
        return mockRoomServer.joinRoom(roomId, user);
      });

      if (!result.success) {
        if (result.reason === 'FULL') {
          showToast('房间已满，无法加入', 'error');
        }
        return false;
      }

      setRoomId(roomId);
      setCurrentUser(user);

      const success = await doConnect();
      if (!success) {
        scheduleReconnect();
      }

      return true;
    } catch (e) {
      scheduleReconnect();
      return false;
    }
  }, [setRoomId, setCurrentUser, showToast, doConnect, scheduleReconnect]);

  const leaveRoom = useCallback(() => {
    const roomId = roomIdRef.current;
    const userId = userIdRef.current;

    if (roomId && userId) {
      mockRoomServer.leaveRoom(roomId, userId);
    }

    if (unsubscribeRef.current) {
      unsubscribeRef.current();
      unsubscribeRef.current = null;
    }

    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }

    if (rttIntervalRef.current) {
      clearInterval(rttIntervalRef.current);
      rttIntervalRef.current = null;
    }

    resetBoard();
    resetRoom();

    roomIdRef.current = null;
    userIdRef.current = null;
    lastOpIdRef.current = '';
  }, [resetBoard, resetRoom]);

  const sendElementCreate = useCallback(async (element: Omit<BoardElement, 'version' | 'updatedAt' | 'updatedBy'>) => {
    const userId = userIdRef.current;
    const roomId = roomIdRef.current;
    if (!userId || !roomId) return;

    const opId = genId('op_local');
    useBoardStore.getState().addPendingOp(opId);

    const optimisticElement: BoardElement = {
      ...element,
      version: 1,
      updatedAt: Date.now(),
      updatedBy: userId,
    };
    addElement(optimisticElement);

    try {
      await networkSimulator.send(() => {
        const room = mockRoomServer.getRoom(roomId);
        if (!room) throw new Error('Room not found');
        return room.applyElementCreate(userId, element);
      });
    } catch (e) {
      deleteElement(element.id);
      showToast('创建失败，请重试', 'error');
    } finally {
      removePendingOp(opId);
    }
  }, [addElement, deleteElement, removePendingOp, showToast]);

  const sendElementUpdate = useCallback(async (elementId: string, patch: Partial<BoardElement>, expectedVersion: number) => {
    const userId = userIdRef.current;
    const roomId = roomIdRef.current;
    if (!userId || !roomId) return;

    const opId = genId('op_local');
    useBoardStore.getState().addPendingOp(opId);

    const current = useBoardStore.getState().getElement(elementId);
    if (current) {
      updateElement(elementId, { ...patch, version: expectedVersion + 1, updatedBy: userId });
    }

    try {
      const result = await networkSimulator.send(() => {
        const room = mockRoomServer.getRoom(roomId);
        if (!room) throw new Error('Room not found');
        return room.applyElementUpdate(userId, elementId, patch, expectedVersion);
      });

      if (!result.success && result.conflict) {
        updateElement(elementId, result.conflict.latest);
        addConflict(elementId);
        showToast('该元素已被他人修改，以最新版本为准', 'warning');
      }
    } catch (e) {
      if (current) {
        updateElement(elementId, current);
      }
      showToast('更新失败，请重试', 'error');
    } finally {
      removePendingOp(opId);
    }
  }, [updateElement, addConflict, removePendingOp, showToast]);

  const sendElementDelete = useCallback(async (elementId: string) => {
    const userId = userIdRef.current;
    const roomId = roomIdRef.current;
    if (!userId || !roomId) return;

    const opId = genId('op_local');
    useBoardStore.getState().addPendingOp(opId);

    const current = useBoardStore.getState().getElement(elementId);
    deleteElement(elementId);

    try {
      await networkSimulator.send(() => {
        const room = mockRoomServer.getRoom(roomId);
        if (!room) throw new Error('Room not found');
        return room.applyElementDelete(userId, elementId);
      });
    } catch (e) {
      if (current) {
        addElement(current);
      }
      showToast('删除失败，请重试', 'error');
    } finally {
      removePendingOp(opId);
    }
  }, [deleteElement, addElement, removePendingOp, showToast]);

  const sendDanmaku = useCallback(async (content: string) => {
    const userId = userIdRef.current;
    const roomId = roomIdRef.current;
    const currentUser = useRoomStore.getState().currentUser;
    const currentNetworkStatus = useRoomStore.getState().networkStatus;
    if (!userId || !roomId || !currentUser) return;
    if (currentNetworkStatus.isDegraded) {
      showToast('网络较差，弹幕已暂停', 'warning');
      return;
    }

    const danmaku: DanmakuItem = {
      id: genId('dm'),
      userId,
      userName: currentUser.name,
      userColor: currentUser.color,
      content,
      timestamp: Date.now(),
    };

    addDanmaku(danmaku);

    try {
      await networkSimulator.send(() => {
        const room = mockRoomServer.getRoom(roomId);
        if (!room) throw new Error('Room not found');
        return room.sendDanmaku(danmaku);
      });
    } catch (e) {
      // ignore
    }
  }, [addDanmaku, showToast]);

  const sendBroadcast = useCallback(async (content: string) => {
    const userId = userIdRef.current;
    const roomId = roomIdRef.current;
    const currentUser = useRoomStore.getState().currentUser;
    if (!userId || !roomId || !currentUser) return;
    if (currentUser.role !== 'HOST') {
      showToast('只有主持人可以发广播', 'error');
      return;
    }

    const broadcast: BroadcastItem = {
      id: genId('bc'),
      userId,
      userName: currentUser.name,
      content,
      timestamp: Date.now(),
      duration: 5000,
    };

    setActiveBroadcast(broadcast);

    try {
      await networkSimulator.send(() => {
        const room = mockRoomServer.getRoom(roomId);
        if (!room) throw new Error('Room not found');
        return room.sendBroadcast(broadcast);
      });
    } catch (e) {
      showToast('广播发送失败', 'error');
    }
  }, [setActiveBroadcast, showToast]);

  useEffect(() => {
    const handleConnectionChange = (connected: boolean) => {
      if (!connected) {
        scheduleReconnect();
      }
    };

    const unsub = networkSimulator.onConnectionChange(handleConnectionChange);

    rttIntervalRef.current = window.setInterval(measureNetwork, 2000);

    return () => {
      unsub();
      if (rttIntervalRef.current) {
        clearInterval(rttIntervalRef.current);
      }
    };
  }, [scheduleReconnect, measureNetwork]);

  useEffect(() => {
    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }
    };
  }, []);

  const createElement = useCallback((type: ElementType, x: number, y: number, content: string) => {
    const currentUser = useRoomStore.getState().currentUser;
    if (!currentUser) return;

    const zIndex = useBoardStore.getState().getNextZIndex();

    let width = 120;
    let height = 120;

    if (type === 'text') {
      width = 200;
      height = 80;
    } else if (type === 'rect') {
      width = 180;
      height = 120;
    }

    const element = {
      id: genId('el'),
      type,
      x,
      y,
      width,
      height,
      rotation: 0,
      content,
      createdBy: currentUser.id,
      zIndex,
    };

    sendElementCreate(element);
  }, [sendElementCreate]);

  return {
    joinRoom,
    leaveRoom,
    createElement,
    sendElementUpdate,
    sendElementDelete,
    sendDanmaku,
    sendBroadcast,
  };
}
