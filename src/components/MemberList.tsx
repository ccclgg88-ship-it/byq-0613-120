import { useRoomStore } from '@/store/useRoomStore';
import { Crown } from 'lucide-react';

export default function MemberList() {
  const users = useRoomStore((s) => s.users);
  const currentUser = useRoomStore((s) => s.currentUser);
  const userList = Array.from(users.values()).sort((a, b) => {
    if (a.role === 'HOST') return -1;
    if (b.role === 'HOST') return 1;
    return a.joinedAt - b.joinedAt;
  });

  return (
    <div className="flex flex-col h-full">
      <div className="px-3 py-2 border-b border-white/10 flex items-center justify-between">
        <span className="text-xs font-medium text-white/60 uppercase tracking-wider">
          成员
        </span>
        <span className="text-xs text-white/40 font-mono">
          {users.size}/30
        </span>
      </div>
      <div className="flex-1 overflow-y-auto py-1">
        {userList.map((user) => {
          const isMe = user.id === currentUser?.id;
          return (
            <div
              key={user.id}
              className="flex items-center gap-2 px-3 py-1.5 hover:bg-white/5 rounded-lg transition-colors"
            >
              <div className="relative shrink-0">
                <span className="text-lg">{user.avatar}</span>
                <span
                  className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full border border-slate-900"
                  style={{ backgroundColor: '#34D399' }}
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1">
                  <span
                    className="text-xs font-medium truncate"
                    style={{ color: user.color }}
                  >
                    {user.name}
                  </span>
                  {user.role === 'HOST' && (
                    <Crown size={12} className="text-amber-400 shrink-0" />
                  )}
                  {isMe && (
                    <span className="text-[10px] text-white/30">(我)</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
