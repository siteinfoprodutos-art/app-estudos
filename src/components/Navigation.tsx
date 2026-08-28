import React from 'react';
import { Home, CheckSquare, Timer, Calendar, BarChart3 } from 'lucide-react';
import { TabType } from '../types';

interface NavigationProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
  pendingTasksCount: number;
}

export const Navigation: React.FC<NavigationProps> = ({
  currentTab,
  onSelectTab,
  pendingTasksCount,
}) => {
  const navItems = [
    { id: 'dashboard' as TabType, label: 'Início', icon: Home },
    { id: 'tasks' as TabType, label: 'Tarefas', icon: CheckSquare, badge: pendingTasksCount },
    { id: 'focus' as TabType, label: 'Foco', icon: Timer, highlight: true },
    { id: 'planning' as TabType, label: 'Planejamento', icon: Calendar },
    { id: 'progress' as TabType, label: 'Progresso', icon: BarChart3 },
  ];

  return (
    <nav 
      className="fixed bottom-0 left-0 right-0 z-40 bg-slate-950/95 backdrop-blur-xl border-t border-slate-800/80 pb-safe shadow-2xl"
      role="navigation"
      aria-label="Navegação Principal"
    >
      <div className="max-w-md mx-auto flex items-center justify-around px-2 py-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;

          if (item.highlight) {
            return (
              <button
                key={item.id}
                id={`nav-btn-${item.id}`}
                onClick={() => onSelectTab(item.id)}
                aria-label={`Aba ${item.label} (Cronômetro Pomodoro)`}
                aria-current={isActive ? 'page' : undefined}
                className="relative -top-3 flex flex-col items-center group focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 rounded-2xl min-w-[54px] min-h-[54px] justify-center cursor-pointer"
              >
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 shadow-lg ${
                    isActive
                      ? 'bg-gradient-to-tr from-indigo-500 to-cyan-400 text-white shadow-indigo-500/50 scale-105 ring-2 ring-indigo-300/40'
                      : 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 group-hover:bg-indigo-600/50 group-active:scale-95'
                  }`}
                >
                  <Icon className="w-6 h-6 stroke-[2.3]" />
                </div>
                <span
                  className={`text-[11px] font-semibold mt-0.5 tracking-tight transition-colors ${
                    isActive ? 'text-indigo-400 font-bold' : 'text-slate-400 group-hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          }

          return (
            <button
              key={item.id}
              id={`nav-btn-${item.id}`}
              onClick={() => onSelectTab(item.id)}
              aria-label={`Aba ${item.label}${item.badge ? `, ${item.badge} pendentes` : ''}`}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center min-w-[48px] min-h-[48px] py-1 px-2 rounded-xl transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 cursor-pointer active:scale-95 ${
                isActive ? 'text-indigo-400' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="relative flex items-center justify-center">
                <Icon className={`w-5 h-5 stroke-[2] transition-transform ${isActive ? 'scale-110 stroke-[2.4]' : ''}`} />
                {item.badge !== undefined && item.badge > 0 && (
                  <span 
                    className="absolute -top-1.5 -right-2.5 bg-indigo-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center border-2 border-slate-950 shadow-sm"
                    aria-label={`${item.badge} itens pendentes`}
                  >
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
              </div>
              <span
                className={`text-[11px] font-medium mt-1 tracking-tight ${
                  isActive ? 'font-bold text-indigo-400' : 'text-slate-400'
                }`}
              >
                {item.label}
              </span>
              {isActive && (
                <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full mt-0.5" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
