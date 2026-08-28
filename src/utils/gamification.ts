import { FocusSession, Task, AchievementBadge, DayStudyStat, Category } from '../types';

/**
 * Calculates current study streak based strictly on days with completed/recorded study sessions.
 * A day counts when the user has at least 1 focus session with >0 minutes on that day.
 * If today has a session, streak starts at 1 and counts consecutive previous days.
 * If today doesn't have a session yet, but yesterday did, streak holds the count up to yesterday.
 * If neither today nor yesterday has a session, streak is 0.
 */
export function calculateDailyStreak(sessions: FocusSession[], _tasks?: Task[]): number {
  const activeDates = new Set<string>();

  sessions.forEach((s) => {
    const mins = s.durationMinutes || Math.round((s.actualSeconds || 0) / 60);
    if (s.date && mins > 0) {
      activeDates.add(s.date);
    }
  });

  if (activeDates.size === 0) return 0;

  const today = new Date();
  const formatYMD = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const todayStr = formatYMD(today);

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = formatYMD(yesterday);

  let currentStreak = 0;
  let checkDate = new Date(today);

  if (activeDates.has(todayStr)) {
    currentStreak++;
    checkDate.setDate(checkDate.getDate() - 1);
    while (true) {
      const dateStr = formatYMD(checkDate);
      if (activeDates.has(dateStr)) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }
  } else if (activeDates.has(yesterdayStr)) {
    checkDate = new Date(yesterday);
    while (true) {
      const dateStr = formatYMD(checkDate);
      if (activeDates.has(dateStr)) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }
  } else {
    return 0;
  }

  return currentStreak;
}

/**
 * Formats minutes nicely as "Xh Ymin", "Xh" or "Y min"
 */
export function formatMinutes(totalMinutes: number): string {
  if (!totalMinutes || totalMinutes <= 0) return '0 min';
  const hours = Math.floor(totalMinutes / 60);
  const mins = Math.round(totalMinutes % 60);

  if (hours > 0 && mins > 0) {
    return `${hours}h ${mins}min`;
  }
  if (hours > 0 && mins === 0) {
    return `${hours}h`;
  }
  return `${mins} min`;
}

/**
 * Returns focus statistics dedicated to a specific task
 */
export function getTaskFocusStats(taskId: string, sessions: FocusSession[]): {
  totalMinutes: number;
  totalSeconds: number;
  sessionCount: number;
  formatted: string;
} {
  const taskSessions = sessions.filter((s) => s.taskId === taskId);
  const totalSeconds = taskSessions.reduce(
    (acc, s) => acc + (s.focusedSeconds || s.actualSeconds || s.durationMinutes * 60),
    0
  );
  const totalMinutes = Math.round(totalSeconds / 60);

  return {
    totalMinutes,
    totalSeconds,
    sessionCount: taskSessions.length,
    formatted: formatMinutes(totalMinutes),
  };
}

/**
 * Returns total study minutes today
 */
export function getTodayStudyMinutes(sessions: FocusSession[]): number {
  const today = new Date().toISOString().split('T')[0];
  return sessions
    .filter((s) => s.date === today)
    .reduce((acc, s) => acc + (s.durationMinutes || Math.round((s.actualSeconds || 0) / 60)), 0);
}

/**
 * Returns total study minutes in the current week (Monday to Sunday)
 */
export function getWeeklyStudyMinutes(sessions: FocusSession[]): number {
  const now = new Date();
  const dayOfWeek = (now.getDay() + 6) % 7; // 0 = Monday, 6 = Sunday
  const monday = new Date(now);
  monday.setDate(now.getDate() - dayOfWeek);
  monday.setHours(0, 0, 0, 0);

  const mondayStr = monday.toISOString().split('T')[0];

  return sessions
    .filter((s) => s.date >= mondayStr)
    .reduce((acc, s) => acc + (s.durationMinutes || Math.round((s.actualSeconds || 0) / 60)), 0);
}

/**
 * Returns total study minutes in the current month
 */
export function getMonthStudyMinutes(sessions: FocusSession[]): number {
  const now = new Date();
  const yearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return sessions
    .filter((s) => s.date && s.date.startsWith(yearMonth))
    .reduce((acc, s) => acc + (s.durationMinutes || Math.round((s.actualSeconds || 0) / 60)), 0);
}

/**
 * Returns stats for each day of the current week (SEG to DOM)
 */
export function getWeeklyChartStats(sessions: FocusSession[], tasks: Task[]): DayStudyStat[] {
  const days = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'];
  const result: DayStudyStat[] = [];

  const now = new Date();
  const currentDayIndex = (now.getDay() + 6) % 7; // 0 = Mon, 6 = Sun
  const monday = new Date(now);
  monday.setDate(now.getDate() - currentDayIndex);

  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const dateStr = d.toISOString().split('T')[0];

    const daySessions = sessions.filter((s) => s.date === dateStr);
    const dayTasks = tasks.filter((t) => t.completedAt && t.completedAt.startsWith(dateStr));

    const totalMin = daySessions.reduce(
      (acc, s) => acc + (s.durationMinutes || Math.round((s.actualSeconds || 0) / 60)),
      0
    );

    result.push({
      date: dateStr,
      dayLabel: days[i],
      minutes: totalMin,
      sessionsCount: daySessions.length,
      tasksCompleted: dayTasks.length,
    });
  }

  return result;
}

