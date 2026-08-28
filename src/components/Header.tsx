import React from 'react';
import { Settings, Flame } from 'lucide-react';
import { UserSettings } from '../types';

interface HeaderProps {
  settings: UserSettings;
  streak: number;
  onOpenSettings: () => void;
  onNavigateToProgress: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  streak,
  onOpenSettings,
  onNavigateToProgress,
}) => {
  return (
    <header className="sticky top-0 z-30 w-full bg-slate-950/80 backdrop-blur-md border-b border-slate-800/80 px-4 py-3">
      <div className="max-w-2xl mx-auto flex items-center justify-between">
        {/* Brand identity */}
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-cyan-500 p-0.5 shadow-md shadow-indigo-500/20 flex items-center justify-center">
            <div className="w-full h-full bg-slate-950/40 rounded-[10px] flex items-center justify-center text-lg font-bold text-white">
              {settings.avatar || '⚡'}
            </div>
          </div>
          <div>
            <div className="flex items-center space-x-1.5">
              <h1 className="text-base font-bold text-white tracking-tight font-heading leading-tight">
                AL Studio Foco
              </h1>
              <span className="text-[10px] font-semibold tracking-wide uppercase px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                Jovem
              </span>
            </div>
            <p className="text-xs text-slate-400 font-medium">
              Olá, {settings.userName || 'Estudante'}
            </p>
          </div>
        </div>

        {/* Action badges: Streak & Settings */}
        <div className="flex items-center space-x-2">
          <button
            id="header-streak-btn"
            onClick={onNavigateToProgress}
            title={`${streak} dias seguidos de foco`}
            className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 hover:bg-amber-500/20 transition-all text-xs font-semibold"
          >
            <Flame className="w-4 h-4 text-amber-400 animate-pulse fill-amber-400/30" />
            <span>{streak} {streak === 1 ? 'dia' : 'dias'}</span>
          </button>

          <button
            id="header-settings-btn"
            onClick={onOpenSettings}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors border border-transparent hover:border-slate-700 active:scale-95"
            aria-label="Configurações"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
};
