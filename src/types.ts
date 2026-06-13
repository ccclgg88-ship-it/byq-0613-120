export interface User {
  id: string;
  name: string;
  avatar: string;
  role: 'HOST' | 'MEMBER';
  joinedAt: number;
  color: string;
}

export interface BoardElement {
  id: string;
  type: 'sticker' | 'text' | 'rect';
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  content: string;
  createdBy: string;
  updatedBy: string;
  version: number;
  updatedAt: number;
  zIndex: number;
}

export interface DanmakuItem {
  id: string;
  userId: string;
  userName: string;
  userColor: string;
  content: string;
  timestamp: number;
}

export interface BroadcastItem {
  id: string;
  userId: string;
  userName: string;
  content: string;
  timestamp: number;
  duration: number;
}

export type OpType =
  | 'ELEMENT_CREATE'
  | 'ELEMENT_UPDATE'
  | 'ELEMENT_DELETE'
  | 'DANMAKU_SEND'
  | 'BROADCAST_SEND'
  | 'USER_JOIN'
  | 'USER_LEAVE';

export interface Operation {
  id: string;
  type: OpType;
  roomId: string;
  userId: string;
  payload: any;
  version?: number;
  timestamp: number;
}

export interface SyncResult {
  success: boolean;
  conflict?: { elementId: string; latest: BoardElement };
  latestSnapshot?: BoardElement[];
  ackOpId?: string;
}

export type NetworkQuality = 'EXCELLENT' | 'GOOD' | 'POOR' | 'OFFLINE';

export interface NetworkStatus {
  quality: NetworkQuality;
  rtt: number;
  packetLoss: number;
  isDegraded: boolean;
}

export interface RoomState {
  roomId: string;
  users: Map<string, User>;
  elements: Map<string, BoardElement>;
  opLog: Operation[];
  danmakuQueue: DanmakuItem[];
  activeBroadcast: BroadcastItem | null;
  maxUsers: number;
  opIdCounter: number;
}

export type ElementType = 'sticker' | 'text' | 'rect';

export interface ConflictInfo {
  elementId: string;
  timestamp: number;
}
