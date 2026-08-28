import React from 'react';
import {
  Play,
  CheckCircle2,
  Circle,
  Clock,
  Calendar as CalendarIcon,
  ArrowRight,
  BookOpen,
  AlertCircle,
  Award,
  AlertTriangle,
  Plus,
  Flame,
  History,
  Target,
  Zap,
  Sparkles
} from 'lucide-react';
import {
  Task,
  Category,
  PlanningEvent,
  UserSettings,
  TabType,
  EventType,
  FocusSession
} from '../types';
import { formatMinutes } from '../utils/gamification';

interface DashboardViewProps {
  settings: UserSettings;
  todayMinutes: number;
  tasks: Task[];
  events: PlanningEvent[];
  categories: Category[];
  sessions?: FocusSession[];
  streak?: number;
  onStartFocus: () => void;
  onToggleTask: (taskId: string) => void;
  onNavigate: (tab: TabType) => void;
  onStartFocusOnTask?: (task: Task) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  settings,
  todayMinutes,
  tasks,
  events,
  categories,
  sessions = [],
  streak = 0,
  onStartFocus,
  onToggleTask,
  onNavigate,
  onStartFocusOnTask,
}) => {
  const todayStr = new Date().toISOString().split('T')[0];

  // Date formatting in Portuguese
  const now = new Date();
  const dateFormatted = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(now);
  const capitalizedDate = dateFormatted.charAt(0).toUpperCase() + dateFormatted.slice(1);

  // Time-based greeting
  const currentHour = now.getHours();
  let greeting = 'Olá';
  if (currentHour >= 5 && currentHour < 12) {
    greeting = 'Bom dia';
  } else if (currentHour >= 12 && currentHour < 18) {
    greeting = 'Boa tarde';
  } else {
    greeting = 'Boa noite';
  }

  // Filter today's tasks & pending
  const todayTasks = tasks.filter((t) => t.date === todayStr);
  const overdueTasks = tasks.filter((t) => t.status !== 'concluida' && t.date < todayStr);
  const displayTasks = todayTasks.length > 0 ? todayTasks : tasks.filter((t) => t.status === 'pendente').slice(0, 4);

  const pendingTasks = tasks.filter((t) => t.status === 'pendente');
  const pendingCount = pendingTasks.length;
  const completedTodayCount = tasks.filter(
    (t) => t.status === 'concluida' && (!t.completedAt || t.completedAt.startsWith(todayStr))
  ).length;
  const totalCompletedTasks = tasks.filter((t) => t.status === 'concluida').length;

  // Próxima tarefa prioritária a fazer
  const nextTask = pendingTasks.sort((a, b) => {
    // Urgentes primeiro, depois por data
    const priorityWeight: Record<string, number> = { urgente: 4, alta: 3, media: 2, baixa: 1 };
    const diff = (priorityWeight[b.priority] || 1) - (priorityWeight[a.priority] || 1);
    if (diff !== 0) return diff;
    return a.date.localeCompare(b.date);
  })[0];

  // Última sessão de foco realizada
  const lastSession = sessions.length > 0
    ? [...sessions].sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return (b.endTime || '').localeCompare(a.endTime || '');
      })[0]
    : null;

  // Daily goal progress percentage
  const goalMin = Math.max(1, settings.dailyGoalMinutes || 60);
  const progressPercent = Math.min(100, Math.round((todayMinutes / goalMin) * 100));
  const isDailyGoalMet = todayMinutes >= goalMin;

  // Encouraging motivational copy
  let motivationalMessage = 'Inicie sua primeira sessão cronometrada para bater a meta de hoje!';
  if (isDailyGoalMet) {
    motivationalMessage = '🎉 Meta diária concluída! Excelente dedicação!';
  } else if (progressPercent >= 75) {
    motivationalMessage = `🔥 Quase lá! Faltam apenas ${goalMin - todayMinutes} min para bater a meta.`;
  } else if (progressPercent >= 40) {
    motivationalMessage = `Você já acumulou ${todayMinutes} min hoje. Continue no ritmo!`;
  } else if (progressPercent > 0) {
    motivationalMessage = `Ótimo começo! Faltam ${goalMin - todayMinutes} min para a meta.`;
  }

  // Next upcoming activity (event)
  const upcomingEvents = events
    .filter((e) => e.date >= todayStr)
    .sort((a, b) => a.date.localeCompare(b.date));
  const nextEvent = upcomingEvents[0];

  const getCategory = (catId?: string) => categories.find((c) => c.id === catId);

  const getEventTypeIcon = (type: EventType) => {
    switch (type) {
      case 'prova':
        return '📝';
      case 'trabalho':
        return '📚';
      case 'apresentacao':
        return '🎤';
      case 'entrega':
        return '📦';
      default:
        return '📌';
    }
  };

  const getEventTypeBadge = (type: EventType) => {
    switch (type) {
      case 'prova':
        return 'bg-rose-500/20 text-rose-300 border-rose-500/30';
      case 'trabalho':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/30';
      case 'apresentacao':
        return 'bg-purple-500/20 text-purple-300 border-purple-500/30';
      case 'entrega':
        return 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30';
      default:
        return 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30';
    }
  };

  return (
    <div className="space-y-5 pb-28 max-w-2xl mx-auto">
      {/* 1. Header greeting & Date */}
      <div className="flex items-center justify-between pt-1">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
            {capitalizedDate}
          </span>
          <h2 className="text-2xl font-extrabold text-white font-heading tracking-tight mt-0.5">
            {greeting}, {settings.userName || 'Estudante'}!
          </h2>
        </div>
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-500 p-0.5 shadow-md flex items-center justify-center">
          <div className="w-full h-full bg-slate-900 rounded-[14px] flex items-center justify-center text-xl">
            {settings.avatar || '⚡'}
          </div>
        </div>
      </div>

      {/* 2. Overdue Warning Banner if any */}
      {overdueTasks.length > 0 && (
        <div
          onClick={() => onNavigate('tasks')}
          className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-between cursor-pointer hover:bg-rose-500/20 transition-all"
        >
          <div className="flex items-center space-x-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span className="text-xs font-bold text-rose-200">
              Você tem {overdueTasks.length} {overdueTasks.length === 1 ? 'tarefa atrasada' : 'tarefas atrasadas'}
            </span>
          </div>
          <span className="text-xs font-bold text-rose-300 flex items-center space-x-1">
            <span>Ver</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>
      )}

      {/* 3. Main Daily Progress Card */}
      <div
        className={`relative overflow-hidden rounded-3xl border p-5 shadow-lg transition-all ${
          isDailyGoalMet
            ? 'bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-900 border-emerald-500/40'
            : 'bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/60 border-slate-800'
        }`}
      >
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-indigo-300 uppercase tracking-wide">
              Meta de estudo do dia
            </span>
            <div className="flex items-baseline space-x-2">
              <span className="text-3xl font-extrabold text-white font-heading">
                {progressPercent}%
              </span>
              <span className="text-xs text-slate-400 font-medium">
                ({todayMinutes} / {goalMin} min)
              </span>
            </div>
            <p className="text-xs font-medium text-slate-300 pt-1 flex items-center gap-1.5">
              {isDailyGoalMet ? (
                <Award className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
              )}
              <span>{motivationalMessage}</span>
            </p>
          </div>

          {/* Circular progress visual */}
          <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
              <path
                className="text-slate-800 stroke-current"
                strokeWidth="3.5"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className={`${
                  isDailyGoalMet ? 'text-emerald-400' : 'text-indigo-500'
                } stroke-current transition-all duration-700 ease-out`}
                strokeDasharray={`${progressPercent}, 100`}
                strokeWidth="3.5"
                strokeLinecap="round"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <span className="absolute text-xs font-bold text-white">
              {progressPercent}%
            </span>
          </div>
        </div>

        {/* Progress bar line */}
        <div className="mt-4 w-full bg-slate-800/80 rounded-full h-2 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ease-out ${
              isDailyGoalMet
                ? 'bg-gradient-to-r from-emerald-500 to-teal-300'
                : 'bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-400'
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* 4. Primary CTA Button: Começar Foco */}
      <button
        id="dashboard-start-focus-btn"
        onClick={onStartFocus}
        className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 text-white font-heading font-bold text-base shadow-xl shadow-indigo-500/25 flex items-center justify-center space-x-2.5 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer group"
      >
        <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center group-hover:scale-110 transition-transform">
          <Play className="w-4 h-4 fill-white text-white translate-x-0.5" />
        </div>
        <span className="text-base font-bold tracking-wide">🎯 Começar foco</span>
      </button>

      {/* 5. Métricas Rápidas: Tempo Hoje, Sequência, Concluídas & Pendentes */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {/* Tempo Hoje */}
        <div
          onClick={() => onNavigate('progress')}
          className="bg-slate-900/80 border border-slate-800/80 rounded-2xl p-3 flex flex-col justify-between cursor-pointer hover:border-slate-700 transition-colors"
        >
          <div className="flex items-center space-x-1.5 text-cyan-400">
            <Clock className="w-3.5 h-3.5" />
            <span className="text-[11px] font-semibold">Estudado</span>
          </div>
          <div className="mt-1.5">
            <div className="text-lg font-bold text-white font-heading leading-none">
              {todayMinutes}
              <span className="text-xs font-normal text-slate-400 ml-1">min</span>
            </div>
            <span className="text-[10px] text-slate-400">hoje</span>
          </div>
        </div>

        {/* Sequência (Streak) */}
        <div
          onClick={() => onNavigate('progress')}
          className="bg-slate-900/80 border border-amber-500/30 rounded-2xl p-3 flex flex-col justify-between cursor-pointer hover:border-amber-500/50 transition-colors"
        >
          <div className="flex items-center space-x-1.5 text-amber-400">
            <Flame className="w-3.5 h-3.5 fill-amber-400" />
            <span className="text-[11px] font-semibold">Sequência</span>
          </div>
          <div className="mt-1.5">
            <div className="text-lg font-bold text-white font-heading leading-none">
              {streak}
              <span className="text-xs font-normal text-amber-300 ml-1">{streak === 1 ? 'dia' : 'dias'}</span>
            </div>
            <span className="text-[10px] text-amber-400/80">ofensiva</span>
          </div>
        </div>

        {/* Tarefas Concluídas */}
        <div
          onClick={() => onNavigate('tasks')}
          className="bg-slate-900/80 border border-slate-800/80 rounded-2xl p-3 flex flex-col justify-between cursor-pointer hover:border-slate-700 transition-colors"
        >
          <div className="flex items-center space-x-1.5 text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span className="text-[11px] font-semibold">Concluídas</span>
          </div>
          <div className="mt-1.5">
            <div className="text-lg font-bold text-white font-heading leading-none">
              {completedTodayCount}
              <span className="text-xs font-normal text-slate-400 ml-1">hoje</span>
            </div>
            <span className="text-[10px] text-slate-400">({totalCompletedTasks} no total)</span>
          </div>
        </div>

        {/* Tarefas Pendentes */}
        <div
          onClick={() => onNavigate('tasks')}
          className="bg-slate-900/80 border border-slate-800/80 rounded-2xl p-3 flex flex-col justify-between cursor-pointer hover:border-slate-700 transition-colors"
        >
          <div className="flex items-center space-x-1.5 text-amber-400">
            <Circle className="w-3.5 h-3.5" />
            <span className="text-[11px] font-semibold">Pendentes</span>
          </div>
          <div className="mt-1.5">
            <div className="text-lg font-bold text-white font-heading leading-none">
              {pendingCount}
              <span className="text-xs font-normal text-slate-400 ml-1">a fazer</span>
            </div>
            <span className="text-[10px] text-slate-400">tarefas</span>
          </div>
        </div>
      </div>

      {/* 6. Card da Próxima Tarefa a Fazer */}
      {nextTask && (
        <div className="bg-slate-900/90 border border-indigo-500/25 rounded-3xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-1.5 text-indigo-400 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Próxima tarefa recomendada</span>
            </div>
            <button
              onClick={() => onNavigate('tasks')}
              className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center space-x-1"
            >
              <span>Ver lista</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-950/70 border border-slate-800">
            <div className="flex items-center space-x-3 overflow-hidden flex-1 min-w-0">
              <button
                onClick={() => onToggleTask(nextTask.id)}
                className="text-slate-400 hover:text-emerald-400 transition-colors shrink-0 p-0.5 cursor-pointer"
                title="Concluir tarefa"
              >
                <Circle className="w-5 h-5" />
              </button>
              <div className="truncate flex-1 min-w-0">
                <p className="text-xs font-bold text-white truncate">
                  {nextTask.title}
                </p>
                <div className="flex items-center space-x-2 mt-0.5">
                  {(() => {
                    const cat = getCategory(nextTask.categoryId);
                    return cat ? (
                      <span
                        className="text-[10px] font-semibold"
                        style={{ color: cat.color }}
                      >
                        {cat.name}
                      </span>
                    ) : null;
                  })()}
                  <span className="text-[10px] text-slate-400">
                    • Data: {nextTask.date === todayStr ? 'Hoje' : nextTask.date.split('-').reverse().slice(0, 2).join('/')}
                  </span>
                </div>
              </div>
            </div>

            {onStartFocusOnTask && (
              <button
                onClick={() => onStartFocusOnTask(nextTask)}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center space-x-1.5 shrink-0 ml-2 shadow-md shadow-indigo-600/30 cursor-pointer"
              >
                <Play className="w-3 h-3 fill-white" />
                <span>Focar agora</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* 7. Card da Última Sessão de Foco Realizada */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 text-xs font-bold text-slate-300 uppercase tracking-wider">
            <History className="w-3.5 h-3.5 text-indigo-400" />
            <span>Última sessão de foco</span>
          </div>
          <button
            onClick={() => onNavigate('focus')}
            className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center space-x-1"
          >
            <span>Histórico</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {lastSession ? (
          <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-950/60 border border-slate-800/80 text-xs">
            <div className="flex items-center space-x-3 min-w-0 flex-1">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center text-base shrink-0">
                ⏱️
              </div>
              <div className="truncate flex-1 min-w-0">
                <div className="flex items-center space-x-1.5 flex-wrap">
                  <span className="font-bold text-white">
                    {lastSession.durationMinutes || Math.round((lastSession.actualSeconds || 0) / 60)} min
                  </span>
                  {(() => {
                    const cat = getCategory(lastSession.categoryId);
                    return cat ? (
                      <span
                        className="px-2 py-0.2 text-[10px] font-bold rounded-md"
                        style={{
                          backgroundColor: `${cat.color}20`,
                          color: cat.color,
                        }}
                      >
                        {cat.name}
                      </span>
                    ) : null;
                  })()}
                  {lastSession.taskTitle && (
                    <span className="text-slate-300 truncate font-medium">
                      • {lastSession.taskTitle}
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-slate-400 flex items-center space-x-2 mt-0.5">
                  <span>
                    {lastSession.date === todayStr ? 'Hoje' : lastSession.date.split('-').reverse().slice(0, 2).join('/')} às {lastSession.endTime || lastSession.startTime}
                  </span>
                </div>
              </div>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/20 shrink-0 ml-2">
              Concluído
            </span>
          </div>
        ) : (
          <div className="p-3.5 rounded-2xl bg-slate-950/40 border border-slate-800/60 text-xs text-slate-400 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span>🎯</span>
              <span>Você ainda não realizou nenhuma sessão de foco hoje.</span>
            </div>
            <button
              onClick={onStartFocus}
              className="text-xs font-bold text-indigo-400 hover:text-indigo-300 underline"
            >
              Iniciar foco
            </button>
          </div>
        )}
      </div>

      {/* 8. Próximo Evento / Prova se houver */}
      {nextEvent && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
              </span>
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Próxima atividade da agenda
              </span>
            </div>
            <button
              onClick={() => onNavigate('planning')}
              className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center space-x-1"
            >
              <span>Ver agenda</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div
            onClick={() => onNavigate('planning')}
            className="flex items-center justify-between p-3 rounded-2xl bg-slate-950/60 border border-slate-800/80 cursor-pointer hover:border-slate-700 transition-colors"
          >
            <div className="flex items-center space-x-3">
              <div
                className="w-10 h-10 rounded-2xl flex items-center justify-center text-base shrink-0"
                style={{
                  backgroundColor: `${getCategory(nextEvent.categoryId)?.color || '#6366f1'}20`,
                  color: getCategory(nextEvent.categoryId)?.color || '#818cf8',
                }}
              >
                {getEventTypeIcon(nextEvent.type)}
              </div>
              <div>
                <h4 className="text-sm font-bold text-white leading-tight">
                  {nextEvent.title}
                </h4>
                <div className="flex items-center space-x-2 text-xs text-slate-400 mt-0.5">
                  <span className="capitalize text-slate-300 font-semibold">
                    {nextEvent.date === todayStr ? 'Hoje' : nextEvent.date.split('-').reverse().slice(0, 2).join('/')}
                  </span>
                  {nextEvent.time && <span>• {nextEvent.time}</span>}
                  {nextEvent.categoryId && (
                    <span
                      className="px-1.5 py-0.2 text-[10px] rounded font-medium"
                      style={{
                        backgroundColor: `${getCategory(nextEvent.categoryId)?.color || '#6366f1'}25`,
                        color: getCategory(nextEvent.categoryId)?.color || '#818cf8',
                      }}
                    >
                      {getCategory(nextEvent.categoryId)?.name}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <span
              className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${getEventTypeBadge(
                nextEvent.type
              )}`}
            >
              {nextEvent.type}
            </span>
          </div>
        </div>
      )}

      {/* 9. Tarefas do dia preview */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <BookOpen className="w-4 h-4 text-indigo-400" />
            <h3 className="text-sm font-bold text-white font-heading">
              Tarefas do dia
            </h3>
          </div>
          <button
            onClick={() => onNavigate('tasks')}
            className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center space-x-1"
          >
            <span>Ver todas ({tasks.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {displayTasks.length === 0 ? (
          <div className="py-6 text-center text-slate-400 space-y-2">
            <p className="text-xs font-medium text-slate-300">
              Você ainda não possui tarefas para hoje. 🎉
            </p>
            <p className="text-[11px] text-slate-500">
              Comece adicionando sua primeira tarefa escolar.
            </p>
            <button
              onClick={() => onNavigate('tasks')}
              className="mt-1 text-xs font-bold text-indigo-400 hover:text-indigo-300 inline-flex items-center space-x-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Adicionar tarefa</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {displayTasks.map((task) => {
              const category = getCategory(task.categoryId);
              const isCompleted = task.status === 'concluida';
              const isOverdue = !isCompleted && task.date < todayStr;

              return (
                <div
                  key={task.id}
                  className={`flex items-center justify-between p-3 rounded-2xl border transition-all ${
                    isCompleted
                      ? 'bg-slate-950/40 border-slate-800/40 opacity-60'
                      : isOverdue
                      ? 'bg-rose-950/20 border-rose-500/30'
                      : 'bg-slate-950/70 border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center space-x-3 overflow-hidden flex-1 min-w-0">
                    <button
                      id={`dash-task-toggle-${task.id}`}
                      onClick={() => onToggleTask(task.id)}
                      className="text-slate-400 hover:text-emerald-400 transition-colors shrink-0 p-0.5 cursor-pointer"
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 fill-emerald-400/20" />
                      ) : (
                        <Circle className="w-5 h-5" />
                      )}
                    </button>
                    <div className="truncate flex-1 min-w-0">
                      <p
                        className={`text-xs font-semibold truncate ${
                          isCompleted ? 'line-through text-slate-500' : 'text-slate-200'
                        }`}
                      >
                        {task.title}
                      </p>
                      <div className="flex items-center space-x-2 mt-0.5">
                        {category && (
                          <span
                            className="text-[10px] font-medium"
                            style={{ color: category.color }}
                          >
                            {category.name}
                          </span>
                        )}
                        {isOverdue && (
                          <span className="text-[10px] text-rose-400 font-bold">
                            • Atrasada
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-1.5 shrink-0 ml-2">
                    {!isCompleted && onStartFocusOnTask && (
                      <button
                        onClick={() => onStartFocusOnTask(task)}
                        className="px-2 py-1 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 text-[10px] font-bold flex items-center space-x-1"
                        title="Focar nesta tarefa agora"
                      >
                        <Play className="w-2.5 h-2.5 fill-indigo-300" />
                        <span>Focar</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
