import { Category, Task, FocusSession, PlanningEvent, UserSettings, ActiveFocusState } from '../types';

const DB_NAME = 'al_studio_foco_db';
const DB_VERSION = 1;

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-matematica', name: 'Matemática', color: '#3b82f6', icon: '📐', isDefault: true },
  { id: 'cat-portugues', name: 'Português', color: '#ec4899', icon: '📚', isDefault: true },
  { id: 'cat-historia', name: 'História', color: '#f59e0b', icon: '🏛️', isDefault: true },
  { id: 'cat-geografia', name: 'Geografia', color: '#10b981', icon: '🌍', isDefault: true },
  { id: 'cat-ingles', name: 'Inglês', color: '#8b5cf6', icon: '🗣️', isDefault: true },
  { id: 'cat-ciencias', name: 'Ciências', color: '#06b6d4', icon: '🔬', isDefault: true },
  { id: 'cat-trabalho', name: 'Trabalho escolar', color: '#f97316', icon: '📝', isDefault: true },
  { id: 'cat-outros', name: 'Outros', color: '#64748b', icon: '📌', isDefault: true },
];

export const DEFAULT_SETTINGS: UserSettings = {
  userName: 'Estudante',
  avatar: '⚡',
  dailyGoalMinutes: 60,
  weeklyGoalHours: 5,
  theme: 'dark',
  soundEnabled: true,
  soundVolume: 0.8,
  soundType: 'sino',
  notificationsEnabled: false,
  onboardingCompleted: true,
  defaultFocusMinutes: 25,
  defaultShortBreakMinutes: 5,
  defaultLongBreakMinutes: 15,
  autoStartBreaks: false,
};

function getTodayString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);

    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      if (!db.objectStoreNames.contains('categories')) {
        const catStore = db.createObjectStore('categories', { keyPath: 'id' });
        catStore.createIndex('name', 'name', { unique: false });
      }

      if (!db.objectStoreNames.contains('tasks')) {
        const taskStore = db.createObjectStore('tasks', { keyPath: 'id' });
        taskStore.createIndex('date', 'date', { unique: false });
        taskStore.createIndex('categoryId', 'categoryId', { unique: false });
        taskStore.createIndex('status', 'status', { unique: false });
      }

      if (!db.objectStoreNames.contains('focus_sessions')) {
        const focusStore = db.createObjectStore('focus_sessions', { keyPath: 'id' });
        focusStore.createIndex('date', 'date', { unique: false });
      }

      if (!db.objectStoreNames.contains('events')) {
        const eventStore = db.createObjectStore('events', { keyPath: 'id' });
        eventStore.createIndex('date', 'date', { unique: false });
        eventStore.createIndex('type', 'type', { unique: false });
      }

      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'key' });
      }
    };
  });
}

