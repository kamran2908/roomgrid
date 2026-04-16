import { useTimetableStore } from '../store/timetableStore';
import { isSupabaseEnabled } from '../lib/supabase';
import { Database, Wifi, WifiOff, CloudOff } from 'lucide-react';

export default function LiveIndicator() {
  const status = useTimetableStore((s) => s.connectionStatus);

  if (!isSupabaseEnabled) {
    return (
      <span className="flex items-center gap-1.5 text-xs text-slate-500 select-none">
        <Database size={12} />
        Local
      </span>
    );
  }

  const config = {
    live: {
      dot: 'bg-emerald-400',
      pulse: true,
      text: 'text-emerald-400',
      label: 'Live',
      icon: Wifi,
    },
    connecting: {
      dot: 'bg-amber-400',
      pulse: true,
      text: 'text-amber-400',
      label: 'Syncing…',
      icon: Wifi,
    },
    offline: {
      dot: 'bg-amber-500',
      pulse: false,
      text: 'text-amber-400',
      label: 'DB Connected',
      icon: Database,
    },
  }[status] || { dot: 'bg-slate-600', pulse: false, text: 'text-slate-500', label: '…', icon: CloudOff };

  const Icon = config.icon;

  return (
    <span className={`flex items-center gap-1.5 text-xs ${config.text} select-none`}>
      <span className="relative flex items-center justify-center w-3 h-3">
        <span className={`w-2 h-2 rounded-full inline-block ${config.dot}`} />
        {config.pulse && (
          <span className={`absolute w-3 h-3 rounded-full ${config.dot} opacity-40 animate-ping`} />
        )}
      </span>
      {config.label}
    </span>
  );
}
