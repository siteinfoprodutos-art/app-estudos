import React, { useState } from 'react';
import {
  Plus,
  CheckCircle2,
  Circle,
  Calendar,
  Trash2,
  Edit3,
  Search,
  Layers,
  X,
  AlertTriangle,
  Play,
  Clock,
  RotateCcw,
  Tag,
  AlertCircle
} from 'lucide-react';
import { Task, Category, PriorityType, TaskStatus, TaskFilterType, FocusSession } from '../types';
import { getTaskFocusStats } from '../utils/gamification';

interface TasksViewProps {
  tasks: Task[];
  categories: Category[];
  sessions?: FocusSession[];
  onSaveTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onToggleTask: (taskId: string) => void;
  onOpenCategoryManager: () => void;
  onStartFocusOnTask?: (task: Task) => void;
}

export const TasksView: React.FC<TasksViewProps> = ({
  tasks,
  categories,
  sessions = [],
  onSaveTask,
  onDeleteTask,
  onToggleTask,
  onOpenCategoryManager,
  onStartFocusOnTask,
}) => {
  const todayStr = new Date().toISOString().split('T')[0];

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<TaskFilterType>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal states
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Task details/action sheet modal
  const [activeDetailTask, setActiveDetailTask] = useState<Task | null>(null);

  // Delete confirmation modal
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);

  // Form inputs
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState('');
  const [formDate, setFormDate] = useState('');
  const [formPriority, setFormPriority] = useState<PriorityType>('media');
  const [formNotes, setFormNotes] = useState('');
  const [formError, setFormError] = useState('');

  const openCreateModal = () => {
    setEditingTask(null);
    setFormTitle('');
    setFormCategory(categories[0]?.id || 'cat-matematica');
    setFormDate(todayStr);
    setFormPriority('media');
    setFormNotes('');
    setFormError('');
    setIsFormModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setFormTitle(task.title);
    setFormCategory(task.categoryId);
    setFormDate(task.date);
    setFormPriority(task.priority);
    setFormNotes(task.notes || '');
    setFormError('');
    setIsFormModalOpen(true);
    setActiveDetailTask(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      setFormError('Por favor, informe o título da tarefa.');
      return;
    }

    const taskToSave: Task = {
      id: editingTask ? editingTask.id : `task-${Date.now()}`,
      title: formTitle.trim(),
      categoryId: formCategory,
      date: formDate || todayStr,
      priority: formPriority,
      status: editingTask ? editingTask.status : 'pendente',
      notes: formNotes.trim() ? formNotes.trim() : undefined,
      createdAt: editingTask ? editingTask.createdAt : new Date().toISOString(),
      completedAt: editingTask ? editingTask.completedAt : undefined,
    };

    onSaveTask(taskToSave);
    setIsFormModalOpen(false);
  };

  const confirmDelete = () => {
    if (taskToDelete) {
      onDeleteTask(taskToDelete.id);
      setTaskToDelete(null);
      setActiveDetailTask(null);
    }
  };

  const isTaskOverdue = (task: Task) => {
    return task.status !== 'concluida' && task.date < todayStr;
  };

  // Helper date formatter
  const formatTaskDateLabel = (dateStr: string) => {
    if (dateStr === todayStr) return 'Hoje';
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];
    if (dateStr === tomorrowStr) return 'Amanhã';

    const [y, m, d] = dateStr.split('-');
    return `${d}/${m}`;
  };

  // Filtering
  const filteredTasks = tasks.filter((task) => {
    const matchesCategory = selectedCategory === 'all' || task.categoryId === selectedCategory;

    let matchesFilter = true;
    if (statusFilter === 'pendente') {
      matchesFilter = task.status === 'pendente';
    } else if (statusFilter === 'concluida') {
      matchesFilter = task.status === 'concluida';
    } else if (statusFilter === 'hoje') {
      matchesFilter = task.date === todayStr;
    } else if (statusFilter === 'atrasadas') {
      matchesFilter = isTaskOverdue(task);
    }

    const matchesSearch =
      task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (task.notes && task.notes.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesCategory && matchesFilter && matchesSearch;
  });

  // Sorting: Pending first (with overdue on top), then priority (alta > media > baixa), then date
  const priorityWeight: Record<PriorityType, number> = {
    urgente: 4,
    alta: 3,
    media: 2,
    baixa: 1,
  };

  const sortedTasks = [...filteredTasks].sort((a, b) => {
    if (a.status !== b.status) {
      return a.status === 'pendente' ? -1 : 1;
    }
    const aOverdue = isTaskOverdue(a);
    const bOverdue = isTaskOverdue(b);
    if (aOverdue !== bOverdue) {
      return aOverdue ? -1 : 1;
    }
    const pA = priorityWeight[a.priority] || 0;
    const pB = priorityWeight[b.priority] || 0;
    if (pA !== pB) {
      return pB - pA;
    }
    return a.date.localeCompare(b.date);
  });

  const getCategory = (catId: string) => categories.find((c) => c.id === catId);

  const getPriorityBadge = (priority: PriorityType) => {
    switch (priority) {
      case 'urgente':
      case 'alta':
        return (
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
            🔴 Alta
          </span>
        );
      case 'media':
        return (
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
            🟡 Média
          </span>
        );
      case 'baixa':
        return (
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            🟢 Baixa
          </span>
        );
    }
  };

  const pendingCount = tasks.filter((t) => t.status === 'pendente').length;
  const completedCount = tasks.filter((t) => t.status === 'concluida').length;
  const overdueCount = tasks.filter((t) => isTaskOverdue(t)).length;
  const todayCount = tasks.filter((t) => t.date === todayStr).length;

  return (
    <div className="space-y-4 pb-24 max-w-2xl mx-auto">
      {/* 1. Header & Primary "+ Nova tarefa" Button */}
      <div className="flex items-center justify-between pt-1">
        <div>
          <h2 className="text-2xl font-extrabold text-white font-heading tracking-tight">
            Tarefas
          </h2>
          <p className="text-xs text-slate-400 font-medium">
            {pendingCount} {pendingCount === 1 ? 'pendente' : 'pendentes'} • {completedCount} {completedCount === 1 ? 'concluída' : 'concluídas'}
          </p>
        </div>
        <button
          id="btn-nova-tarefa"
          onClick={openCreateModal}
          className="flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white text-xs font-bold font-heading shadow-md shadow-indigo-600/30 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>+ Nova tarefa</span>
        </button>
      </div>

      {/* 2. Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar tarefas escolares..."
          className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9.5 pr-8 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* 3. Filters: Todas, Pendentes, Concluídas, Hoje, Atrasadas */}
      <div className="space-y-2">
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-xl font-semibold shrink-0 transition-all ${
              statusFilter === 'all'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            Todas ({tasks.length})
          </button>

          <button
            onClick={() => setStatusFilter('pendente')}
            className={`px-3 py-1.5 rounded-xl font-semibold shrink-0 transition-all ${
              statusFilter === 'pendente'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            Pendentes ({pendingCount})
          </button>

          <button
            onClick={() => setStatusFilter('hoje')}
            className={`px-3 py-1.5 rounded-xl font-semibold shrink-0 transition-all ${
              statusFilter === 'hoje'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            Hoje ({todayCount})
          </button>

          <button
            onClick={() => setStatusFilter('atrasadas')}
            className={`px-3 py-1.5 rounded-xl font-semibold shrink-0 transition-all flex items-center space-x-1 ${
              statusFilter === 'atrasadas'
                ? 'bg-rose-600 text-white shadow-sm'
                : overdueCount > 0
                ? 'bg-rose-500/10 border border-rose-500/30 text-rose-300'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            {overdueCount > 0 && <AlertTriangle className="w-3 h-3 text-rose-400" />}
            <span>Atrasadas ({overdueCount})</span>
          </button>

          <button
            onClick={() => setStatusFilter('concluida')}
            className={`px-3 py-1.5 rounded-xl font-semibold shrink-0 transition-all ${
              statusFilter === 'concluida'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            Concluídas ({completedCount})
          </button>
        </div>

        {/* Categories Filter Pills + Manage Button */}
        <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1 no-scrollbar text-xs">
          <div className="flex items-center space-x-1.5 shrink-0">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                selectedCategory === 'all'
                  ? 'bg-slate-200 text-slate-950 font-bold'
                  : 'bg-slate-900/80 border border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              Todas Matérias
            </button>
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-2.5 py-1 rounded-lg font-medium shrink-0 flex items-center space-x-1 transition-all border ${
                    isSelected
                      ? 'border-transparent text-white font-bold'
                      : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                  style={
                    isSelected
                      ? { backgroundColor: cat.color }
                      : { borderColor: `${cat.color}30` }
                  }
                >
                  <span>{cat.icon || '📌'}</span>
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>

          <button
            onClick={onOpenCategoryManager}
            className="flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-indigo-300 hover:border-slate-700 font-medium shrink-0 transition-colors"
            title="Gerenciar matérias"
          >
            <Layers className="w-3.5 h-3.5 text-indigo-400" />
            <span>Matérias</span>
          </button>
        </div>
      </div>

      {/* 4. Task Cards List */}
      <div className="space-y-3 pt-1">
        {sortedTasks.length === 0 ? (
          <div className="p-8 text-center bg-slate-900/50 rounded-3xl border border-slate-800/80 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mx-auto text-2xl">
              📝
            </div>
            <div>
              <p className="text-sm font-bold text-white">Nenhuma tarefa encontrada</p>
              <p className="text-xs text-slate-400 mt-0.5 max-w-xs mx-auto">
                {statusFilter === 'atrasadas'
                  ? 'Nenhuma tarefa atrasada. Parabéns pelo foco!'
                  : statusFilter === 'hoje'
                  ? 'Nenhuma tarefa com entrega agendada para hoje.'
                  : searchQuery
                  ? 'Nenhuma tarefa corresponde à sua busca.'
                  : 'Comece adicionando sua primeira atividade ou lista de exercícios.'}
              </p>
            </div>
            <button
              onClick={openCreateModal}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all inline-flex items-center space-x-1.5 shadow-md shadow-indigo-600/30"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Nova tarefa</span>
            </button>
          </div>
        ) : (
          sortedTasks.map((task) => {
            const category = getCategory(task.categoryId);
            const isCompleted = task.status === 'concluida';
            const isOverdue = isTaskOverdue(task);

            return (
              <div
                key={task.id}
                className={`p-4 rounded-2xl border transition-all relative ${
                  isCompleted
                    ? 'bg-slate-950/40 border-slate-800/50 opacity-75'
                    : isOverdue
                    ? 'bg-slate-900/90 border-rose-500/30 shadow-sm shadow-rose-950/20'
                    : 'bg-slate-900/90 border-slate-800 hover:border-slate-700 shadow-sm'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  {/* Status Checkbox & Content */}
                  <div className="flex items-start space-x-3 flex-1 min-w-0">
                    <button
                      id={`task-toggle-${task.id}`}
                      onClick={() => onToggleTask(task.id)}
                      className="mt-0.5 text-slate-400 hover:text-emerald-400 transition-colors shrink-0 cursor-pointer p-0.5"
                      title={isCompleted ? 'Reabrir tarefa' : 'Marcar como concluída'}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 fill-emerald-400/20" />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-500 hover:text-slate-300" />
                      )}
                    </button>

                    <div className="space-y-1.5 flex-1 min-w-0">
                      {/* Top row: Subject/Category label */}
                      <div className="flex items-center space-x-2 flex-wrap">
                        {category && (
                          <span
                            className="text-[11px] font-bold px-2 py-0.5 rounded-md flex items-center space-x-1"
                            style={{
                              backgroundColor: `${category.color}18`,
                              color: category.color,
                            }}
                          >
                            <span>{category.icon || '📌'}</span>
                            <span>{category.name}</span>
                          </span>
                        )}

                        {/* Completed / Overdue Status badges */}
                        {isCompleted ? (
                          <span className="text-[10px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full flex items-center space-x-1">
                            <span>✓ Concluída</span>
                          </span>
                        ) : isOverdue ? (
                          <span className="text-[10px] font-bold text-rose-300 bg-rose-500/15 border border-rose-500/30 px-2 py-0.5 rounded-full flex items-center space-x-1 animate-pulse">
                            <span>⚠️ Atrasada</span>
                          </span>
                        ) : null}
                      </div>

                      {/* Task Title */}
                      <h3
                        onClick={() => setActiveDetailTask(task)}
                        className={`text-sm font-bold leading-snug cursor-pointer hover:text-indigo-300 transition-colors ${
                          isCompleted ? 'line-through text-slate-500' : 'text-slate-100'
                        }`}
                      >
                        {task.title}
                      </h3>

                      {/* Notes Preview if available */}
                      {task.notes && (
                        <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                          {task.notes}
                        </p>
                      )}

                      {/* Card Footer: Date & Priority */}
                      <div className="flex items-center space-x-2.5 flex-wrap pt-1 text-xs">
                        <span
                          className={`flex items-center space-x-1 text-[11px] font-medium ${
                            isOverdue
                              ? 'text-rose-400 font-semibold'
                              : task.date === todayStr
                              ? 'text-cyan-300 font-semibold'
                              : 'text-slate-400'
                          }`}
                        >
                          <Calendar className="w-3.5 h-3.5 shrink-0" />
                          <span>📅 {formatTaskDateLabel(task.date)}</span>
                        </span>

                        {getPriorityBadge(task.priority)}

                        {/* Focus time stats badge if any */}
                        {(() => {
                          const stats = getTaskFocusStats(task.id, sessions);
                          if (stats.sessionCount > 0) {
                            return (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/25 flex items-center space-x-1">
                                <span>⏱️</span>
                                <span>{stats.sessionCount} {stats.sessionCount === 1 ? 'sessão' : 'sessões'}</span>
                                <span>•</span>
                                <span>{stats.formatted}</span>
                              </span>
                            );
                          }
                          return null;
                        })()}

                        {/* Quick Start Focus button on card */}
                        {!isCompleted && onStartFocusOnTask && (
                          <button
                            onClick={() => onStartFocusOnTask(task)}
                            className="ml-auto inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 text-[11px] font-bold transition-all cursor-pointer"
                            title="Iniciar sessão de foco para esta tarefa"
                          >
                            <Play className="w-3 h-3 fill-indigo-300" />
                            <span>Focar</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions (Edit / Delete) */}
                  <div className="flex items-center space-x-1 shrink-0">
                    <button
                      onClick={() => openEditModal(task)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
                      title="Editar tarefa"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setTaskToDelete(task)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                      title="Excluir tarefa"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 5. Create / Edit Task Modal */}
      {isFormModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white font-heading">
                {editingTask ? 'Editar Tarefa' : 'Nova Tarefa'}
              </h3>
              <button
                onClick={() => setIsFormModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5">
              {formError && (
                <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Title */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">
                  Título da tarefa *
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Ex: Lista de exercícios de Matemática pág. 42"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  autoFocus
                />
              </div>

              {/* Category / Subject */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">
                  Matéria / Categoria
                </label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.icon || '📌'} {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Delivery Date & Priority */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">
                    Data de entrega
                  </label>
                  <input
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">
                    Prioridade
                  </label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as PriorityType)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="alta">🔴 Alta</option>
                    <option value="media">🟡 Média</option>
                    <option value="baixa">🟢 Baixa</option>
                  </select>
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">
                  Observação (opcional)
                </label>
                <textarea
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Ex: Entregar pelo portal ou trazer impresso para a aula"
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 resize-none"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsFormModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold font-heading shadow-md shadow-indigo-600/30 transition-all cursor-pointer"
                >
                  {editingTask ? 'Salvar Alterações' : 'Criar Tarefa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Task Details & Options Modal */}
      {activeDetailTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-2xl space-y-4">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div className="space-y-1">
                <span className="text-[11px] font-bold text-indigo-400 uppercase tracking-wider">
                  Detalhes da Tarefa
                </span>
                <h3 className="text-base font-bold text-white font-heading">
                  {activeDetailTask.title}
                </h3>
              </div>
              <button
                onClick={() => setActiveDetailTask(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs text-slate-300">
              <div className="flex items-center justify-between p-2 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-slate-400">Matéria:</span>
                <span className="font-semibold text-white">
                  {getCategory(activeDetailTask.categoryId)?.name || 'Geral'}
                </span>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-slate-400">Data de Entrega:</span>
                <span className="font-semibold text-white">
                  {formatTaskDateLabel(activeDetailTask.date)} ({activeDetailTask.date.split('-').reverse().join('/')})
                </span>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-slate-400">Prioridade:</span>
                <div>{getPriorityBadge(activeDetailTask.priority)}</div>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-slate-400">Status:</span>
                <span
                  className={`font-bold ${
                    activeDetailTask.status === 'concluida' ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {activeDetailTask.status === 'concluida' ? '✓ Concluída' : 'Pendente'}
                </span>
              </div>

              {/* Tempo dedicado ao foco nesta tarefa */}
              {(() => {
                const stats = getTaskFocusStats(activeDetailTask.id, sessions);
                return (
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs">
                    <span className="text-indigo-300 font-semibold flex items-center gap-1.5">
                      <span>⏱️</span>
                      <span>Tempo de Foco:</span>
                    </span>
                    <span className="font-bold text-white">
                      {stats.sessionCount > 0
                        ? `${stats.sessionCount} ${stats.sessionCount === 1 ? 'sessão' : 'sessões'} • Total: ${stats.formatted}`
                        : 'Nenhuma sessão realizada'}
                    </span>
                  </div>
                );
              })()}

              {activeDetailTask.notes && (
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
                  <span className="text-slate-400 font-semibold block">Observações:</span>
                  <p className="text-slate-200 leading-relaxed">{activeDetailTask.notes}</p>
                </div>
              )}
            </div>

            {/* Quick Actions inside modal */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              {activeDetailTask.status !== 'concluida' && onStartFocusOnTask && (
                <button
                  onClick={() => {
                    const t = activeDetailTask;
                    setActiveDetailTask(null);
                    onStartFocusOnTask(t);
                  }}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:brightness-110 text-white font-heading font-bold text-xs shadow-md flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>🎯 Começar foco nesta tarefa</span>
                </button>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    onToggleTask(activeDetailTask.id);
                    setActiveDetailTask(null);
                  }}
                  className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors"
                >
                  {activeDetailTask.status === 'concluida' ? (
                    <>
                      <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                      <span>Reabrir tarefa</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Concluir tarefa</span>
                    </>
                  )}
                </button>

                <button
                  onClick={() => openEditModal(activeDetailTask)}
                  className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Editar</span>
                </button>
              </div>

              <button
                onClick={() => {
                  setTaskToDelete(activeDetailTask);
                }}
                className="w-full py-2 rounded-xl text-rose-400 hover:bg-rose-500/10 text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Excluir tarefa</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. Delete Confirmation Modal */}
      {taskToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-white font-heading">
                Excluir esta tarefa?
              </h3>
              <p className="text-xs text-slate-400">
                "{taskToDelete.title}" será removida do seu histórico de estudos.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTaskToDelete(null)}
                className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold font-heading shadow-md shadow-rose-600/30 transition-all cursor-pointer"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