export async function initDatabase(): Promise<{
  categories: Category[];
  tasks: Task[];
  sessions: FocusSession[];
  events: PlanningEvent[];
  settings: UserSettings;
}> {
  const db = await openDB();

  // Check categories
  let categories = await getAllFromStore<Category>(db, 'categories');
  if (categories.length === 0) {
    for (const cat of DEFAULT_CATEGORIES) {
      await putToStore(db, 'categories', cat);
    }
    categories = [...DEFAULT_CATEGORIES];
  }

  // Check settings
  const storedSettings = await getFromStore<{ key: string; value: UserSettings }>(db, 'settings', 'user_config');
  let settings = storedSettings ? storedSettings.value : DEFAULT_SETTINGS;
  if (!storedSettings) {
    await putToStore(db, 'settings', { key: 'user_config', value: DEFAULT_SETTINGS });
  }

  // Check tasks & seed initial samples if database is brand new
  let tasks = await getAllFromStore<Task>(db, 'tasks');
  let events = await getAllFromStore<PlanningEvent>(db, 'events');
  const sessions = await getAllFromStore<FocusSession>(db, 'focus_sessions');

  if (tasks.length === 0 && events.length === 0 && sessions.length === 0) {
    const today = getTodayString();
    
    // Sample starter tasks
    const initialTasks: Task[] = [
      {
        id: 'task-welcome-1',
        title: 'Revisar anotações de Matemática',
        categoryId: 'cat-matematica',
        date: today,
        priority: 'alta',
        status: 'pendente',
        notes: 'Capítulo 3: Equações e Funções',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'task-welcome-2',
        title: 'Ler 10 páginas do livro de Português',
        categoryId: 'cat-portugues',
        date: today,
        priority: 'media',
        status: 'pendente',
        notes: 'Literatura contemporânea',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'task-welcome-3',
        title: 'Organizar materiais da semana',
        categoryId: 'cat-trabalho',
        date: today,
        priority: 'baixa',
        status: 'concluida',
        notes: 'Cadernos e fichamentos organizados',
        createdAt: new Date(Date.now() - 3600000).toISOString(),
        completedAt: new Date().toISOString(),
      }
    ];

    for (const t of initialTasks) {
      await putToStore(db, 'tasks', t);
    }
    tasks = initialTasks;

    // Sample starter events (next week)
    const inThreeDays = new Date();
    inThreeDays.setDate(inThreeDays.getDate() + 3);
    const inThreeDaysStr = inThreeDays.toISOString().split('T')[0];

    const inSixDays = new Date();
    inSixDays.setDate(inSixDays.getDate() + 6);
    const inSixDaysStr = inSixDays.toISOString().split('T')[0];

    const initialEvents: PlanningEvent[] = [
      {
        id: 'event-init-1',
        title: 'Prova de Matemática',
        date: inThreeDaysStr,
        time: '08:30',
        type: 'prova',
        categoryId: 'cat-matematica',
        notes: 'Capítulos 1 a 4. Trazer calculadora e régua.',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'event-init-2',
        title: 'Trabalho de História em grupo',
        date: inSixDaysStr,
        time: '14:00',
        type: 'trabalho',
        categoryId: 'cat-historia',
        notes: 'Revolução Industrial — Entrega do relatório impresso.',
        createdAt: new Date().toISOString(),
      }
    ];

    for (const ev of initialEvents) {
      await putToStore(db, 'events', ev);
    }
    events = initialEvents;
  }

  return { categories, tasks, sessions, events, settings };
}

// Generic Store Operations
function getAllFromStore<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

function getFromStore<T>(db: IDBDatabase, storeName: string, key: IDBValidKey): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const request = store.get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function putToStore<T>(db: IDBDatabase, storeName: string, item: T): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.put(item);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

function deleteFromStore(db: IDBDatabase, storeName: string, key: IDBValidKey): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.delete(key);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

