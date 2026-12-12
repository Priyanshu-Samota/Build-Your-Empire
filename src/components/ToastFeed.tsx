import React from 'react';
import { BookOpen, CheckCircle2, Info, AlertCircle } from 'lucide-react';
import { ToastNotification } from '../types/game';

interface ToastFeedProps {
  toasts: ToastNotification[];
  onDismiss: (id: string) => void;
}

export const ToastFeed: React.FC<ToastFeedProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 flex flex-col gap-2 w-[calc(100%-2rem)] max-w-md pointer-events-none">
      {toasts.map((t) => {
        const styles =
          t.kind === 'principle'
            ? 'bg-slate-900 text-white border-slate-700'
            : t.kind === 'success'
            ? 'bg-emerald-900 text-white border-emerald-700'
            : t.kind === 'warning'
            ? 'bg-amber-950 text-amber-50 border-amber-700'
            : 'bg-white text-slate-900 border-slate-300';

        const icon =
          t.kind === 'principle' ? (
            <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
          ) : t.kind === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : t.kind === 'warning' ? (
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-sky-600 shrink-0" />
          );

        return (
          <div
            key={t.id}
            onClick={() => onDismiss(t.id)}
            className={`pointer-events-auto cursor-pointer px-4 py-2.5 rounded-xl border shadow-lg flex items-start gap-2.5 transition-all ${styles}`}
          >
            <div className="mt-0.5">{icon}</div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold leading-snug">{t.title}</div>
              <div className="text-xs opacity-90 leading-snug mt-0.5">{t.message}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
