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
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-slate-950/90 backdrop-blur-xl border-t border-slate-800/80 pb-safe">
      <div className="max-w-md mx-auto flex items-center justify-around px-2 py-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;

          if (item.highlight) {
            return (
              <button
                key={item.id}
                id={`nav-btn-${item.id}`}
                onClick={() => onSelectTab(item.id)}
                className="relative -top-2 flex flex-col items-center group focus:outline-none"
              >
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 shadow-lg ${
                    isActive
                      ? 'bg-gradient-to-tr from-indigo-500 to-cyan-400 text-white shadow-indigo-500/40 scale-105'
                      : 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 group-hover:bg-indigo-600/50'
                  }`}
                >
                  <Icon className="w-6 h-6 stroke-[2.2]" />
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
              className={`relative flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all duration-200 ${
                isActive ? 'text-indigo-400' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 stroke-[2] transition-transform ${isActive ? 'scale-110' : ''}`} />
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute -top-1 -right-2 bg-indigo-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center border-2 border-slate-950">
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
                <div className="w-1 h-1 bg-indigo-400 rounded-full mt-0.5" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