function clearStore(db: IDBDatabase, storeName: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.clear();
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

// --- Specific CRUD Exports ---

export async function dbSaveTask(task: Task): Promise<void> {
  const db = await openDB();
  await putToStore(db, 'tasks', task);
}

export async function dbDeleteTask(taskId: string): Promise<void> {
  const db = await openDB();
  await deleteFromStore(db, 'tasks', taskId);
}

export async function dbSaveCategory(category: Category): Promise<void> {
  const db = await openDB();
  await putToStore(db, 'categories', category);
}

export async function dbDeleteCategory(categoryId: string): Promise<void> {
  const db = await openDB();
  await deleteFromStore(db, 'categories', categoryId);
}

export async function dbSaveFocusSession(session: FocusSession): Promise<void> {
  const db = await openDB();
  await putToStore(db, 'focus_sessions', session);
}

export async function dbSaveActiveFocusState(state: ActiveFocusState | null): Promise<void> {
  const db = await openDB();
  if (state) {
    await putToStore(db, 'settings', { key: 'active_focus_session', value: state });
    try {
      localStorage.setItem('al_active_focus_backup', JSON.stringify(state));
    } catch {
      // LocalStorage fallback
    }
  } else {
    await deleteFromStore(db, 'settings', 'active_focus_session');
    try {
      localStorage.removeItem('al_active_focus_backup');
    } catch {
      // LocalStorage fallback
    }
  }
}

export async function dbGetActiveFocusState(): Promise<ActiveFocusState | null> {
  try {
    const db = await openDB();
    const res = await getFromStore<{ key: string; value: ActiveFocusState }>(db, 'settings', 'active_focus_session');
    if (res && res.value) {
      return res.value;
    }
    // Fallback to localStorage
    const local = localStorage.getItem('al_active_focus_backup');
    if (local) {
      return JSON.parse(local) as ActiveFocusState;
    }
    return null;
  } catch (err) {
    console.error('Erro ao recuperar sessão ativa:', err);
    try {
      const local = localStorage.getItem('al_active_focus_backup');
      if (local) return JSON.parse(local) as ActiveFocusState;
    } catch {
      // ignore
    }
    return null;
  }
}

export async function dbSaveEvent(event: PlanningEvent): Promise<void> {
  const db = await openDB();
  await putToStore(db, 'events', event);
}

export async function dbDeleteEvent(eventId: string): Promise<void> {
  const db = await openDB();
  await deleteFromStore(db, 'events', eventId);
}

export async function dbSaveSettings(settings: UserSettings): Promise<void> {
  const db = await openDB();
  await putToStore(db, 'settings', { key: 'user_config', value: settings });
}

// --- Backup & Restore ---

export interface BackupValidationResult {
  isValid: boolean;
  error?: string;
  summary?: {
    appName: string;
    version: number;
    exportDate?: string;
    userName?: string;
    tasksCount: number;
    sessionsCount: number;
    eventsCount: number;
    categoriesCount: number;
  };
  validatedPayload?: {
    tasks: Task[];
    categories: Category[];
    focus_sessions: FocusSession[];
    events: PlanningEvent[];
    settings: UserSettings;
  };
}

export async function exportAllData(): Promise<string> {
  const db = await openDB();
  const tasks = await getAllFromStore<Task>(db, 'tasks');
  const categories = await getAllFromStore<Category>(db, 'categories');
  const focus_sessions = await getAllFromStore<FocusSession>(db, 'focus_sessions');
  const events = await getAllFromStore<PlanningEvent>(db, 'events');
  const settingsObj = await getFromStore<{ key: string; value: UserSettings }>(db, 'settings', 'user_config');
  const settings = settingsObj ? settingsObj.value : DEFAULT_SETTINGS;

  const exportPayload = {
    appName: 'AL Studio Foco',
    version: 1,
    ecosystem: 'AL Studio Jovem',
    exportDate: new Date().toISOString(),
    summary: {
      tasksCount: tasks.length,
      sessionsCount: focus_sessions.length,
      eventsCount: events.length,
      categoriesCount: categories.length,
      userName: settings.userName,
    },
    data: {
      tasks,
      categories,
      focus_sessions,
      events,
      settings,
    },
  };

  return JSON.stringify(exportPayload, null, 2);
}

/**
 * Validates a backup JSON string without modifying any database content
 */
export function validateBackupData(jsonString: string): BackupValidationResult {
  try {
    if (!jsonString || typeof jsonString !== 'string') {
      return { isValid: false, error: 'O arquivo selecionado está vazio.' };
    }

    let parsed: any;
    try {
      parsed = JSON.parse(jsonString);
    } catch {
      return { isValid: false, error: 'O arquivo não é um JSON válido. Verifique se o arquivo não foi corrompido.' };
    }

    if (!parsed || typeof parsed !== 'object') {
      return { isValid: false, error: 'Estrutura do arquivo de backup não reconhecida.' };
    }

    // Support both direct data and wrapped data
    const data = parsed.data || parsed;

    if (!data || typeof data !== 'object') {
      return { isValid: false, error: 'Não foi possível encontrar os dados no arquivo de backup.' };
    }

    // Verify presence of at least some expected properties
    const hasTasks = Array.isArray(data.tasks);
    const hasCategories = Array.isArray(data.categories);
    const hasSessions = Array.isArray(data.focus_sessions || data.sessions);
    const hasEvents = Array.isArray(data.events);
    const hasSettings = Boolean(data.settings && typeof data.settings === 'object');

    if (!hasTasks && !hasCategories && !hasSessions && !hasEvents && !hasSettings) {
      return {
        isValid: false,
        error: 'O arquivo JSON não contém dados compatíveis com o AL Studio Foco (tarefas, sessões, categorias, eventos ou configurações).',
      };
    }

    const tasks: Task[] = Array.isArray(data.tasks) ? data.tasks : [];
    const categories: Category[] = Array.isArray(data.categories) ? data.categories : [];
    const focus_sessions: FocusSession[] = Array.isArray(data.focus_sessions)
      ? data.focus_sessions
      : Array.isArray(data.sessions)
      ? data.sessions
      : [];
    const events: PlanningEvent[] = Array.isArray(data.events) ? data.events : [];
    const settings: UserSettings = data.settings && typeof data.settings === 'object'
      ? { ...DEFAULT_SETTINGS, ...data.settings }
      : DEFAULT_SETTINGS;

    return {
      isValid: true,
      summary: {
        appName: parsed.appName || 'AL Studio Foco',
        version: parsed.version || 1,
        exportDate: parsed.exportDate || parsed.exportedAt || new Date().toISOString(),
        userName: settings.userName || 'Estudante',
        tasksCount: tasks.length,
        sessionsCount: focus_sessions.length,
        eventsCount: events.length,
        categoriesCount: categories.length,
      },
      validatedPayload: {
        tasks,
        categories,
        focus_sessions,
        events,
        settings,
      },
    };
  } catch (err) {
    return {
      isValid: false,
      error: `Erro ao analisar o arquivo: ${err instanceof Error ? err.message : 'Falha desconhecida'}`,
    };
  }
}

/**
 * Restores validated data into IndexedDB safely
 */
export async function restoreBackupData(
  payload: {
    tasks: Task[];
    categories: Category[];
    focus_sessions: FocusSession[];
    events: PlanningEvent[];
    settings: UserSettings;
  },
  wipeExisting: boolean = true
): Promise<boolean> {
  try {
    const db = await openDB();

    if (wipeExisting) {
      // Clear stores non-destructively
      await clearStore(db, 'categories');
      await clearStore(db, 'tasks');
      await clearStore(db, 'focus_sessions');
      await clearStore(db, 'events');
    }

    // Insert categories
    if (payload.categories && payload.categories.length > 0) {
      for (const cat of payload.categories) {
        if (cat && cat.id) {
          await putToStore(db, 'categories', cat);
        }
      }
    } else if (wipeExisting) {
      // Restore default categories if none in backup
      for (const cat of DEFAULT_CATEGORIES) {
        await putToStore(db, 'categories', cat);
      }
    }

    // Insert tasks
    if (payload.tasks && payload.tasks.length > 0) {
      for (const t of payload.tasks) {
        if (t && t.id) {
          await putToStore(db, 'tasks', t);
        }
      }
    }

    // Insert focus sessions
    if (payload.focus_sessions && payload.focus_sessions.length > 0) {
      for (const s of payload.focus_sessions) {
        if (s && s.id) {
          await putToStore(db, 'focus_sessions', s);
        }
      }
    }

    // Insert events
    if (payload.events && payload.events.length > 0) {
      for (const ev of payload.events) {
        if (ev && ev.id) {
          await putToStore(db, 'events', ev);
        }
      }
    }

    // Update settings
    if (payload.settings) {
      await putToStore(db, 'settings', { key: 'user_config', value: payload.settings });
    }

    return true;
  } catch (err) {
    console.error('Falha ao restaurar dados no IndexedDB:', err);
    return false;
  }
}

export async function importAllData(jsonString: string): Promise<boolean> {
  const validation = validateBackupData(jsonString);
  if (!validation.isValid || !validation.validatedPayload) {
    return false;
  }
  return restoreBackupData(validation.validatedPayload, true);
}
