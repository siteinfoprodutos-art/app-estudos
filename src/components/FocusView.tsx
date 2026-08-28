import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Play,
  Pause,
  Square,
  CheckCircle2,
  Sliders,
  History,
  Sparkles,
  BookOpen,
  Award,
  Circle,
  Volume2,
  VolumeX,
  Flame,
  Clock,
  Target,
  Check,
  RotateCcw,
  Calendar,
  AlertCircle,
  X
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { FocusSession, Category, Task, UserSettings, ActiveFocusState } from '../types';
import { playFocusCompleteSound, playStartSound } from '../utils/audio';
import { sendLocalNotification } from '../utils/notifications';
import {
  calculateDailyStreak,
  getTodayStudyMinutes,
  getWeeklyStudyMinutes,
  formatMinutes
} from '../utils/gamification';
import {
  dbSaveActiveFocusState,
  dbGetActiveFocusState
} from '../db/indexedDb';

interface FocusViewProps {
  categories: Category[];
  tasks: Task[];
  settings: UserSettings;
  sessions: FocusSession[];
  onSaveSession: (session: FocusSession) => void;
  initialTaskId?: string;
  onCompleteTaskDirectly?: (taskId: string) => void;
  onUpdateSettings?: (settings: UserSettings) => void;
}

const PRESET_TIMES = [15, 25, 30, 45, 60];

