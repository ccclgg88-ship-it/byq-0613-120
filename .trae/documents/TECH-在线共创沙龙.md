## 1. 架构设计

```mermaid
flowchart TB
    subgraph "Frontend (React 18)"
        A["UI Components Layer"]
        B["State Layer (Zustand)"]
        C["Sync Engine (模拟WebSocket)"]
        D["Network Monitor"]
    end
    subgraph "Mock Backend (同进程模拟)"
        E["Room Manager"]
        F["Operation Log (OpLog)"]
        G["Version Vector"]
        H["Danmaku Queue"]
    end
    subgraph "Data Layer"
        I["LocalStorage 离线缓存"]
        J["IndexedDB 操作日志持久化"]
    end
    A --> B
    B --> C
    C --> E
    E --> F
    E --> G
    E --> H
    B --> I
    C --> D
    D --> B
```

---

## 2. 技术描述

- **Frontend**：React@18 + TypeScript + Vite
- **样式方案**：TailwindCSS@3 + CSS Variables + 自定义动画
- **状态管理**：Zustand（轻量，支持中间件）
- **协作同步**：自定义 OpLog + 版本号机制（模拟 CRDT 简化版）
- **实时通信**：本地 EventEmitter 模拟 WebSocket（带人为延迟/丢包模拟）
- **图标库**：Lucide React
- **字体**：Google Fonts 加载 Space Grotesk + JetBrains Mono
- **后端**：无真实后端，同进程模拟 RoomServer（包含广播、冲突判断、重连补偿逻辑）
- **测试数据**：内置 3 个模拟机器人用户持续产生操作以展示多人效果

---

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| `/` | 房间入口页（输入房间号 + 昵称） |
| `/room/:roomId` | 沙龙主界面（画板 + 弹幕 + 成员列表） |
| `/debug` | 开发者控制面板（模拟网络、模拟多人、强制降级） |

---

## 4. 核心类型定义（TypeScript）

```typescript
// === 基础实体 ===
interface User {
  id: string;
  name: string;
  avatar: string;      // emoji 作为头像
  role: 'HOST' | 'MEMBER';
  joinedAt: number;
  color: string;       // 用户专属高亮色，用于光标和元素归属
}

interface BoardElement {
  id: string;
  type: 'sticker' | 'text' | 'rect';
  x: number; y: number;
  width: number; height: number;
  rotation: number;
  content: string;      // sticker: emoji/图片key, text: 文字内容, rect: 颜色
  createdBy: string;    // userId
  updatedBy: string;
  version: number;      // 乐观锁版本号
  updatedAt: number;
  zIndex: number;
}

interface DanmakuItem {
  id: string;
  userId: string;
  userName: string;
  userColor: string;
  content: string;
  timestamp: number;
}

interface BroadcastItem {
  id: string;
  userId: string;
  userName: string;
  content: string;
  timestamp: number;
  duration: number;     // 默认 5000ms
}

// === 操作日志（用于同步与补偿）===
type OpType = 'ELEMENT_CREATE' | 'ELEMENT_UPDATE' | 'ELEMENT_DELETE' |
              'DANMAKU_SEND' | 'BROADCAST_SEND' | 'USER_JOIN' | 'USER_LEAVE';

interface Operation {
  id: string;           // opId，单调递增
  type: OpType;
  roomId: string;
  userId: string;
  payload: any;
  version: number;      // 针对 ELEMENT_UPDATE 的版本检查
  timestamp: number;
}

// === 同步相关 ===
interface SyncResult {
  success: boolean;
  conflict?: { elementId: string; latest: BoardElement };
  latestSnapshot?: BoardElement[];
  ackOpId?: string;
}

// === 网络状态 ===
type NetworkQuality = 'EXCELLENT' | 'GOOD' | 'POOR' | 'OFFLINE';
interface NetworkStatus {
  quality: NetworkQuality;
  rtt: number;          // ms
  packetLoss: number;   // 0~1
  isDegraded: boolean;  // 降级模式标记
}
```

---

## 5. 同步引擎与冲突处理

**核心流程（ELEMENT_UPDATE 场景）：**

```mermaid
sequenceDiagram
    participant U as UserA
    participant S as SyncEngine
    participant R as RoomServer
    participant O as Others

    U->>S: updateElement(elId, patch, localVersion=v)
    S->>S: 乐观更新本地状态 + 标记 pending
    S->>R: sendOp(type=UPDATE, elId, patch, version=v)
    R->>R: 从 elementRepo 取最新版本 V_server
    alt V_server == v (无冲突)
        R->>R: 应用 patch，版本号 +1
        R-->>S: ACK { success: true, newVersion: v+1 }
        R->>O: BROADCAST op
        S->>S: 清除 pending 标记，更新本地版本
    else V_server > v (冲突!)
        R-->>S: NACK { conflict, latest: fullElement }
        S->>S: 回滚本地变更 + 应用 latest 全量覆盖
        S->>U: 触发冲突 Toast 提示
    end
```

