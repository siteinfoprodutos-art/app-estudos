export type PriorityType = 'baixa' | 'media' | 'alta' | 'urgente';
export type TaskStatus = 'pendente' | 'concluida';
export type EventType = 'prova' | 'trabalho' | 'apresentacao' | 'entrega' | 'outro' | 'evento';
export type TabType = 'dashboard' | 'tasks' | 'focus' | 'planning' | 'progress';
export type PlanningViewMode = 'hoje' | 'semana' | 'mes';
export type TaskFilterType = 'all' | 'pendente' | 'concluida' | 'hoje' | 'atrasadas';

export interface Category {
  id: string;
  name: string;
  color: string; // e.g. '#6366f1', '#ec4899', etc.
  icon?: string;
  isDefault?: boolean;
}

export interface Task {
  id: string;
  title: string;
  categoryId: string;
  date: string; // YYYY-MM-DD
  priority: PriorityType;
  status: TaskStatus;
  notes?: string;
  createdAt: string;
  completedAt?: string;
}

export type FocusSessionStatus = 'completed' | 'partial' | 'canceled';

export interface FocusSession {
  id: string;
  date: string; // YYYY-MM-DD
  durationMinutes: number; // e.g. 25
  actualSeconds: number; // e.g. 1500
  plannedSeconds?: number; // e.g. 1500
  focusedSeconds?: number; // e.g. 1500
  pausedSeconds?: number; // e.g. 120
  startTime: string; // HH:mm or ISO
  endTime: string; // HH:mm or ISO
  categoryId?: string;
  taskId?: string;
  taskTitle?: string;
  completed: boolean;
  status?: FocusSessionStatus;
  createdAt?: string;
}

export interface ActiveFocusState {
  id: string;
  taskId?: string;
  taskTitle?: string;
  categoryId?: string;
  plannedSeconds: number;
  startTimestamp: number; // ms timestamp
  isPaused: boolean;
  pausedAtTimestamp?: number; // ms timestamp when paused
  accumulatedPausedMs: number;
  sessionStartTimeFormatted: string;
  date: string; // YYYY-MM-DD
}

export interface PlanningEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  type: EventType;
  categoryId?: string;
  notes?: string;
  completed?: boolean;
  createdAt: string;
}

export type SoundType = 'sino' | 'digital' | 'zen' | 'energia';

export interface UserSettings {
  userName: string;
  avatar: string; // avatar identifier or emoji or dataUrl
  dailyGoalMinutes: number; // default 60 min
  weeklyGoalHours: number; // default 5 hours
  theme: 'light' | 'dark' | 'system';
  soundEnabled: boolean;
  soundVolume: number; // 0 to 1
  soundType?: SoundType;
  notificationsEnabled: boolean;
  onboardingCompleted: boolean;
  defaultFocusMinutes?: number;
  defaultShortBreakMinutes?: number;
  defaultLongBreakMinutes?: number;
  autoStartBreaks?: boolean;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: 'streak' | 'sessions' | 'hours' | 'tasks';
  target: number;
  unlocked: boolean;
  unlockedAt?: string;
}

export interface DayStudyStat {
  date: string; // YYYY-MM-DD
  dayLabel: string; // SEG, TER, etc.
  minutes: number;
  sessionsCount: number;
  tasksCompleted: number;
}