export const FocusView: React.FC<FocusViewProps> = ({
  categories,
  tasks,
  settings,
  sessions,
  onSaveSession,
  initialTaskId,
  onCompleteTaskDirectly,
  onUpdateSettings,
}) => {
  // Preset or custom minutes
  const [selectedPreset, setSelectedPreset] = useState<number>(25);
  const [customMinutes, setCustomMinutes] = useState<number>(20);
  const [isCustomMode, setIsCustomMode] = useState<boolean>(false);

  // Selected task / category
  const [selectedTaskId, setSelectedTaskId] = useState<string>(initialTaskId || '');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(settings.soundEnabled ?? true);

  // Active Session State
  const [activeSession, setActiveSession] = useState<ActiveFocusState | null>(null);
  const [isInitialized, setIsInitialized] = useState<boolean>(false);

  // Derived timer countdown states
  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number>(25 * 60);
  const [focusedSeconds, setFocusedSeconds] = useState<number>(0);
  const [pausedSeconds, setPausedSeconds] = useState<number>(0);

  // Modals / UI views
  const [isFinishConfirmOpen, setIsFinishConfirmOpen] = useState<boolean>(false);
  const [completedSessionData, setCompletedSessionData] = useState<{
    minutes: number;
    taskTitle?: string;
    categoryName?: string;
    categoryColor?: string;
    taskId?: string;
    pausedMin?: number;
  } | null>(null);

  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Sync sound settings
  useEffect(() => {
    setSoundEnabled(settings.soundEnabled ?? true);
  }, [settings.soundEnabled]);

  // Sync initialTaskId if provided from outside (e.g. from TasksView)
  useEffect(() => {
    if (initialTaskId && !activeSession) {
      setSelectedTaskId(initialTaskId);
    }
  }, [initialTaskId, activeSession]);

  // Calculate remaining time from timestamps
  const recalculateFromTimestamps = useCallback((state: ActiveFocusState) => {
    const now = Date.now();
    const { startTimestamp, plannedSeconds, accumulatedPausedMs, isPaused, pausedAtTimestamp } = state;

    let currentAccumulatedPaused = accumulatedPausedMs;
    if (isPaused && pausedAtTimestamp) {
      currentAccumulatedPaused += (now - pausedAtTimestamp);
    }

    const effectiveElapsedMs = (isPaused && pausedAtTimestamp ? pausedAtTimestamp : now) - startTimestamp - accumulatedPausedMs;
    const effectiveFocusedSec = Math.max(0, Math.floor(effectiveElapsedMs / 1000));
    const cappedFocusedSec = Math.min(plannedSeconds, effectiveFocusedSec);
    const remainingSec = Math.max(0, plannedSeconds - cappedFocusedSec);
    const totalPausedSec = Math.max(0, Math.floor(currentAccumulatedPaused / 1000));

    return {
      remainingSec,
      focusedSec: cappedFocusedSec,
      pausedSec: totalPausedSec,
      isFinished: remainingSec <= 0,
    };
  }, []);

  // 1. Initial Load: Check if there is an active session in IndexedDB
  useEffect(() => {
    async function loadActiveSession() {
      try {
        const savedState = await dbGetActiveFocusState();
        if (savedState) {
          const calc = recalculateFromTimestamps(savedState);
          if (calc.isFinished) {
            // Completed while away
            finalizeCompletedSession(savedState, calc.focusedSec, calc.pausedSec);
          } else {
            setActiveSession(savedState);
            setTimeLeftSeconds(calc.remainingSec);
            setFocusedSeconds(calc.focusedSec);
            setPausedSeconds(calc.pausedSec);
            if (savedState.taskId) {
              setSelectedTaskId(savedState.taskId);
            }
          }
        }
      } catch (e) {
        console.error('Erro ao restaurar sessão de foco:', e);
      } finally {
        setIsInitialized(true);
      }
    }
    loadActiveSession();
  }, [recalculateFromTimestamps]);

  // 2. High-precision Timer loop + background tab wake-up handling
  useEffect(() => {
    if (!activeSession) {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
      return;
    }

    const updateTick = () => {
      const calc = recalculateFromTimestamps(activeSession);
      setTimeLeftSeconds(calc.remainingSec);
      setFocusedSeconds(calc.focusedSec);
      setPausedSeconds(calc.pausedSec);

      if (calc.isFinished) {
        if (timerIntervalRef.current) {
          clearInterval(timerIntervalRef.current);
          timerIntervalRef.current = null;
        }
        finalizeCompletedSession(activeSession, calc.focusedSec, calc.pausedSec);
      }
    };

    // Run tick immediately
    updateTick();

    if (!activeSession.isPaused) {
      timerIntervalRef.current = setInterval(updateTick, 500);
    } else {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    }

    // Visibility / Focus handler to sync accurately when returning from background
    const handleVisibilityOrFocus = () => {
      if (activeSession) {
        updateTick();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, [activeSession, recalculateFromTimestamps]);

  // Handle Preset changes when idle
  useEffect(() => {
    if (!activeSession) {
      const minutes = isCustomMode ? customMinutes : selectedPreset;
      setTimeLeftSeconds(minutes * 60);
      setFocusedSeconds(0);
      setPausedSeconds(0);
    }
  }, [selectedPreset, customMinutes, isCustomMode, activeSession]);

  // Finalize and save completed session
  const finalizeCompletedSession = (
    state: ActiveFocusState,
    actualFocusedSec: number,
    actualPausedSec: number,
    isEarlyFinish: boolean = false
  ) => {
    // Clear active state in memory and database
    setActiveSession(null);
    dbSaveActiveFocusState(null);

    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const endTimeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const focusedMins = Math.max(1, Math.round(actualFocusedSec / 60));
    const pausedMins = Math.round(actualPausedSec / 60);

    const linkedTask = tasks.find((t) => t.id === state.taskId);
    const category = categories.find((c) => c.id === (linkedTask?.categoryId || state.categoryId));

    const newSession: FocusSession = {
      id: state.id || `session-${Date.now()}`,
      date: state.date || todayStr,
      durationMinutes: focusedMins,
      actualSeconds: actualFocusedSec,
      plannedSeconds: state.plannedSeconds,
      focusedSeconds: actualFocusedSec,
      pausedSeconds: actualPausedSec,
      startTime: state.sessionStartTimeFormatted || endTimeStr,
      endTime: endTimeStr,
      categoryId: linkedTask?.categoryId || state.categoryId,
      taskId: state.taskId || undefined,
      taskTitle: linkedTask ? linkedTask.title : undefined,
      completed: !isEarlyFinish,
      status: isEarlyFinish ? 'partial' : 'completed',
      createdAt: new Date().toISOString(),
    };

    onSaveSession(newSession);

    // Show completion screen data
    setCompletedSessionData({
      minutes: focusedMins,
      taskTitle: linkedTask?.title,
      categoryName: category?.name,
      categoryColor: category?.color,
      taskId: state.taskId,
      pausedMin: pausedMins > 0 ? pausedMins : undefined,
    });

    // Audio & notifications & confetti
    if (soundEnabled) {
      playFocusCompleteSound(settings.soundVolume ?? 0.8, settings.soundType ?? 'sino');
    }

    if (settings.notificationsEnabled) {
      sendLocalNotification(
        '🎉 Foco concluído!',
        `Você focou por ${focusedMins} minutos. Parabéns pela dedicação!`
      );
    }

    try {
      confetti({
        particleCount: 90,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#ec4899'],
      });
    } catch {
      // Confetti fallback
    }
  };

  // User Actions:
  // 1. Start Focus Session
  const handleStartFocus = async () => {
    const minutes = isCustomMode ? customMinutes : selectedPreset;
    const plannedSeconds = minutes * 60;
    const now = Date.now();
    const nowFormatted = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const todayStr = new Date().toISOString().split('T')[0];

    const linkedTask = tasks.find((t) => t.id === selectedTaskId);

    const newState: ActiveFocusState = {
      id: `session-${now}`,
      taskId: selectedTaskId || undefined,
      taskTitle: linkedTask ? linkedTask.title : undefined,
      categoryId: linkedTask ? linkedTask.categoryId : undefined,
      plannedSeconds,
      startTimestamp: now,
      isPaused: false,
      accumulatedPausedMs: 0,
      sessionStartTimeFormatted: nowFormatted,
      date: todayStr,
    };

    setActiveSession(newState);
    setTimeLeftSeconds(plannedSeconds);
    setFocusedSeconds(0);
    setPausedSeconds(0);
    setCompletedSessionData(null);

    await dbSaveActiveFocusState(newState);

    if (soundEnabled) {
      playStartSound(settings.soundVolume ?? 0.8);
    }
  };

  // 2. Pause / Resume
  const handleTogglePause = async () => {
    if (!activeSession) return;

    const now = Date.now();
    let updatedState: ActiveFocusState;

    if (!activeSession.isPaused) {
      // Pause session
      updatedState = {
        ...activeSession,
        isPaused: true,
        pausedAtTimestamp: now,
      };
    } else {
      // Resume session
      const pauseDurationMs = activeSession.pausedAtTimestamp ? now - activeSession.pausedAtTimestamp : 0;
      updatedState = {
        ...activeSession,
        isPaused: false,
        pausedAtTimestamp: undefined,
        accumulatedPausedMs: activeSession.accumulatedPausedMs + pauseDurationMs,
      };
    }

    setActiveSession(updatedState);
    await dbSaveActiveFocusState(updatedState);
  };

  // 3. Open Finalize Confirmation
  const handleRequestFinish = () => {
    setIsFinishConfirmOpen(true);
  };

  // 4. Confirm Finalize
  const handleConfirmFinish = () => {
    setIsFinishConfirmOpen(false);
    if (!activeSession) return;

    const calc = recalculateFromTimestamps(activeSession);
    const isEarly = calc.remainingSec > 30; // considered early if more than 30s remaining
    finalizeCompletedSession(activeSession, calc.focusedSec, calc.pausedSec, isEarly);
  };

  // Toggle Sound directly from Focus View
  const handleToggleSound = () => {
    const newSound = !soundEnabled;
    setSoundEnabled(newSound);
    if (onUpdateSettings) {
      onUpdateSettings({ ...settings, soundEnabled: newSound });
    }
  };

  // Format Helpers
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Format Progress
  const totalPlannedSec = activeSession ? activeSession.plannedSeconds : (isCustomMode ? customMinutes : selectedPreset) * 60;
  const progressPercent = totalPlannedSec > 0
    ? Math.min(100, Math.max(0, ((totalPlannedSec - timeLeftSeconds) / totalPlannedSec) * 100))
    : 0;

  // Linked Task and Category info
  const currentTask = tasks.find((t) => t.id === (activeSession?.taskId || selectedTaskId));
  const currentCategory = categories.find((c) => c.id === (currentTask?.categoryId || activeSession?.categoryId));

  // Focus Stats for Today & Week & Streak
  const todayMinutes = getTodayStudyMinutes(sessions);
  const weeklyMinutes = getWeeklyStudyMinutes(sessions);
  const completedSessionsCount = sessions.filter((s) => s.completed !== false).length;
  const streak = calculateDailyStreak(sessions, tasks);

  // Grouped History by Date
  const groupedHistory = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterday = yesterdayDate.toISOString().split('T')[0];

    const groups: { label: string; date: string; sessions: FocusSession[] }[] = [];

    // Sort descending
    const sorted = [...sessions].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return (b.endTime || '').localeCompare(a.endTime || '');
    });

    sorted.forEach((session) => {
      let groupLabel = session.date;
      if (session.date === today) {
        groupLabel = 'Hoje';
      } else if (session.date === yesterday) {
        groupLabel = 'Ontem';
      } else {
        const [y, m, d] = session.date.split('-');
        groupLabel = `${d}/${m}/${y}`;
      }

      let existing = groups.find((g) => g.label === groupLabel);
      if (!existing) {
        existing = { label: groupLabel, date: session.date, sessions: [] };
        groups.push(existing);
      }
      existing.sessions.push(session);
    });

    return groups;
  }, [sessions]);

  // Tasks available for linking (pending tasks)
  const pendingTasks = useMemo(() => {
    return tasks.filter((t) => t.status === 'pendente');
  }, [tasks]);

  if (!isInitialized) {
    return (
      <div className="py-20 text-center text-slate-400 space-y-2">
        <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin mx-auto" />
        <p className="text-xs">Carregando cronômetro...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-28 max-w-2xl mx-auto">
      {/* 1. Header with Title and Sound Toggle */}
      <div className="flex items-center justify-between pt-1">
        <div>
          <h2 className="text-2xl font-extrabold text-white font-heading tracking-tight">
            Modo Foco
          </h2>
          <p className="text-xs text-slate-400 font-medium">
            Sessão cronometrada com registro automático e sem distrações
          </p>
        </div>

        <button
          onClick={handleToggleSound}
          className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
            soundEnabled
              ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-300 hover:bg-indigo-500/25'
              : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'
          }`}
          title={soundEnabled ? 'Som ao finalizar ativado' : 'Som desativado'}
        >
          {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">Som {soundEnabled ? 'ligado' : 'desligado'}</span>
        </button>
      </div>

      {/* 2. Main Focus Card / Timer Screen */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-slate-900 via-slate-900 to-indigo-950/40 border border-slate-800 p-5 sm:p-7 shadow-2xl text-center space-y-5">
        
        {/* Active vs Idle state */}
        {activeSession ? (
          /* ================= ACTIVE TIMER VIEW ================= */
          <div className="space-y-6 animate-fade-in">
            {/* Status indicator */}
            <div className="flex items-center justify-center">
              <div
                className={`inline-flex items-center space-x-2 px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                  activeSession.isPaused
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 animate-pulse'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${activeSession.isPaused ? 'bg-amber-400' : 'bg-emerald-400'}`} />
                <span>{activeSession.isPaused ? 'Sessão pausada' : 'Foco ativo'}</span>
              </div>
            </div>

            {/* Linked Task Banner if attached */}
            {currentTask ? (
              <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-2xl bg-slate-950/80 border border-indigo-500/30 text-xs text-slate-200 max-w-md mx-auto shadow-inner">
                <BookOpen className="w-4 h-4 text-indigo-400 shrink-0" />
                <span className="truncate font-medium">
                  {currentCategory && (
                    <strong className="text-indigo-300 mr-1.5 font-bold">
                      [{currentCategory.name}]
                    </strong>
                  )}
                  {currentTask.title}
                </span>
              </div>
            ) : (
              <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-[11px] font-medium text-slate-400 bg-slate-950/50 border border-slate-800">
                <span>🎯 Sessão livre de estudos</span>
              </div>
            )}

            {/* Big Centered Timer Display */}
            <div className="relative w-64 h-64 mx-auto flex items-center justify-center">
              {/* Circular SVG Ring */}
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="43"
                  className="text-slate-800/80 stroke-current"
                  strokeWidth="5.5"
                  fill="transparent"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="43"
                  className="text-indigo-500 stroke-current transition-all duration-500 ease-linear"
                  strokeWidth="5.5"
                  strokeDasharray={270.17}
                  strokeDashoffset={270.17 - (270.17 * progressPercent) / 100}
                  strokeLinecap="round"
                  fill="transparent"
                />
              </svg>

              {/* Timer Text inside Ring */}
              <div className="absolute flex flex-col items-center justify-center space-y-1">
                <span className="text-5xl sm:text-6xl font-black text-white font-heading tracking-tight tabular-nums">
                  {formatTime(timeLeftSeconds)}
                </span>
                <span className="text-xs font-semibold text-slate-400">
                  {activeSession.isPaused ? 'Pausado' : 'Tempo restante'}
                </span>
                {pausedSeconds > 0 && (
                  <span className="text-[11px] text-amber-400/80 font-medium">
                    (Pausa: {Math.floor(pausedSeconds / 60)}m {pausedSeconds % 60}s)
                  </span>
                )}
              </div>
            </div>

            {/* Visual Linear Progress Bar */}
            <div className="max-w-xs mx-auto space-y-1.5">
              <div className="w-full bg-slate-950 rounded-full h-2.5 overflow-hidden border border-slate-800 p-0.5">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-400 rounded-full transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-slate-400 font-medium px-1">
                <span>{Math.round(progressPercent)}% concluído</span>
                <span>Planejado: {Math.round(activeSession.plannedSeconds / 60)} min</span>
              </div>
            </div>

            {/* Active Controls: Pausar / Continuar & Finalizar */}
            <div className="flex items-center justify-center space-x-3 pt-2">
              <button
                id="btn-pause-focus"
                onClick={handleTogglePause}
                className={`py-3.5 px-6 rounded-2xl font-heading font-bold text-sm flex items-center space-x-2 transition-all cursor-pointer shadow-lg active:scale-95 ${
                  activeSession.isPaused
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30'
                    : 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-600/30'
                }`}
              >
                {activeSession.isPaused ? (
                  <>
                    <Play className="w-4 h-4 fill-white" />
                    <span>▶ Continuar</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-4 h-4 fill-white" />
                    <span>⏸ Pausar</span>
                  </>
                )}
              </button>

              <button
                id="btn-finish-focus"
                onClick={handleRequestFinish}
                className="py-3.5 px-6 rounded-2xl bg-rose-600/90 hover:bg-rose-500 text-white font-heading font-bold text-sm flex items-center space-x-2 shadow-lg shadow-rose-600/20 transition-all cursor-pointer active:scale-95"
              >
                <Square className="w-4 h-4 fill-white" />
                <span>⏹ Finalizar</span>
              </button>
            </div>
          </div>
        ) : (
          /* ================= IDLE SETUP VIEW ================= */
          <div className="space-y-6">
            <div className="space-y-1">
              <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">
                Sessão de Estudos
              </span>
              <h3 className="text-2xl font-extrabold text-white font-heading">
                Pronto para focar?
              </h3>
              <p className="text-xs text-slate-400">
                Escolha o tempo de dedicação e inicie sua sessão cronometrada
              </p>
            </div>

            {/* Presets List */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300 block text-left">
                Duração da sessão:
              </label>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {PRESET_TIMES.map((minutes) => (
                  <button
                    key={minutes}
                    onClick={() => {
                      setSelectedPreset(minutes);
                      setIsCustomMode(false);
                    }}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      !isCustomMode && selectedPreset === minutes
                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 scale-105 border border-indigo-400/30'
                        : 'bg-slate-800/90 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700/60'
                    }`}
                  >
                    {minutes} min
                  </button>
                ))}

                <button
                  onClick={() => setIsCustomMode(!isCustomMode)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer ${
                    isCustomMode
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 border border-indigo-400/30 scale-105'
                      : 'bg-slate-800/90 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700/60'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Personalizado</span>
                </button>
              </div>
            </div>

            {/* Custom Minutes Slider if selected */}
            {isCustomMode && (
              <div className="p-4 bg-slate-950/80 rounded-2xl border border-slate-800 max-w-sm mx-auto space-y-2.5 text-left animate-fade-in">
                <div className="flex items-center justify-between text-xs text-slate-300 font-medium">
                  <span>Defina os minutos:</span>
                  <span className="font-bold text-indigo-400 text-sm">
                    {customMinutes} minutos
                  </span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="120"
                  step="5"
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(Number(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer h-2 bg-slate-800 rounded-lg"
                />
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>5 min</span>
                  <span>30 min</span>
                  <span>60 min</span>
                  <span>120 min</span>
                </div>
              </div>
            )}

            {/* Select Task or Free Focus */}
            <div className="space-y-1.5 text-left max-w-md mx-auto">
              <label className="text-xs font-semibold text-slate-300 block">
                Vincular a uma tarefa (opcional):
              </label>
              <select
                value={selectedTaskId}
                onChange={(e) => setSelectedTaskId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="">🎯 Foco livre (Sem tarefa vinculada)</option>
                {pendingTasks.map((t) => {
                  const cat = categories.find((c) => c.id === t.categoryId);
                  return (
                    <option key={t.id} value={t.id}>
                      {cat ? `[${cat.name}] ` : ''}{t.title}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Selected Summary Card before start */}
            <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800/80 max-w-sm mx-auto text-xs text-slate-300 flex items-center justify-between">
              <div className="flex items-center space-x-2 text-left truncate">
                <span className="text-base shrink-0">{currentCategory?.icon || '📚'}</span>
                <div className="truncate">
                  <p className="font-bold text-white truncate">
                    {currentTask ? currentTask.title : 'Estudo Livre'}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {currentCategory ? currentCategory.name : 'Geral'}
                  </p>
                </div>
              </div>
              <span className="font-extrabold text-indigo-400 text-sm shrink-0 ml-2">
                {isCustomMode ? customMinutes : selectedPreset} min
              </span>
            </div>

            {/* Big Start Button */}
            <div>
              <button
                id="btn-start-focus-session"
                onClick={handleStartFocus}
                className="w-full max-w-sm mx-auto py-4 px-6 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 hover:brightness-110 active:scale-[0.98] text-white font-heading font-bold text-base shadow-xl shadow-indigo-600/30 flex items-center justify-center space-x-2.5 cursor-pointer transition-all"
              >
                <Play className="w-5 h-5 fill-white text-white" />
                <span>▶ Começar foco</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 3. Session Completed Celebration Modal */}
      {completedSessionData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 text-center">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto text-3xl">
              🎉
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xl font-black text-white font-heading">
                Foco concluído!
              </h3>
              <p className="text-sm text-slate-300 font-medium">
                Você focou por <strong className="text-emerald-400 font-bold">{completedSessionData.minutes} minutos</strong>.
              </p>
              {completedSessionData.taskTitle && (
                <p className="text-xs text-slate-400 pt-1">
                  Estudando:{' '}
                  <span className="text-indigo-300 font-semibold">
                    {completedSessionData.categoryName ? `${completedSessionData.categoryName} • ` : ''}
                    {completedSessionData.taskTitle}
                  </span>
                </p>
              )}
            </div>

            {/* Optional Task completion button if task is linked */}
            {completedSessionData.taskId && onCompleteTaskDirectly && (
              <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2 text-left">
                <p className="text-[11px] text-slate-400">
                  Deseja marcar a tarefa vinculada como concluída?
                </p>
                <button
                  onClick={() => {
                    if (completedSessionData.taskId) {
                      onCompleteTaskDirectly(completedSessionData.taskId);
                      setCompletedSessionData((prev) => (prev ? { ...prev, taskId: undefined } : null));
                    }
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center space-x-1.5 transition-all shadow-md cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Concluir Tarefa</span>
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                onClick={() => setCompletedSessionData(null)}
                className="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors cursor-pointer"
              >
                Voltar ao início
              </button>
              <button
                onClick={() => setCompletedSessionData(null)}
                className="py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors cursor-pointer shadow-md shadow-indigo-600/30"
              >
                Concluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Finish Early Confirmation Dialog */}
      {isFinishConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mx-auto text-xl">
              ⏱️
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-white font-heading">
                Finalizar sessão de foco?
              </h3>
              <p className="text-xs text-slate-400">
                O tempo focado até o momento será registrado no seu histórico diário.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                onClick={() => setIsFinishConfirmOpen(false)}
                className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Continuar focando
              </button>
              <button
                onClick={handleConfirmFinish}
                className="py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold font-heading shadow-md shadow-rose-600/30 transition-all cursor-pointer"
              >
                Finalizar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Estatísticas de Foco */}
      <div className="space-y-3">
        <div className="flex items-center space-x-2 px-1">
          <Target className="w-4 h-4 text-indigo-400" />
          <h3 className="text-sm font-bold text-white font-heading">
            Estatísticas de Foco
          </h3>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {/* Tempo Hoje */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-cyan-400">
              <span className="text-[11px] font-bold">Tempo hoje</span>
              <Clock className="w-3.5 h-3.5" />
            </div>
            <div className="mt-2">
              <div className="text-lg font-black text-white font-heading">
                {formatMinutes(todayMinutes)}
              </div>
              <span className="text-[10px] text-slate-400">Hoje</span>
            </div>
          </div>

          {/* Tempo Esta Semana */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-indigo-400">
              <span className="text-[11px] font-bold">Esta semana</span>
              <Clock className="w-3.5 h-3.5" />
            </div>
            <div className="mt-2">
              <div className="text-lg font-black text-white font-heading">
                {formatMinutes(weeklyMinutes)}
              </div>
              <span className="text-[10px] text-slate-400">Semana</span>
            </div>
          </div>

          {/* Sessões Concluídas */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-emerald-400">
              <span className="text-[11px] font-bold">Sessões</span>
              <Target className="w-3.5 h-3.5" />
            </div>
            <div className="mt-2">
              <div className="text-lg font-black text-white font-heading">
                {completedSessionsCount}
              </div>
              <span className="text-[10px] text-slate-400">Concluídas</span>
            </div>
          </div>

          {/* Sequência */}
          <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-amber-400">
              <span className="text-[11px] font-bold">Sequência</span>
              <Flame className="w-3.5 h-3.5 fill-amber-400" />
            </div>
            <div className="mt-2">
              <div className="text-lg font-black text-white font-heading">
                {streak} {streak === 1 ? 'dia' : 'dias'}
              </div>
              <span className="text-[10px] text-amber-300">Ofensiva</span>
            </div>
          </div>
        </div>
      </div>

      {/* 6. Histórico de Foco Agrupado por Data */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2">
            <History className="w-4 h-4 text-indigo-400" />
            <h3 className="text-sm font-bold text-white font-heading">
              Histórico
            </h3>
          </div>
          <span className="text-xs text-slate-400 font-medium">
            {sessions.length} {sessions.length === 1 ? 'registro' : 'registros'}
          </span>
        </div>

        {groupedHistory.length === 0 ? (
          <div className="py-8 text-center text-slate-400 space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mx-auto text-xl">
              ⏱️
            </div>
            <p className="text-xs font-bold text-slate-300">
              Nenhuma sessão de foco registrada
            </p>
            <p className="text-[11px] text-slate-500">
              Inicie sua primeira sessão de 15, 25 ou 30 minutos acima para começar a registrar seus estudos.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {groupedHistory.map((group) => (
              <div key={group.label} className="space-y-2">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-bold text-indigo-300 font-heading">
                    {group.label}
                  </span>
                  <div className="flex-1 h-px bg-slate-800" />
                </div>

                <div className="space-y-2">
                  {group.sessions.map((session) => {
                    const category = categories.find((c) => c.id === session.categoryId);
                    const focusedMin = session.durationMinutes || Math.round((session.actualSeconds || 0) / 60);

                    return (
                      <div
                        key={session.id}
                        className="flex items-center justify-between p-3 rounded-2xl bg-slate-950/60 border border-slate-800/80 text-xs hover:border-slate-700 transition-colors"
                      >
                        <div className="flex items-center space-x-3 min-w-0 flex-1">
                          <div className="w-8 h-8 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center font-bold shrink-0">
                            ⏱️
                          </div>
                          <div className="truncate flex-1 min-w-0">
                            <div className="flex items-center space-x-1.5 flex-wrap">
                              <span className="font-bold text-white">
                                {focusedMin} min
                              </span>
                              {category && (
                                <span
                                  className="px-2 py-0.5 text-[10px] font-bold rounded-md"
                                  style={{
                                    backgroundColor: `${category.color}20`,
                                    color: category.color,
                                  }}
                                >
                                  {category.name}
                                </span>
                              )}
                              {session.taskTitle && (
                                <span className="text-slate-300 truncate font-medium">
                                  • {session.taskTitle}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400 flex items-center space-x-2 mt-0.5">
                              <span>Horário: {session.startTime} - {session.endTime}</span>
                              {session.pausedSeconds && session.pausedSeconds > 0 ? (
                                <span className="text-amber-400/80">
                                  (Pausa: {Math.round(session.pausedSeconds / 60)} min)
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ml-2 ${
                            session.status === 'partial'
                              ? 'text-amber-300 bg-amber-500/10 border border-amber-500/20'
                              : 'text-emerald-300 bg-emerald-500/10 border border-emerald-500/20'
                          }`}
                        >
                          {session.status === 'partial' ? 'Parcial' : 'Concluído'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