**断线重连补偿机制：**
1. 客户端维护 `lastAckOpId`（最后确认收到的 op）
2. 重连时发送 `SYNC(lastAckOpId)` 请求
3. 服务器返回从 `lastAckOpId+1` 到当前所有 op 的列表（最多回溯 2000 条）
4. 客户端按顺序 apply 所有 op，完成后再开始接收实时流

---

## 6. 数据模型与 Mock 服务器

### 6.1 内存存储结构

```
RoomState {
  roomId: string;
  users: Map<userId, User>;
  elements: Map<elementId, BoardElement>;
  opLog: Operation[];               // 环形缓冲区，最大 2000 条
  danmakuQueue: DanmakuItem[];      // 环形缓冲区，最大 100 条
  activeBroadcast: BroadcastItem | null;
  maxUsers: 30;
  opIdCounter: number;
}
```

### 6.2 模拟多人效果策略

- 启动时自动 spawn 3 个 BotUser（小A、小B、小C）
- BotUser 每隔 1500~4000ms 随机执行：移动元素 / 发弹幕 / 贴新贴纸
- 人为制造 2 次/分钟的"冲突事件"以触发提示 UI
- Bot 用户动作有颜色区分，方便观察归属

### 6.3 网络模拟（Debug 面板）

| 控制项 | 效果 |
|--------|------|
| RTT 滑块 | 0ms ~ 2000ms 模拟延迟 |
| 丢包率滑块 | 0% ~ 50% 随机丢包 |
| 强制降级按钮 | 立即进入降级模式 |
| 断线 3 秒按钮 | 模拟断线后自动重连 |
| +10 人 / -10 人 | 动态增减模拟用户 |

---

## 7. 文件结构

```
src/
├── main.tsx
├── App.tsx
├── types.ts                # 全局类型定义
├── pages/
│   ├── EntryPage.tsx       # 房间入口
│   └── SalonPage.tsx       # 沙龙主界面
├── components/
│   ├── board/
│   │   ├── Board.tsx            # 画板容器 + 网格
│   │   ├── BoardElement.tsx     # 单元素渲染 + 拖拽
│   │   ├── Toolbar.tsx          # 左侧工具栏
│   │   └── StickerPicker.tsx    # 贴纸面板
│   ├── danmaku/
│   │   ├── DanmakuArea.tsx      # 弹幕区
│   │   └── DanmakuInput.tsx     # 弹幕输入框
│   ├── room/
│   │   ├── MemberList.tsx       # 成员列表
│   │   ├── BroadcastBar.tsx     # 广播置顶条
│   │   └── RoomHeader.tsx       # 顶部栏（房间号+人数）
│   ├── status/
│   │   ├── NetworkIndicator.tsx # 网络状态灯
│   │   ├── ConflictToast.tsx    # 冲突提示
│   │   ├── DegradeBanner.tsx    # 降级提示条
│   │   └── ReconnectMask.tsx    # 断线重连遮罩
│   └── debug/
│       └── DebugPanel.tsx       # 开发者控制面板
├── store/
│   ├── useRoomStore.ts      # Room 全局状态
│   ├── useBoardStore.ts     # 画板元素状态
│   └── useUiStore.ts        # UI 显示状态
├── sync/
│   ├── MockRoomServer.ts    # 模拟房间服务（单例）
│   ├── SyncEngine.ts        # 同步引擎（客户端侧）
│   └── NetworkSimulator.ts  # 网络模拟器
├── hooks/
│   ├── useDrag.ts           # 拖拽 hook
│   ├── useNetworkQuality.ts # 网络质量检测 hook
│   └── useBotUsers.ts       # 机器人用户 hook
└── utils/
    ├── id.ts                # id 生成
    ├── color.ts             # 颜色工具
    └── opLog.ts             # 操作日志工具
```

---

## 8. 性能与降级策略

| 场景 | 策略 |
|------|------|
| 元素过多(>200) | 离屏 Canvas 预渲染 + 视口裁剪 |
| 弹幕刷屏 | requestAnimationFrame 合并渲染，GPU 加速 transform |
| 弱网降级(RTT>800ms 或 丢包>15%) | 暂停弹幕动画、停止 Bot 用户高频操作、仅保留画板+广播 |
| 断线检测 | 心跳 5s 一次，连续 3 次未响应判定断线，指数退避重连(1s,2s,4s,8s,max16s) |
| 版本冲突 | 服务器版本权威，客户端自动回滚并 toast 提示，不弹窗阻断流程 |