/**
 * Calculates study time distribution by category/subject
 */
export function getSubjectStudyStats(
  sessions: FocusSession[],
  tasks: Task[],
  categories: Category[]
): {
  categoryId: string;
  name: string;
  color: string;
  icon: string;
  minutes: number;
  formatted: string;
  percent: number;
  sessionCount: number;
}[] {
  const categoryMap: Record<
    string,
    {
      minutes: number;
      sessionCount: number;
    }
  > = {};

  let totalMinsAll = 0;

  sessions.forEach((s) => {
    const sMinutes = s.durationMinutes || Math.round((s.actualSeconds || 0) / 60);
    totalMinsAll += sMinutes;

    // Determine category from session or linked task
    let catId = s.categoryId;
    if (!catId && s.taskId) {
      const linkedTask = tasks.find((t) => t.id === s.taskId);
      if (linkedTask) catId = linkedTask.categoryId;
    }
    const finalCatId = catId || 'sem-categoria';

    if (!categoryMap[finalCatId]) {
      categoryMap[finalCatId] = { minutes: 0, sessionCount: 0 };
    }
    categoryMap[finalCatId].minutes += sMinutes;
    categoryMap[finalCatId].sessionCount += 1;
  });

  const getCategoryDetails = (id: string) => {
    if (id === 'sem-categoria') {
      return { name: 'Geral / Livre', color: '#64748b', icon: '🎯' };
    }
    const found = categories.find((c) => c.id === id);
    if (found) return { name: found.name, color: found.color, icon: found.icon || '📚' };
    return { name: 'Matéria', color: '#6366f1', icon: '📚' };
  };

  const results = Object.entries(categoryMap).map(([catId, data]) => {
    const details = getCategoryDetails(catId);
    const percent = totalMinsAll > 0 ? Math.round((data.minutes / totalMinsAll) * 100) : 0;

    return {
      categoryId: catId,
      name: details.name,
      color: details.color,
      icon: details.icon,
      minutes: data.minutes,
      formatted: formatMinutes(data.minutes),
      percent,
      sessionCount: data.sessionCount,
    };
  });

  return results.sort((a, b) => b.minutes - a.minutes);
}

export interface DetailedAchievement extends AchievementBadge {
  currentValue: number;
  targetValue: number;
  progressPercent: number;
  remainingText: string;
}

/**
 * Computes all lightweight achievements based on real data
 */
