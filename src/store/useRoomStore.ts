import { create } from 'zustand';
import type { User, DanmakuItem, BroadcastItem, NetworkStatus } from '../types';

interface RoomState {
  roomId: string | null;
  currentUser: User | null;
  users: Map<string, User>;
  danmakuList: DanmakuItem[];
  activeBroadcast: BroadcastItem | null;
  networkStatus: NetworkStatus;
  isConnected: boolean;
  reconnectCount: number;

  setRoomId: (roomId: string) => void;
  setCurrentUser: (user: User) => void;
  setUsers: (users: User[]) => void;
  addUser: (user: User) => void;
  removeUser: (userId: string) => void;
  addDanmaku: (danmaku: DanmakuItem) => void;
  setDanmakuList: (list: DanmakuItem[]) => void;
  setActiveBroadcast: (broadcast: BroadcastItem | null) => void;
  setNetworkStatus: (status: NetworkStatus) => void;
  setConnected: (connected: boolean) => void;
  incrementReconnectCount: () => void;
  resetReconnectCount: () => void;
  reset: () => void;
}

export const useRoomStore = create<RoomState>((set) => ({
  roomId: null,
  currentUser: null,
  users: new Map(),
  danmakuList: [],
  activeBroadcast: null,
  networkStatus: {
    quality: 'EXCELLENT',
    rtt: 50,
    packetLoss: 0,
    isDegraded: false,
  },
  isConnected: true,
  reconnectCount: 0,

  setRoomId: (roomId) => set({ roomId }),
  setCurrentUser: (user) => set({ currentUser: user }),
  setUsers: (users) => {
    const map = new Map<string, User>();
    users.forEach((u) => map.set(u.id, u));
    set({ users: map });
  },
  addUser: (user) =>
    set((state) => {
      const newUsers = new Map(state.users);
      newUsers.set(user.id, user);
      return { users: newUsers };
    }),
  removeUser: (userId) =>
    set((state) => {
      const newUsers = new Map(state.users);
      newUsers.delete(userId);
      return { users: newUsers };
    }),
  addDanmaku: (danmaku) =>
    set((state) => {
      const newList = [...state.danmakuList, danmaku];
      if (newList.length > 100) {
        newList.splice(0, newList.length - 100);
      }
      return { danmakuList: newList };
    }),
  setDanmakuList: (list) => set({ danmakuList: list.slice(-100) }),
  setActiveBroadcast: (broadcast) => set({ activeBroadcast: broadcast }),
  setNetworkStatus: (status) => set({ networkStatus: status }),
  setConnected: (connected) => set({ isConnected: connected }),
  incrementReconnectCount: () =>
    set((state) => ({ reconnectCount: state.reconnectCount + 1 })),
  resetReconnectCount: () => set({ reconnectCount: 0 }),
  reset: () =>
    set({
      roomId: null,
      currentUser: null,
      users: new Map(),
      danmakuList: [],
      activeBroadcast: null,
      isConnected: true,
      reconnectCount: 0,
    }),
}));
