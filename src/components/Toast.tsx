import React from 'react';
import { CheckCircle2, AlertCircle, Info, X, Sparkles } from 'lucide-react';

export type ToastType = 'success' | 'info' | 'error' | 'achievement';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  duration?: number;
}

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 inset-x-4 sm:inset-x-auto sm:right-4 z-70 flex flex-col space-y-2 pointer-events-none max-w-sm ml-auto">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-center justify-between p-3.5 rounded-2xl border shadow-2xl backdrop-blur-md transition-all animate-bounce-subtle ${
            t.type === 'success'
              ? 'bg-slate-900/95 border-emerald-500/40 text-white shadow-emerald-500/10'
              : t.type === 'error'
              ? 'bg-slate-900/95 border-rose-500/40 text-white shadow-rose-500/10'
              : t.type === 'achievement'
              ? 'bg-gradient-to-r from-indigo-900/95 via-purple-900/95 to-slate-900/95 border-amber-400/50 text-white shadow-amber-500/20'
              : 'bg-slate-900/95 border-indigo-500/40 text-white shadow-indigo-500/10'
          }`}
        >
          <div className="flex items-center space-x-2.5 min-w-0 pr-2">
            {t.type === 'success' && (
              <div className="w-7 h-7 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            )}
            {t.type === 'error' && (
              <div className="w-7 h-7 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                <AlertCircle className="w-4 h-4" />
              </div>
            )}
            {t.type === 'achievement' && (
              <div className="w-7 h-7 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 animate-spin" />
              </div>
            )}
            {t.type === 'info' && (
              <div className="w-7 h-7 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
                <Info className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              {t.title && <p className="text-xs font-bold text-white truncate leading-tight">{t.title}</p>}
              <p className="text-xs text-slate-200 leading-snug">{t.message}</p>
            </div>
          </div>
          <button
            onClick={() => onDismiss(t.id)}
            aria-label="Fechar notificação"
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
