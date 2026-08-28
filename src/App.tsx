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
import { PwaInstallBanner } from './components/PwaInstallBanner';
import { ToastContainer, ToastMessage, ToastType } from './components/Toast';

export default function App() {
  const [currentTab, setCurrentTab] = useState<TabType>(() => {
    // Check URL parameters for PWA shortcut links
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab') as TabType | null;
      if (tabParam && ['dashboard', 'tasks', 'focus', 'planning', 'progress'].includes(tabParam)) {
        return tabParam;
      }
    }
    return 'dashboard';
  });
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [events, setEvents] = useState<PlanningEvent[]>([]);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = (message: string, type: ToastType = 'success', title?: string) => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    const newToast: ToastMessage = { id, message, type, title };
    setToasts((prev) => [...prev.slice(-3), newToast]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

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

  // Synchronize Theme (Light / Dark / System)
  useEffect(() => {
    const applyTheme = () => {
      const root = document.documentElement;
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      const isDark =
        settings.theme === 'dark' ||
        (settings.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

      if (isDark) {
        root.classList.add('dark');
        root.classList.remove('light');
        if (themeMeta) themeMeta.setAttribute('content', '#020617');
      } else {
        root.classList.add('light');
        root.classList.remove('dark');
        if (themeMeta) themeMeta.setAttribute('content', '#f8fafc');
      }
    };

    applyTheme();

    if (settings.theme === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handleChange = () => applyTheme();
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
  }, [settings.theme]);

  // Compute live KPI metrics
  const streak = calculateDailyStreak(sessions, tasks);
  const todayStudyMinutes = getTodayStudyMinutes(sessions);
  const pendingTasksCount = tasks.filter((t) => t.status === 'pendente').length;

  // Task handlers
  const handleSaveTask = async (task: Task) => {
    try {
      const isExisting = tasks.some((t) => t.id === task.id);
      await dbSaveTask(task);
      setTasks((prev) => {
        const exists = prev.some((t) => t.id === task.id);
        if (exists) {
          return prev.map((t) => (t.id === task.id ? task : t));
        }
        return [task, ...prev];
      });
      showToast(
        isExisting ? 'Tarefa atualizada com sucesso.' : 'Tarefa criada com sucesso! 📝',
        'success'
      );
    } catch (err) {
      console.error('Erro ao salvar tarefa:', err);
      showToast('Não foi possível salvar a tarefa. Tente novamente.', 'error');
    }
  };

  const handleToggleTask = async (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    const isCompleting = task.status === 'pendente';
    const newStatus = isCompleting ? 'concluida' : 'pendente';
    const updatedTask: Task = {
      ...task,
      status: newStatus,
      completedAt: newStatus === 'concluida' ? new Date().toISOString() : undefined,
    };

    try {
      await dbSaveTask(updatedTask);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updatedTask : t)));
      if (isCompleting) {
        showToast('Tarefa concluída! 🎉', 'achievement');
      } else {
        showToast('Tarefa marcada como pendente.', 'info');
      }
    } catch (err) {
      console.error('Erro ao alternar status da tarefa:', err);
      showToast('Não foi possível atualizar a tarefa.', 'error');
    }
  };

  const handleCompleteTaskDirectly = async (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    const updatedTask: Task = {
      ...task,
      status: 'concluida',
      completedAt: new Date().toISOString(),
    };
    try {
      await dbSaveTask(updatedTask);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updatedTask : t)));
      showToast('Tarefa concluída! 🎉', 'achievement');
    } catch (err) {
      console.error('Erro ao concluir tarefa:', err);
      showToast('Não foi possível concluir a tarefa.', 'error');
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await dbDeleteTask(taskId);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      showToast('Item excluído.', 'info');
    } catch (err) {
      console.error('Erro ao excluir tarefa:', err);
      showToast('Não foi possível excluir o item.', 'error');
    }
  };

  const handleStartFocusOnTask = (task: Task) => {
    setFocusedTaskId(task.id);
    setCurrentTab('focus');
    showToast(`Iniciando foco em: ${task.title}`, 'info');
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
      showToast('Matéria salva com sucesso! 🏷️', 'success');
    } catch (err) {
      console.error('Erro ao salvar categoria:', err);
      showToast('Não foi possível salvar a matéria.', 'error');
    }
  };

  const handleDeleteCategory = async (catId: string) => {
    try {
      await dbDeleteCategory(catId);
      setCategories((prev) => prev.filter((c) => c.id !== catId));
      showToast('Matéria removida.', 'info');
    } catch (err) {
      console.error('Erro ao deletar categoria:', err);
      showToast('Não foi possível remover a matéria.', 'error');
    }
  };

  // Focus Session handler
  const handleSaveFocusSession = async (session: FocusSession) => {
    try {
      await dbSaveFocusSession(session);
      setSessions((prev) => [...prev, session]);

      const goalMin = Math.max(1, settings.dailyGoalMinutes || 60);
      const totalToday = getTodayStudyMinutes([...sessions, session]);
      if (totalToday >= goalMin) {
        showToast('Meta diária de foco alcançada! 🏆', 'achievement', 'Parabéns!');
      } else {
        showToast('Sessão de foco registrada com sucesso! ⏱️', 'success');
      }
    } catch (err) {
      console.error('Erro ao salvar sessão de foco:', err);
      showToast('Não foi possível registrar a sessão de foco.', 'error');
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
      showToast('Evento salvo com sucesso! 📅', 'success');
    } catch (err) {
      console.error('Erro ao salvar evento:', err);
      showToast('Não foi possível salvar o evento.', 'error');
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    try {
      await dbDeleteEvent(eventId);
      setEvents((prev) => prev.filter((e) => e.id !== eventId));
      showToast('Evento excluído.', 'info');
    } catch (err) {
      console.error('Erro ao excluir evento:', err);
      showToast('Não foi possível excluir o evento.', 'error');
    }
  };

  // Settings handler
  const handleSaveSettings = async (newSettings: UserSettings) => {
    try {
      await dbSaveSettings(newSettings);
      setSettings(newSettings);
      showToast('Configurações salvas com sucesso.', 'success');
    } catch (err) {
      console.error('Erro ao salvar configurações:', err);
      showToast('Não foi possível salvar as configurações.', 'error');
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
      showToast('Backup dos dados exportado com sucesso! 💾', 'success');
    } catch (err) {
      console.error('Erro ao exportar backup:', err);
      showToast('Falha ao exportar backup.', 'error');
    }
  };

  const handleImportBackup = async (jsonString: string): Promise<boolean> => {
    const success = await importAllData(jsonString);
    if (success) {
      showToast('Backup restaurado com sucesso! 🔄', 'success');
    }
    return success;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4 text-white p-6">
        <div className="relative flex items-center justify-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-cyan-400 p-0.5 shadow-2xl shadow-indigo-500/30 animate-pulse">
            <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center text-2xl font-black">
              ⚡
            </div>
          </div>
        </div>
        <div className="text-center space-y-1">
          <h1 className="text-xl font-extrabold font-heading tracking-tight text-white">
            AL Studio Foco
          </h1>
          <p className="text-xs text-indigo-300 font-medium">
            Preparando seu espaço de foco...
          </p>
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
        {/* PWA Install Banner */}
        <PwaInstallBanner />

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
          categories={categories}
          tasks={tasks}
          sessions={sessions}
          events={events}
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

      {/* Global User Toast Feedback Container */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
