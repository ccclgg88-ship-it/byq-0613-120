import type {
  BoardElement,
  BroadcastItem,
  DanmakuItem,
  Operation,
  OpType,
  SyncResult,
  User,
} from '../types';
import { genOpId } from '../utils/id';

const MAX_OP_LOG = 2000;
const MAX_DANMAKU = 100;
const MAX_USERS = 30;

export type RoomEventHandler = (op: Operation) => void;

class RoomInstance {
  roomId: string;
  users: Map<string, User> = new Map();
  elements: Map<string, BoardElement> = new Map();
  opLog: Operation[] = [];
  danmakuQueue: DanmakuItem[] = [];
  activeBroadcast: BroadcastItem | null = null;
  opIdCounter: number = 0;
  private listeners: Set<RoomEventHandler> = new Set();

  constructor(roomId: string) {
    this.roomId = roomId;
  }

  get userCount(): number {
    return this.users.size;
  }

  get maxUsers(): number {
    return MAX_USERS;
  }

  isFull(): boolean {
    return this.userCount >= MAX_USERS;
  }

  addUser(user: User): boolean {
    if (this.isFull()) return false;
    this.users.set(user.id, user);
    this.pushOp({
      type: 'USER_JOIN',
      payload: user,
      userId: user.id,
    });
    return true;
  }

  removeUser(userId: string) {
    const user = this.users.get(userId);
    if (user) {
      this.users.delete(userId);
      this.pushOp({
        type: 'USER_LEAVE',
        payload: user,
        userId,
      });
    }
  }

  getUsers(): User[] {
    return Array.from(this.users.values());
  }

  getElements(): BoardElement[] {
    return Array.from(this.elements.values());
  }

  getDanmaku(limit = 50): DanmakuItem[] {
    return this.danmakuQueue.slice(-limit);
  }

  subscribe(handler: RoomEventHandler): () => void {
    this.listeners.add(handler);
    return () => this.listeners.delete(handler);
  }

  getOpsAfter(lastOpId: string): Operation[] {
    if (!lastOpId) return [...this.opLog];
    const idx = this.opLog.findIndex((op) => op.id === lastOpId);
    if (idx === -1) return [...this.opLog];
    return this.opLog.slice(idx + 1);
  }

  applyElementCreate(
    userId: string,
    element: Omit<BoardElement, 'version' | 'updatedAt' | 'updatedBy'>,
  ): SyncResult {
    const fullElement: BoardElement = {
      ...element,
      version: 1,
      updatedAt: Date.now(),
      updatedBy: userId,
    };
    this.elements.set(element.id, fullElement);
    const op = this.pushOp({
      type: 'ELEMENT_CREATE',
      payload: fullElement,
      userId,
    });
    return { success: true, ackOpId: op.id };
  }

  applyElementUpdate(
    userId: string,
    elementId: string,
    patch: Partial<BoardElement>,
    expectedVersion: number,
  ): SyncResult {
    const current = this.elements.get(elementId);
    if (!current) {
      return { success: false };
    }
    if (current.version !== expectedVersion) {
      return {
        success: false,
        conflict: { elementId, latest: { ...current } },
      };
    }
    const updated: BoardElement = {
      ...current,
      ...patch,
      id: elementId,
      version: current.version + 1,
      updatedAt: Date.now(),
      updatedBy: userId,
    };
    this.elements.set(elementId, updated);
    const op = this.pushOp({
      type: 'ELEMENT_UPDATE',
      payload: updated,
      userId,
      version: updated.version,
    });
    return { success: true, ackOpId: op.id };
  }

  applyElementDelete(userId: string, elementId: string): SyncResult {
    if (!this.elements.has(elementId)) {
      return { success: false };
    }
    this.elements.delete(elementId);
    const op = this.pushOp({
      type: 'ELEMENT_DELETE',
      payload: { id: elementId },
      userId,
    });
    return { success: true, ackOpId: op.id };
  }

  sendDanmaku(danmaku: DanmakuItem): SyncResult {
    this.danmakuQueue.push(danmaku);
    if (this.danmakuQueue.length > MAX_DANMAKU) {
      this.danmakuQueue.splice(0, this.danmakuQueue.length - MAX_DANMAKU);
    }
    const op = this.pushOp({
      type: 'DANMAKU_SEND',
      payload: danmaku,
      userId: danmaku.userId,
    });
    return { success: true, ackOpId: op.id };
  }

  sendBroadcast(broadcast: BroadcastItem): SyncResult {
    this.activeBroadcast = broadcast;
    const op = this.pushOp({
      type: 'BROADCAST_SEND',
      payload: broadcast,
      userId: broadcast.userId,
    });
    setTimeout(() => {
      if (this.activeBroadcast?.id === broadcast.id) {
        this.activeBroadcast = null;
      }
    }, broadcast.duration);
    return { success: true, ackOpId: op.id };
  }

  private pushOp(op: {
    type: OpType;
    payload: any;
    userId: string;
    version?: number;
  }): Operation {
    this.opIdCounter += 1;
    const operation: Operation = {
      id: genOpId(this.opIdCounter),
      type: op.type,
      roomId: this.roomId,
      userId: op.userId,
      payload: op.payload,
      version: op.version,
      timestamp: Date.now(),
    };
    this.opLog.push(operation);
    if (this.opLog.length > MAX_OP_LOG) {
      this.opLog.splice(0, this.opLog.length - MAX_OP_LOG);
    }
    this.broadcast(operation);
    return operation;
  }

  private broadcast(op: Operation) {
    this.listeners.forEach((handler) => {
      try {
        handler(op);
      } catch (e) {
        // ignore
      }
    });
  }
}

export class MockRoomServer {
  private rooms: Map<string, RoomInstance> = new Map();

  private constructor() {}

  private static _instance: MockRoomServer;

  static get instance(): MockRoomServer {
    if (!MockRoomServer._instance) {
      MockRoomServer._instance = new MockRoomServer();
    }
    return MockRoomServer._instance;
  }

  getOrCreateRoom(roomId: string): RoomInstance {
    if (!this.rooms.has(roomId)) {
      this.rooms.set(roomId, new RoomInstance(roomId));
    }
    return this.rooms.get(roomId)!;
  }

  roomExists(roomId: string): boolean {
    return this.rooms.has(roomId);
  }

  getRoom(roomId: string): RoomInstance | undefined {
    return this.rooms.get(roomId);
  }

  joinRoom(
    roomId: string,
    user: User,
  ): {
    success: boolean;
    room?: RoomInstance;
    reason?: 'FULL';
  } {
    const room = this.getOrCreateRoom(roomId);
    if (room.isFull() && !room.users.has(user.id)) {
      return { success: false, reason: 'FULL' };
    }
    room.addUser(user);
    return { success: true, room };
  }

  leaveRoom(roomId: string, userId: string) {
    const room = this.rooms.get(roomId);
    if (room) {
      room.removeUser(userId);
    }
  }
}

export const mockRoomServer = MockRoomServer.instance;
