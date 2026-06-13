import { useEffect, useState } from 'react';
import { useUiStore } from '@/store/useUiStore';
import { CheckCircle, AlertTriangle, XCircle, Info, X } from 'lucide-react';

const TYPE_CONFIG = {
  info: {
    icon: Info,
    bg: 'bg-blue-500/15',
    border: 'border-blue-500/30',
    color: 'text-blue-300',
    iconColor: 'text-blue-400',
  },
  warning: {
    icon: AlertTriangle,
    bg: 'bg-amber-500/15',
    border: 'border-amber-500/30',
    color: 'text-amber-300',
    iconColor: 'text-amber-400',
  },
  error: {
    icon: XCircle,
    bg: 'bg-red-500/15',
    border: 'border-red-500/30',
    color: 'text-red-300',
    iconColor: 'text-red-400',
  },
  success: {
    icon: CheckCircle,
    bg: 'bg-emerald-500/15',
    border: 'border-emerald-500/30',
    color: 'text-emerald-300',
    iconColor: 'text-emerald-400',
  },
} as const;

export default function Toast() {
  const toastMessage = useUiStore((s) => s.toastMessage);
  const toastType = useUiStore((s) => s.toastType);
  const hideToast = useUiStore((s) => s.hideToast);
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!toastMessage) {
      setVisible(false);
      setLeaving(false);
      return;
    }

    setVisible(true);
    setLeaving(false);

    const leaveTimer = setTimeout(() => {
      setLeaving(true);
    }, 2600);

    const hideTimer = setTimeout(() => {
      hideToast();
    }, 3000);

    return () => {
      clearTimeout(leaveTimer);
      clearTimeout(hideTimer);
    };
  }, [toastMessage, hideToast]);

  if (!visible || !toastMessage) return null;

  const config = TYPE_CONFIG[toastType];
  const Icon = config.icon;

  return (
    <div className="fixed bottom-6 right-6 z-[300] pointer-events-none">
      <div
        className={`
          flex items-center gap-2 px-4 py-3 rounded-xl
          backdrop-blur-md shadow-xl border
          ${config.bg} ${config.border} ${config.color}
          ${leaving ? 'animate-toast-out' : 'animate-toast-in'}
        `}
        style={{ minWidth: 280, maxWidth: 400 }}
      >
        <Icon size={16} className={config.iconColor} />
        <span className="text-sm font-medium flex-1">{toastMessage}</span>
        <button
          onClick={hideToast}
          className="pointer-events-auto text-white/40 hover:text-white/70 transition-colors"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
