import React, { useState } from 'react';
import {
  Flame,
  Clock,
  CheckCircle2,
  Circle,
  Target,
  Trophy,
  Award,
  TrendingUp,
  Sparkles,
  Zap,
  Star,
  Calendar,
  Sliders,
  Check,
  Lock,
  Unlock,
  BookOpen,
  ArrowRight,
  HelpCircle,
  Plus
} from 'lucide-react';
import { FocusSession, Task, UserSettings, Category, TabType } from '../types';
import {
  calculateDailyStreak,
  getTodayStudyMinutes,
  getWeeklyStudyMinutes,
  getMonthStudyMinutes,
  getWeeklyChartStats,
  getSubjectStudyStats,
  computeBadges,
  formatMinutes,
  DetailedAchievement
} from '../utils/gamification';

interface ProgressViewProps {
  sessions: FocusSession[];
  tasks: Task[];
  settings: UserSettings;
  categories: Category[];
  onUpdateSettings?: (newSettings: UserSettings) => void;
  onNavigate?: (tab: TabType) => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  sessions,
  tasks,
  settings,
  categories,
  onUpdateSettings,
  onNavigate,
}) => {
  // Modal de edição de metas
  const [isEditingGoals, setIsEditingGoals] = useState<boolean>(false);
  const [dailyGoalInput, setDailyGoalInput] = useState<number>(settings.dailyGoalMinutes || 60);
  const [weeklyGoalInput, setWeeklyGoalInput] = useState<number>(settings.weeklyGoalHours || 5);

  // Filtro de conquistas: 'all' | 'unlocked' | 'locked'
  const [badgeFilter, setBadgeFilter] = useState<'all' | 'unlocked' | 'locked'>('all');

  // Cálculos baseados exclusivamente em dados reais
  const streak = calculateDailyStreak(sessions, tasks);
  const todayMinutes = getTodayStudyMinutes(sessions);
  const weeklyMinutes = getWeeklyStudyMinutes(sessions);
  const monthMinutes = getMonthStudyMinutes(sessions);
  const totalFocusSessions = sessions.length;

  const completedTasksCount = tasks.filter((t) => t.status === 'concluida').length;
  const pendingTasksCount = tasks.filter((t) => t.status === 'pendente').length;

  // Metas
  const dailyGoal = Math.max(1, settings.dailyGoalMinutes || 60);
  const dailyPercent = Math.min(100, Math.round((todayMinutes / dailyGoal) * 100));
  const isDailyGoalMet = todayMinutes >= dailyGoal;

  const weeklyGoalHours = Math.max(1, settings.weeklyGoalHours || 5);
  const weeklyGoalMin = weeklyGoalHours * 60;
  const weeklyPercent = Math.min(100, Math.round((weeklyMinutes / weeklyGoalMin) * 100));
  const isWeeklyGoalMet = weeklyMinutes >= weeklyGoalMin;

  // Gráfico semanal
  const weeklyStats = getWeeklyChartStats(sessions, tasks);
  const maxDayMinutes = Math.max(60, ...weeklyStats.map((s) => s.minutes));

  // Progresso por matéria
  const subjectStats = getSubjectStudyStats(sessions, tasks, categories);

  // Conquistas
  const badges = computeBadges(sessions, tasks, streak, dailyGoal);
  const unlockedBadges = badges.filter((b) => b.unlocked);
  const lockedBadges = badges.filter((b) => !b.unlocked);

  const displayedBadges =
    badgeFilter === 'unlocked'
      ? unlockedBadges
      : badgeFilter === 'locked'
      ? lockedBadges
      : badges;

  // Salvar novas metas
  const handleSaveGoals = (e: React.FormEvent) => {
    e.preventDefault();
    if (onUpdateSettings) {
      onUpdateSettings({
        ...settings,
        dailyGoalMinutes: Math.max(5, Number(dailyGoalInput)),
        weeklyGoalHours: Math.max(1, Number(weeklyGoalInput)),
      });
    }
    setIsEditingGoals(false);
  };

  const hasAnySession = sessions.length > 0;

  return (
    <div className="space-y-6 pb-28 max-w-2xl mx-auto">
      {/* 1. Cabeçalho com Ação de Editar Metas */}
      <div className="flex items-center justify-between pt-1">
        <div>
          <h2 className="text-2xl font-extrabold text-white font-heading tracking-tight">
            Meu Progresso
          </h2>
          <p className="text-xs text-slate-400 font-medium">
            Métricas de desempenho, metas e conquistas reais
          </p>
        </div>

        <button
          onClick={() => {
            setDailyGoalInput(settings.dailyGoalMinutes || 60);
            setWeeklyGoalInput(settings.weeklyGoalHours || 5);
            setIsEditingGoals(true);
          }}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold text-indigo-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
        >
          <Sliders className="w-3.5 h-3.5 text-indigo-400" />
          <span>Configurar Metas</span>
        </button>
      </div>

      {/* 2. Cards de Métricas Principais (7 métricas solicitadas) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {/* Tempo Hoje */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-cyan-400">
            <span className="text-[11px] font-bold">Hoje</span>
            <Clock className="w-3.5 h-3.5" />
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-white font-heading leading-tight">
              {formatMinutes(todayMinutes)}
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Meta: {dailyGoal} min
            </p>
          </div>
        </div>

        {/* Tempo Esta Semana */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-indigo-400">
            <span className="text-[11px] font-bold">Nesta semana</span>
            <TrendingUp className="w-3.5 h-3.5" />
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-white font-heading leading-tight">
              {formatMinutes(weeklyMinutes)}
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Meta: {weeklyGoalHours}h
            </p>
          </div>
        </div>

        {/* Tempo no Mês */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-purple-400">
            <span className="text-[11px] font-bold">No mês</span>
            <Calendar className="w-3.5 h-3.5" />
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-white font-heading leading-tight">
              {formatMinutes(monthMinutes)}
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Mês atual
            </p>
          </div>
        </div>

        {/* Sequência Atual (Streak) */}
        <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-amber-400">
            <span className="text-[11px] font-bold">Sequência</span>
            <Flame className="w-3.5 h-3.5 fill-amber-400" />
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-white font-heading leading-tight">
              {streak} {streak === 1 ? 'dia' : 'dias'}
            </div>
            <p className="text-[10px] text-amber-300 font-medium mt-0.5">
              Ofensiva ativa
            </p>
          </div>
        </div>

        {/* Sessões Concluídas */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-emerald-400">
            <span className="text-[11px] font-bold">Sessões</span>
            <Target className="w-3.5 h-3.5" />
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-white font-heading leading-tight">
              {totalFocusSessions}
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">
              {totalFocusSessions === 1 ? 'foco realizado' : 'focos realizados'}
            </p>
          </div>
        </div>

        {/* Tarefas Concluídas */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-emerald-400">
            <span className="text-[11px] font-bold">Tarefas Feitas</span>
            <CheckCircle2 className="w-3.5 h-3.5" />
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-white font-heading leading-tight">
              {completedTasksCount}
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">
              concluídas
            </p>
          </div>
        </div>

        {/* Tarefas Pendentes */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-amber-400">
            <span className="text-[11px] font-bold">Pendentes</span>
            <Circle className="w-3.5 h-3.5" />
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-white font-heading leading-tight">
              {pendingTasksCount}
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">
              a fazer
            </p>
          </div>
        </div>

        {/* Conquistas Desbloqueadas */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-amber-400">
            <span className="text-[11px] font-bold">Conquistas</span>
            <Trophy className="w-3.5 h-3.5" />
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-white font-heading leading-tight">
              {unlockedBadges.length} <span className="text-xs font-normal text-slate-400">/ {badges.length}</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">
              desbloqueadas
            </p>
          </div>
        </div>
      </div>

      {/* 3. Cards de Progresso de Metas (Diária & Semanal) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Meta Diária */}
        <div
          className={`rounded-3xl p-5 border transition-all ${
            isDailyGoalMet
              ? 'bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-900 border-emerald-500/40 shadow-lg shadow-emerald-500/10'
              : 'bg-slate-900/90 border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-200 flex items-center space-x-1.5">
              <Target className="w-4 h-4 text-cyan-400" />
              <span>Meta Diária</span>
            </span>
            <span
              className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                isDailyGoalMet
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20'
              }`}
            >
              {dailyPercent}%
            </span>
          </div>

          <div className="mt-3 space-y-1">
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-black text-white font-heading">
                {todayMinutes}{' '}
                <span className="text-xs font-normal text-slate-400">/ {dailyGoal} minutos</span>
              </span>
            </div>

            <div className="w-full bg-slate-950 rounded-full h-2.5 overflow-hidden border border-slate-800/80 p-0.5 my-2">
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  isDailyGoalMet
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-300'
                    : 'bg-gradient-to-r from-indigo-500 to-cyan-400'
                }`}
                style={{ width: `${dailyPercent}%` }}
              />
            </div>

            <p className="text-xs font-semibold">
              {isDailyGoalMet ? (
                <span className="text-emerald-400 flex items-center space-x-1">
                  <span>🎉</span>
                  <span>Meta diária concluída! Parabéns pelo foco!</span>
                </span>
              ) : (
                <span className="text-slate-400">
                  Faltam <strong className="text-cyan-300">{dailyGoal - todayMinutes} min</strong> para completar hoje.
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Meta Semanal */}
        <div
          className={`rounded-3xl p-5 border transition-all ${
            isWeeklyGoalMet
              ? 'bg-gradient-to-br from-indigo-950/40 via-slate-900 to-slate-900 border-indigo-500/40 shadow-lg shadow-indigo-500/10'
              : 'bg-slate-900/90 border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-200 flex items-center space-x-1.5">
              <Zap className="w-4 h-4 text-amber-400" />
              <span>Meta Semanal</span>
            </span>
            <span
              className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                isWeeklyGoalMet
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  : 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/20'
              }`}
            >
              {weeklyPercent}%
            </span>
          </div>

          <div className="mt-3 space-y-1">
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-black text-white font-heading">
                {formatMinutes(weeklyMinutes)}{' '}
                <span className="text-xs font-normal text-slate-400">
                  / {weeklyGoalHours} {weeklyGoalHours === 1 ? 'hora' : 'horas'}
                </span>
              </span>
            </div>

            <div className="w-full bg-slate-950 rounded-full h-2.5 overflow-hidden border border-slate-800/80 p-0.5 my-2">
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  isWeeklyGoalMet
                    ? 'bg-gradient-to-r from-amber-500 to-emerald-400'
                    : 'bg-gradient-to-r from-indigo-500 to-purple-400'
                }`}
                style={{ width: `${weeklyPercent}%` }}
              />
            </div>

            <p className="text-xs font-semibold">
              {isWeeklyGoalMet ? (
                <span className="text-amber-300 flex items-center space-x-1">
                  <span>🏆</span>
                  <span>Meta semanal atingida! Excelente consistência!</span>
                </span>
              ) : (
                <span className="text-slate-400">
                  {formatMinutes(Math.max(0, weeklyGoalMin - weeklyMinutes))} restantes para bater a meta da semana.
                </span>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* 4. Progresso Semanal (Gráfico Simples & Linhas por Dia) */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white font-heading">
              Progresso Semanal
            </h3>
            <p className="text-xs text-slate-400">
              Tempo de estudo dedicado em cada dia da semana
            </p>
          </div>
          <span className="text-xs font-bold text-cyan-400 bg-cyan-500/10 px-3 py-1 rounded-full border border-cyan-500/20">
            Total: {formatMinutes(weeklyMinutes)}
          </span>
        </div>

        {/* Gráfico de Barras Leve */}
        <div className="grid grid-cols-7 gap-2 items-end pt-4 pb-2 h-40">
          {weeklyStats.map((stat, idx) => {
            const barHeightPercent = maxDayMinutes > 0 ? (stat.minutes / maxDayMinutes) * 100 : 0;
            const isToday = stat.date === new Date().toISOString().split('T')[0];

            return (
              <div key={idx} className="flex flex-col items-center justify-end h-full space-y-2">
                <span className="text-[10px] font-semibold text-slate-400 leading-none">
                  {stat.minutes > 0 ? `${stat.minutes}m` : '-'}
                </span>

                <div className="w-full max-w-[28px] bg-slate-950 rounded-xl h-24 p-1 flex flex-col justify-end border border-slate-800">
                  <div
                    className={`w-full rounded-lg transition-all duration-500 ${
                      isToday
                        ? 'bg-gradient-to-t from-cyan-500 to-indigo-500 shadow-md shadow-indigo-500/30'
                        : stat.minutes > 0
                        ? 'bg-indigo-600/80 hover:bg-indigo-500'
                        : 'bg-transparent'
                    }`}
                    style={{ height: `${Math.max(barHeightPercent > 0 ? 10 : 0, barHeightPercent)}%` }}
                  />
                </div>

                <span
                  className={`text-xs font-bold ${
                    isToday ? 'text-cyan-400 underline underline-offset-4' : 'text-slate-400'
                  }`}
                >
                  {stat.dayLabel}
                </span>
              </div>
            );
          })}
        </div>

        {/* Lista Discriminada por Dia */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
          {weeklyStats.map((stat) => {
            const isToday = stat.date === new Date().toISOString().split('T')[0];
            return (
              <div
                key={stat.date}
                className={`p-2.5 rounded-xl border text-xs flex items-center justify-between ${
                  isToday
                    ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-200'
                    : 'bg-slate-950/60 border-slate-800/80 text-slate-300'
                }`}
              >
                <span className="font-bold flex items-center space-x-1">
                  <span>{stat.dayLabel}</span>
                  {isToday && <span className="text-[9px] text-cyan-400 font-semibold">(Hoje)</span>}
                </span>
                <span className="font-semibold text-slate-300">
                  {stat.minutes > 0 ? `${stat.minutes} min` : '0 min'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. Progresso por Matéria */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-lg space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white font-heading">
              Progresso por Matéria
            </h3>
            <p className="text-xs text-slate-400">
              Distribuição de tempo dedicado a cada disciplina
            </p>
          </div>
          <span className="text-xs text-slate-400 font-medium">
            {subjectStats.length} {subjectStats.length === 1 ? 'matéria' : 'matérias'}
          </span>
        </div>

        {subjectStats.length === 0 ? (
          <div className="py-8 text-center text-slate-400 space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mx-auto text-xl">
              📚
            </div>
            <p className="text-xs font-bold text-slate-300">
              Você ainda não vinculou estudos a matérias
            </p>
            <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
              Ao iniciar uma sessão no Modo Foco ou criar tarefas escolares, selecione a matéria correspondente para acompanhar o progresso por disciplina.
            </p>
            {onNavigate && (
              <button
                onClick={() => onNavigate('focus')}
                className="mt-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs inline-flex items-center space-x-1.5 transition-colors cursor-pointer"
              >
                <span>🎯 Iniciar sessão no Modo Foco</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {subjectStats.map((item) => (
              <div key={item.categoryId} className="space-y-1.5 p-3 rounded-2xl bg-slate-950/60 border border-slate-800/80">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2 min-w-0">
                    <span className="text-base shrink-0">{item.icon}</span>
                    <span className="font-bold text-white truncate">{item.name}</span>
                    <span className="text-[10px] text-slate-400 font-medium">
                      ({item.sessionCount} {item.sessionCount === 1 ? 'sessão' : 'sessões'})
                    </span>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0 ml-2">
                    <span className="font-extrabold text-white">{item.formatted}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                      {item.percent}%
                    </span>
                  </div>
                </div>

                <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800/80">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      backgroundColor: item.color || '#6366f1',
                      width: `${item.percent}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 6. Minhas Conquistas (Gamificação Leve) */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-sm font-bold text-white font-heading">
                Minhas Conquistas
              </h3>
              <p className="text-xs text-slate-400">
                {unlockedBadges.length} de {badges.length} desbloqueadas no seu ritmo
              </p>
            </div>
          </div>

          {/* Filtros de Conquistas */}
          <div className="flex items-center space-x-1 p-1 rounded-xl bg-slate-950 border border-slate-800 text-xs">
            <button
              onClick={() => setBadgeFilter('all')}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                badgeFilter === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Todas ({badges.length})
            </button>
            <button
              onClick={() => setBadgeFilter('unlocked')}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                badgeFilter === 'unlocked'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Desbloqueadas ({unlockedBadges.length})
            </button>
            <button
              onClick={() => setBadgeFilter('locked')}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                badgeFilter === 'locked'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Bloqueadas ({lockedBadges.length})
            </button>
          </div>
        </div>

        {/* Grid de Conquistas */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {displayedBadges.map((badge) => (
            <div
              key={badge.id}
              className={`p-3.5 rounded-2xl border transition-all flex flex-col justify-between space-y-2.5 ${
                badge.unlocked
                  ? 'bg-gradient-to-br from-slate-950 via-slate-950 to-amber-950/20 border-amber-500/35 shadow-sm'
                  : 'bg-slate-950/40 border-slate-800/60 opacity-75'
              }`}
            >
              <div className="flex items-start space-x-3">
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center text-xl shrink-0 ${
                    badge.unlocked
                      ? 'bg-amber-500/20 border border-amber-500/40 text-amber-300'
                      : 'bg-slate-800/60 text-slate-500'
                  }`}
                >
                  {badge.icon}
                </div>

                <div className="space-y-0.5 flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h4
                      className={`text-xs font-extrabold truncate ${
                        badge.unlocked ? 'text-amber-200' : 'text-slate-300'
                      }`}
                    >
                      {badge.title}
                    </h4>
                    {badge.unlocked ? (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shrink-0 ml-1">
                        ✓ Conquistada
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-800 text-slate-400 shrink-0 ml-1 flex items-center gap-1">
                        <Lock className="w-2.5 h-2.5" />
                        <span>Bloqueada</span>
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-tight">
                    {badge.description}
                  </p>
                </div>
              </div>

              {/* Barra de Progresso do Objetivo */}
              <div className="space-y-1 pt-1 border-t border-slate-800/60">
                <div className="flex items-center justify-between text-[10px]">
                  <span className={badge.unlocked ? 'text-emerald-400 font-semibold' : 'text-amber-400/90 font-medium'}>
                    {badge.unlocked ? 'Objetivo concluído com sucesso!' : badge.remainingText}
                  </span>
                  <span className="font-bold text-slate-400">
                    {badge.progressPercent}%
                  </span>
                </div>

                <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      badge.unlocked
                        ? 'bg-gradient-to-r from-amber-400 to-emerald-400'
                        : 'bg-indigo-500'
                    }`}
                    style={{ width: `${badge.progressPercent}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 7. Modal de Edição de Metas */}
      {isEditingGoals && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <Sliders className="w-4 h-4 text-indigo-400" />
                <h3 className="text-base font-bold text-white font-heading">
                  Configurar Metas de Estudo
                </h3>
              </div>
              <button
                onClick={() => setIsEditingGoals(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveGoals} className="space-y-4">
              {/* Meta Diária */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 block">
                  Meta diária de estudo (minutos):
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="number"
                    min="5"
                    max="600"
                    step="5"
                    value={dailyGoalInput}
                    onChange={(e) => setDailyGoalInput(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-white font-bold focus:outline-none focus:border-indigo-500"
                  />
                  <span className="text-xs text-slate-400 font-semibold shrink-0">
                    min/dia
                  </span>
                </div>
                <div className="flex gap-1.5 pt-1">
                  {[30, 45, 60, 90, 120].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setDailyGoalInput(m)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                        dailyGoalInput === m
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-950 text-slate-400 hover:bg-slate-800'
                      }`}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
              </div>

              {/* Meta Semanal */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 block">
                  Meta semanal de estudo (horas):
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="number"
                    min="1"
                    max="100"
                    step="1"
                    value={weeklyGoalInput}
                    onChange={(e) => setWeeklyGoalInput(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-white font-bold focus:outline-none focus:border-indigo-500"
                  />
                  <span className="text-xs text-slate-400 font-semibold shrink-0">
                    horas/semana
                  </span>
                </div>
                <div className="flex gap-1.5 pt-1">
                  {[3, 5, 10, 15, 20].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setWeeklyGoalInput(h)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                        weeklyGoalInput === h
                          ? 'bg-amber-600 text-white'
                          : 'bg-slate-950 text-slate-400 hover:bg-slate-800'
                      }`}
                    >
                      {h}h
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditingGoals(false)}
                  className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition-all cursor-pointer"
                >
                  Salvar Metas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