export function computeBadges(
  sessions: FocusSession[],
  tasks: Task[],
  streak: number,
  dailyGoalMinutes: number = 60
): DetailedAchievement[] {
  const totalMinutes = sessions.reduce(
    (acc, s) => acc + (s.durationMinutes || Math.round((s.actualSeconds || 0) / 60)),
    0
  );
  const totalHours = Math.floor(totalMinutes / 60);
  const totalSessions = sessions.length;
  const completedTasks = tasks.filter((t) => t.status === 'concluida').length;

  const todayMinutes = getTodayStudyMinutes(sessions);
  const dailyGoalReached = todayMinutes >= dailyGoalMinutes && dailyGoalMinutes > 0;

  const badgeDefinitions: {
    id: string;
    title: string;
    description: string;
    icon: string;
    category: 'streak' | 'sessions' | 'hours' | 'tasks';
    currentValue: number;
    targetValue: number;
    unlocked: boolean;
    getRemainingText: (current: number, target: number) => string;
  }[] = [
    {
      id: 'first-session',
      title: 'Primeiro Passo',
      description: 'Você concluiu sua primeira sessão de foco.',
      icon: '⭐',
      category: 'sessions',
      currentValue: totalSessions,
      targetValue: 1,
      unlocked: totalSessions >= 1,
      getRemainingText: () => 'Inicie sua 1ª sessão de foco para desbloquear.',
    },
    {
      id: 'daily-goal',
      title: 'Meta Diária',
      description: 'Você completou sua meta diária de estudo.',
      icon: '🎯',
      category: 'hours',
      currentValue: todayMinutes,
      targetValue: dailyGoalMinutes,
      unlocked: dailyGoalReached,
      getRemainingText: (current, target) =>
        `Faltam ${Math.max(0, target - current)} min de estudo hoje para desbloquear.`,
    },
    {
      id: 'streak-3',
      title: '3 Dias Seguidos',
      description: 'Você estudou durante 3 dias consecutivos.',
      icon: '🔥',
      category: 'streak',
      currentValue: streak,
      targetValue: 3,
      unlocked: streak >= 3,
      getRemainingText: (current, target) =>
        `Estude por mais ${Math.max(0, target - current)} ${
          target - current === 1 ? 'dia consecutivo' : 'dias consecutivos'
        } para desbloquear.`,
    },
    {
      id: 'streak-5',
      title: '5 Dias Seguidos',
      description: 'Você manteve o hábito por 5 dias seguidos.',
      icon: '⚡',
      category: 'streak',
      currentValue: streak,
      targetValue: 5,
      unlocked: streak >= 5,
      getRemainingText: (current, target) =>
        `Estude por mais ${Math.max(0, target - current)} dias consecutivos para desbloquear.`,
    },
    {
      id: 'streak-7',
      title: 'Semana Perfeita',
      description: 'Você estudou durante 7 dias consecutivos.',
      icon: '🌟',
      category: 'streak',
      currentValue: streak,
      targetValue: 7,
      unlocked: streak >= 7,
      getRemainingText: (current, target) =>
        `Faltam ${Math.max(0, target - current)} dias seguidos para desbloquear.`,
    },
    {
      id: 'sess-10',
      title: '10 Sessões de Foco',
      description: 'Você concluiu 10 sessões de estudo.',
      icon: '🏆',
      category: 'sessions',
      currentValue: totalSessions,
      targetValue: 10,
      unlocked: totalSessions >= 10,
      getRemainingText: (current, target) =>
        `Conclua mais ${Math.max(0, target - current)} ${
          target - current === 1 ? 'sessão' : 'sessões'
        } de foco para desbloquear.`,
    },
    {
      id: 'sess-25',
      title: '25 Sessões de Foco',
      description: 'Você atingiu a marca de 25 sessões concluídas.',
      icon: '🚀',
      category: 'sessions',
      currentValue: totalSessions,
      targetValue: 25,
      unlocked: totalSessions >= 25,
      getRemainingText: (current, target) =>
        `Faltam ${Math.max(0, target - current)} sessões para desbloquear.`,
    },
    {
      id: 'hours-1',
      title: '1 Hora de Estudo',
      description: 'Você acumulou sua primeira hora de foco total.',
      icon: '⏱️',
      category: 'hours',
      currentValue: totalMinutes,
      targetValue: 60,
      unlocked: totalMinutes >= 60,
      getRemainingText: (current, target) =>
        `Estude mais ${Math.max(0, target - current)} min para desbloquear.`,
    },
    {
      id: 'hours-5',
      title: '5 Horas de Estudo',
      description: 'Você atingiu 5 horas totais de estudo.',
      icon: '📚',
      category: 'hours',
      currentValue: totalMinutes,
      targetValue: 300,
      unlocked: totalMinutes >= 300,
      getRemainingText: (current, target) => {
        const remMins = Math.max(0, target - current);
        return `Estude mais ${formatMinutes(remMins)} para desbloquear.`;
      },
    },
    {
      id: 'hours-10',
      title: '10 Horas Estudadas',
      description: 'Você acumulou 10 horas de aprendizado e dedicação.',
      icon: '💎',
      category: 'hours',
      currentValue: totalMinutes,
      targetValue: 600,
      unlocked: totalMinutes >= 600,
      getRemainingText: (current, target) => {
        const remMins = Math.max(0, target - current);
        return `Estude mais ${formatMinutes(remMins)} para desbloquear.`;
      },
    },
    {
      id: 'tasks-5',
      title: 'Organizador Júnior',
      description: 'Você concluiu 5 tarefas escolares.',
      icon: '✅',
      category: 'tasks',
      currentValue: completedTasks,
      targetValue: 5,
      unlocked: completedTasks >= 5,
      getRemainingText: (current, target) =>
        `Conclua mais ${Math.max(0, target - current)} ${
          target - current === 1 ? 'tarefa' : 'tarefas'
        } para desbloquear.`,
    },
    {
      id: 'tasks-20',
      title: 'Produtividade Ninja',
      description: 'Você concluiu 20 tarefas escolares com sucesso.',
      icon: '👑',
      category: 'tasks',
      currentValue: completedTasks,
      targetValue: 20,
      unlocked: completedTasks >= 20,
      getRemainingText: (current, target) =>
        `Conclua mais ${Math.max(0, target - current)} tarefas para desbloquear.`,
    },
  ];

  return badgeDefinitions.map((b) => {
    const progressPercent = Math.min(100, Math.max(0, Math.round((b.currentValue / b.targetValue) * 100)));
    return {
      id: b.id,
      title: b.title,
      description: b.description,
      icon: b.icon,
      category: b.category,
      target: b.targetValue,
      currentValue: b.currentValue,
      targetValue: b.targetValue,
      progressPercent,
      unlocked: b.unlocked,
      remainingText: b.getRemainingText(b.currentValue, b.targetValue),
    };
  });
}
