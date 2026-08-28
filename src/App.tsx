import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Category,
  Task,
  FocusSession,
  PlanningEvent,
  UserSettings,
  TabType
} from './types';
import {
  initDatabase,
  dbSaveTask,
  dbDeleteTask,
  dbSaveCategory,
  dbDeleteCategory,
  dbSaveFocusSession,
  dbSaveEvent,
  dbDeleteEvent,
  dbSaveSettings,
  exportAllData,
  importAllData,
  DEFAULT_SETTINGS,
  DEFAULT_CATEGORIES
} from './db/indexedDb';
import { calculateDailyStreak, getTodayStudyMinutes } from './utils/gamification';
import { Header } from './components/Header';
import { Navigation } from './components/Navigation';
import { DashboardView } from './components/DashboardView';
import { TasksView } from './components/TasksView';
import { FocusView } from './components/FocusView';
import { PlanningView } from './components/PlanningView';
import { ProgressView } from './components/ProgressView';
import { SettingsModal } from './components/SettingsModal';
import { CategoryModal } from './components/CategoryModal';

export default function App() {
  const [currentTab, setCurrentTab] = useState<TabType>('dashboard');
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [events, setEvents] = useState<PlanningEvent[]>([]);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Focus link state
  const [focusedTaskId, setFocusedTaskId] = useState<string | undefined>(undefined);

  // Modal open states
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState<boolean>(false);

  // Load IndexedDB on initialization
  useEffect(() => {
    async function loadData() {
      try {
        const initial = await initDatabase();
        setCategories(initial.categories);
        setTasks(initial.tasks);
        setSessions(initial.sessions);
        setEvents(initial.events);
        setSettings(initial.settings);
      } catch (err) {
        console.error('Erro ao inicializar IndexedDB:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, []);

  // Compute live KPI metrics
  const streak = calculateDailyStreak(sessions, tasks);
  const todayStudyMinutes = getTodayStudyMinutes(sessions);
  const pendingTasksCount = tasks.filter((t) => t.status === 'pendente').length;

  // Task handlers
  const handleSaveTask = async (task: Task) => {
    try {
      await dbSaveTask(task);
      setTasks((prev) => {
        const exists = prev.some((t) => t.id === task.id);
        if (exists) {
          return prev.map((t) => (t.id === task.id ? task : t));
        }
        return [task, ...prev];
      });
    } catch (err) {
      console.error('Erro ao salvar tarefa:', err);
    }
  };

  const handleToggleTask = async (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    const newStatus = task.status === 'pendente' ? 'concluida' : 'pendente';
    const updatedTask: Task = {
      ...task,
      status: newStatus,
      completedAt: newStatus === 'concluida' ? new Date().toISOString() : undefined,
    };

    await handleSaveTask(updatedTask);
  };

  const handleCompleteTaskDirectly = async (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    const updatedTask: Task = {
      ...task,
      status: 'concluida',
      completedAt: new Date().toISOString(),
    };
    await handleSaveTask(updatedTask);
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await dbDeleteTask(taskId);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
    } catch (err) {
      console.error('Erro ao excluir tarefa:', err);
    }
  };

  const handleStartFocusOnTask = (task: Task) => {
    setFocusedTaskId(task.id);
    setCurrentTab('focus');
  };

  // Category handlers
  const handleSaveCategory = async (cat: Category) => {
    try {
      await dbSaveCategory(cat);
      setCategories((prev) => {
        const exists = prev.some((c) => c.id === cat.id);
        if (exists) {
          return prev.map((c) => (c.id === cat.id ? cat : c));
        }
        return [...prev, cat];
      });
    } catch (err) {
      console.error('Erro ao salvar categoria:', err);
    }
  };

  const handleDeleteCategory = async (catId: string) => {
    try {
      await dbDeleteCategory(catId);
      setCategories((prev) => prev.filter((c) => c.id !== catId));
    } catch (err) {
      console.error('Erro ao deletar categoria:', err);
    }
  };

  // Focus Session handler
  const handleSaveFocusSession = async (session: FocusSession) => {
    try {
      await dbSaveFocusSession(session);
      setSessions((prev) => [...prev, session]);
    } catch (err) {
      console.error('Erro ao salvar sessão de foco:', err);
    }
  };

  // Event handlers
  const handleSaveEvent = async (event: PlanningEvent) => {
    try {
      await dbSaveEvent(event);
      setEvents((prev) => {
        const exists = prev.some((e) => e.id === event.id);
        if (exists) {
          return prev.map((e) => (e.id === event.id ? event : e));
        }
        return [...prev, event];
      });
    } catch (err) {
      console.error('Erro ao salvar evento:', err);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    try {
      await dbDeleteEvent(eventId);
      setEvents((prev) => prev.filter((e) => e.id !== eventId));
    } catch (err) {
      console.error('Erro ao excluir evento:', err);
    }
  };

  // Settings handler
  const handleSaveSettings = async (newSettings: UserSettings) => {
    try {
      await dbSaveSettings(newSettings);
      setSettings(newSettings);
    } catch (err) {
      console.error('Erro ao salvar configurações:', err);
    }
  };

  // Backup export / import
  const handleExportBackup = async () => {
    try {
      const dataJson = await exportAllData();
      const blob = new Blob([dataJson], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `al-studio-foco-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Erro ao exportar backup:', err);
    }
  };

  const handleImportBackup = async (jsonString: string): Promise<boolean> => {
    return await importAllData(jsonString);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4 text-white p-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-500 to-cyan-400 p-0.5 animate-spin">
          <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center text-xl font-black">
            ⚡
          </div>
        </div>
        <div className="text-center">
          <h2 className="text-lg font-bold font-heading">AL Studio Foco</h2>
          <p className="text-xs text-slate-400">Carregando seus estudos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-indigo-500 selection:text-white">
      {/* Top App Bar */}
      <Header
        settings={settings}
        streak={streak}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onNavigateToProgress={() => setCurrentTab('progress')}
      />

      {/* Main Content View with animated transition */}
      <main className="flex-1 w-full px-4 pt-3 max-w-2xl mx-auto">
        <AnimatePresence mode="wait">
          {currentTab === 'dashboard' && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
            >
              <DashboardView
                settings={settings}
                todayMinutes={todayStudyMinutes}
                tasks={tasks}
                events={events}
                categories={categories}
                sessions={sessions}
                streak={streak}
                onStartFocus={() => {
                  setFocusedTaskId(undefined);
                  setCurrentTab('focus');
                }}
                onToggleTask={handleToggleTask}
                onNavigate={(tab) => setCurrentTab(tab)}
                onStartFocusOnTask={handleStartFocusOnTask}
              />
            </motion.div>
          )}

          {currentTab === 'tasks' && (
            <motion.div
              key="tasks"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
            >
              <TasksView
                tasks={tasks}
                categories={categories}
                sessions={sessions}
                onSaveTask={handleSaveTask}
                onDeleteTask={handleDeleteTask}
                onToggleTask={handleToggleTask}
                onOpenCategoryManager={() => setIsCategoryModalOpen(true)}
                onStartFocusOnTask={handleStartFocusOnTask}
              />
            </motion.div>
          )}

          {currentTab === 'focus' && (
            <motion.div
              key="focus"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
            >
              <FocusView
                categories={categories}
                tasks={tasks}
                settings={settings}
                sessions={sessions}
                onSaveSession={handleSaveFocusSession}
                initialTaskId={focusedTaskId}
                onCompleteTaskDirectly={handleCompleteTaskDirectly}
                onUpdateSettings={handleSaveSettings}
              />
            </motion.div>
          )}

          {currentTab === 'planning' && (
            <motion.div
              key="planning"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
            >
              <PlanningView
                events={events}
                tasks={tasks}
                sessions={sessions}
                categories={categories}
                onSaveEvent={handleSaveEvent}
                onDeleteEvent={handleDeleteEvent}
                onToggleTask={handleToggleTask}
              />
            </motion.div>
          )}

          {currentTab === 'progress' && (
            <motion.div
              key="progress"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
            >
              <ProgressView
                sessions={sessions}
                tasks={tasks}
                settings={settings}
                categories={categories}
                onUpdateSettings={handleSaveSettings}
                onNavigate={(tab) => setCurrentTab(tab)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Fixed Bottom Navigation */}
      <Navigation
        currentTab={currentTab}
        onSelectTab={(tab) => setCurrentTab(tab)}
        pendingTasksCount={pendingTasksCount}
      />

      {/* Settings Modal */}
      {isSettingsOpen && (
        <SettingsModal
          settings={settings}
          onSaveSettings={handleSaveSettings}
          onExportBackup={handleExportBackup}
          onImportBackup={handleImportBackup}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}

      {/* Categories Manager Modal */}
      {isCategoryModalOpen && (
        <CategoryModal
          categories={categories}
          onSaveCategory={handleSaveCategory}
          onDeleteCategory={handleDeleteCategory}
          onClose={() => setIsCategoryModalOpen(false)}
        />
      )}
    </div>
  );
}
