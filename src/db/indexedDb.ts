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
  notificationsEnabled: false,
  onboardingCompleted: true,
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

export async function exportAllData(): Promise<string> {
  const db = await openDB();
  const tasks = await getAllFromStore<Task>(db, 'tasks');
  const categories = await getAllFromStore<Category>(db, 'categories');
  const focus_sessions = await getAllFromStore<FocusSession>(db, 'focus_sessions');
  const events = await getAllFromStore<PlanningEvent>(db, 'events');
  const settingsObj = await getFromStore<{ key: string; value: UserSettings }>(db, 'settings', 'user_config');

  const exportPayload = {
    version: 1,
    appName: 'AL Studio Foco',
    category: 'AL Studio Jovem',
    exportDate: new Date().toISOString(),
    data: {
      tasks,
      categories,
      focus_sessions,
      events,
      settings: settingsObj ? settingsObj.value : DEFAULT_SETTINGS,
    },
  };

  return JSON.stringify(exportPayload, null, 2);
}

export async function importAllData(jsonString: string): Promise<boolean> {
  try {
    const parsed = JSON.parse(jsonString);
    if (!parsed.data) {
      throw new Error('Arquivo de backup inválido.');
    }

    const db = await openDB();
    const { tasks, categories, focus_sessions, events, settings } = parsed.data;

    if (Array.isArray(categories)) {
      for (const cat of categories) {
        await putToStore(db, 'categories', cat);
      }
    }

    if (Array.isArray(tasks)) {
      for (const t of tasks) {
        await putToStore(db, 'tasks', t);
      }
    }

    if (Array.isArray(focus_sessions)) {
      for (const s of focus_sessions) {
        await putToStore(db, 'focus_sessions', s);
      }
    }

    if (Array.isArray(events)) {
      for (const ev of events) {
        await putToStore(db, 'events', ev);
      }
    }

    if (settings) {
      await putToStore(db, 'settings', { key: 'user_config', value: settings });
    }

    return true;
  } catch (err) {
    console.error('Falha ao restaurar backup:', err);
    return false;
  }
}
