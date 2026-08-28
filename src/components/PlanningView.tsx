import React, { useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  CheckCircle2,
  Clock,
  BookOpen,
  AlertCircle,
  X,
  Layers,
  Sparkles,
  Timer,
  FileText,
  Presentation,
  PackageCheck,
  Circle,
  Tag
} from 'lucide-react';
import { PlanningEvent, EventType, Category, Task, FocusSession, PlanningViewMode } from '../types';

interface PlanningViewProps {
  events: PlanningEvent[];
  tasks: Task[];
  sessions: FocusSession[];
  categories: Category[];
  onSaveEvent: (event: PlanningEvent) => void;
  onDeleteEvent: (eventId: string) => void;
  onToggleTask?: (taskId: string) => void;
}

export const PlanningView: React.FC<PlanningViewProps> = ({
  events,
  tasks,
  sessions,
  categories,
  onSaveEvent,
  onDeleteEvent,
  onToggleTask,
}) => {
  const todayStr = new Date().toISOString().split('T')[0];

  const [viewMode, setViewMode] = useState<PlanningViewMode>('mes');
  const [currentMonthDate, setCurrentMonthDate] = useState<Date>(new Date());
  const [selectedDateStr, setSelectedDateStr] = useState<string>(todayStr);
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<'all' | EventType>('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [eventToDelete, setEventToDelete] = useState<PlanningEvent | null>(null);

  // Form states
  const [formTitle, setFormTitle] = useState('');
  const [formDate, setFormDate] = useState(selectedDateStr);
  const [formTime, setFormTime] = useState('');
  const [formType, setFormType] = useState<EventType>('prova');
  const [formCategory, setFormCategory] = useState(categories[0]?.id || '');
  const [formNotes, setFormNotes] = useState('');
  const [formError, setFormError] = useState('');

  // Quick suggestions for students
  const quickPresets = [
    { title: 'Prova Bimestral', type: 'prova' as EventType },
    { title: 'Trabalho em Grupo', type: 'trabalho' as EventType },
    { title: 'Apresentação de Seminário', type: 'apresentacao' as EventType },
    { title: 'Entrega de Relatório', type: 'entrega' as EventType },
  ];

  const nextMonth = () => {
    setCurrentMonthDate(new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth() + 1, 1));
  };

  const prevMonth = () => {
    setCurrentMonthDate(new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth() - 1, 1));
  };

  const openNewEventModal = (dateStr?: string) => {
    setFormTitle('');
    setFormDate(dateStr || selectedDateStr || todayStr);
    setFormTime('08:00');
    setFormType('prova');
    setFormCategory(categories[0]?.id || '');
    setFormNotes('');
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      setFormError('Por favor, informe o título do evento.');
      return;
    }

    const newEv: PlanningEvent = {
      id: `event-${Date.now()}`,
      title: formTitle.trim(),
      date: formDate,
      time: formTime || undefined,
      type: formType,
      categoryId: formCategory || undefined,
      notes: formNotes.trim() ? formNotes.trim() : undefined,
      createdAt: new Date().toISOString(),
    };

    onSaveEvent(newEv);
    setIsModalOpen(false);
  };

  const confirmDeleteEvent = () => {
    if (eventToDelete) {
      onDeleteEvent(eventToDelete.id);
      setEventToDelete(null);
    }
  };

  // Month calculation
  const year = currentMonthDate.getFullYear();
  const month = currentMonthDate.getMonth();
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];
  const dayNamesShort = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  const calendarCells = [];
  for (let i = 0; i < firstDayOfMonth; i++) {
    calendarCells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const formattedD = String(d).padStart(2, '0');
    const formattedM = String(month + 1).padStart(2, '0');
    const dateKey = `${year}-${formattedM}-${formattedD}`;
    calendarCells.push({ dayNumber: d, dateStr: dateKey });
  }

  // Week View calculation (7 days around current selected or today)
  const getWeekDates = () => {
    const baseDate = new Date(selectedDateStr + 'T12:00:00');
    const dayOfWeek = baseDate.getDay();
    const startOfWeek = new Date(baseDate);
    startOfWeek.setDate(baseDate.getDate() - dayOfWeek);

    const weekDays = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      const dateStr = d.toISOString().split('T')[0];
      weekDays.push({
        dateStr,
        dayNumber: d.getDate(),
        dayName: dayNamesShort[d.getDay()],
        isToday: dateStr === todayStr,
      });
    }
    return weekDays;
  };

  const weekDates = getWeekDates();

  const getCategory = (catId?: string) => categories.find((c) => c.id === catId);

  // Data for active selected day
  const dayEvents = events.filter((e) => {
    const matchesDate = e.date === selectedDateStr;
    const matchesType = selectedTypeFilter === 'all' || e.type === selectedTypeFilter;
    return matchesDate && matchesType;
  });

  const dayTasks = tasks.filter((t) => t.date === selectedDateStr);
  const daySessions = sessions.filter((s) => s.date === selectedDateStr);

  // Group events by category/type for day
  const provas = dayEvents.filter((e) => e.type === 'prova');
  const trabalhos = dayEvents.filter((e) => e.type === 'trabalho' || e.type === 'entrega');
  const apresentacoes = dayEvents.filter((e) => e.type === 'apresentacao');
  const outrosEventos = dayEvents.filter((e) => e.type === 'outro' || e.type === 'evento');

  const getTypeBadge = (type: EventType) => {
    switch (type) {
      case 'prova':
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
            📝 Prova
          </span>
        );
      case 'trabalho':
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
            📚 Trabalho
          </span>
        );
      case 'apresentacao':
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
            🎤 Apresentação
          </span>
        );
      case 'entrega':
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
            📦 Entrega
          </span>
        );
      default:
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-700/50 text-slate-300 border border-slate-600/40">
            📌 Outro
          </span>
        );
    }
  };

  // Format selected date header string
  const selectedDateObj = new Date(selectedDateStr + 'T12:00:00');
  const weekdayName = new Intl.DateTimeFormat('pt-BR', { weekday: 'long' }).format(selectedDateObj).toUpperCase();
  const dayMonthFormatted = selectedDateObj.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });

  return (
    <div className="space-y-4 pb-24 max-w-2xl mx-auto">
      {/* 1. Header & Add Event */}
      <div className="flex items-center justify-between pt-1">
        <div>
          <h2 className="text-2xl font-extrabold text-white font-heading tracking-tight">
            Planejamento
          </h2>
          <p className="text-xs text-slate-400 font-medium">
            Provas, trabalhos escolares, entregas e cronograma
          </p>
        </div>
        <button
          id="btn-novo-evento"
          onClick={() => openNewEventModal(selectedDateStr)}
          className="flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white text-xs font-bold font-heading shadow-md shadow-indigo-600/30 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>+ Novo evento</span>
        </button>
      </div>

      {/* 2. View Mode Tabs: Hoje, Semana, Mês */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center space-x-1 bg-slate-900/90 p-1 rounded-2xl border border-slate-800">
          <button
            onClick={() => {
              setViewMode('hoje');
              setSelectedDateStr(todayStr);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              viewMode === 'hoje'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Hoje
          </button>
          <button
            onClick={() => setViewMode('semana')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              viewMode === 'semana'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Semana
          </button>
          <button
            onClick={() => setViewMode('mes')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              viewMode === 'mes'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Mês
          </button>
        </div>

        {viewMode === 'mes' && (
          <div className="flex items-center space-x-1">
            <button
              onClick={prevMonth}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              title="Mês anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold text-slate-200 px-1 capitalize">
              {monthNames[month].slice(0, 3)} {year}
            </span>
            <button
              onClick={nextMonth}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              title="Próximo mês"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* 3. Render Calendar Modes */}
      {viewMode === 'mes' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 shadow-xl space-y-3">
          {/* Days of week header */}
          <div className="grid grid-cols-7 text-center text-[11px] font-bold text-slate-400">
            {dayNamesShort.map((day) => (
              <div key={day} className="py-1">
                {day}
              </div>
            ))}
          </div>

          {/* Days grid */}
          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="h-11 rounded-xl" />;
              }

              const isSelected = cell.dateStr === selectedDateStr;
              const isToday = cell.dateStr === todayStr;

              const cellEvents = events.filter((e) => e.date === cell.dateStr);
              const cellTasks = tasks.filter((t) => t.date === cell.dateStr);
              const cellSessions = sessions.filter((s) => s.date === cell.dateStr);

              const hasProvas = cellEvents.some((e) => e.type === 'prova');
              const hasTrabalhos = cellEvents.some((e) => e.type === 'trabalho' || e.type === 'entrega' || e.type === 'apresentacao');
              const hasFocus = cellSessions.length > 0;

              return (
                <button
                  key={cell.dateStr}
                  onClick={() => setSelectedDateStr(cell.dateStr)}
                  className={`h-11 rounded-xl flex flex-col items-center justify-between p-1 transition-all relative ${
                    isSelected
                      ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30 ring-2 ring-indigo-400/50'
                      : isToday
                      ? 'bg-slate-800 text-cyan-300 font-bold border border-cyan-500/40'
                      : 'text-slate-300 hover:bg-slate-800/70'
                  }`}
                >
                  <span className="text-xs leading-none mt-0.5">{cell.dayNumber}</span>

                  {/* Dots indicator */}
                  <div className="flex items-center space-x-0.5 mb-0.5">
                    {hasProvas && (
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shadow-sm" />
                    )}
                    {hasTrabalhos && (
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-sm" />
                    )}
                    {cellTasks.length > 0 && !hasProvas && !hasTrabalhos && (
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                    )}
                    {hasFocus && (
                      <span className="w-1 h-1 rounded-full bg-emerald-400" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {viewMode === 'semana' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 shadow-xl space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold">Semana selecionada</span>
            <button
              onClick={() => setSelectedDateStr(todayStr)}
              className="text-indigo-400 hover:underline font-semibold"
            >
              Ir para hoje
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {weekDates.map((item) => {
              const isSelected = item.dateStr === selectedDateStr;
              const dayEvs = events.filter((e) => e.date === item.dateStr);
              const dayTsks = tasks.filter((t) => t.date === item.dateStr);

              return (
                <button
                  key={item.dateStr}
                  onClick={() => setSelectedDateStr(item.dateStr)}
                  className={`p-2 rounded-2xl flex flex-col items-center justify-between text-center transition-all ${
                    isSelected
                      ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30'
                      : item.isToday
                      ? 'bg-slate-800 border border-cyan-500/40 text-cyan-300'
                      : 'bg-slate-950/60 border border-slate-800/80 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <span className="text-[10px] font-semibold uppercase">{item.dayName}</span>
                  <span className="text-base font-extrabold my-1">{item.dayNumber}</span>
                  <div className="flex items-center space-x-0.5">
                    {dayEvs.length > 0 && <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />}
                    {dayTsks.length > 0 && <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Filter buttons by event category */}
      <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
        <button
          onClick={() => setSelectedTypeFilter('all')}
          className={`px-3 py-1 rounded-full font-semibold transition-all ${
            selectedTypeFilter === 'all'
              ? 'bg-slate-100 text-slate-900 font-bold'
              : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
        >
          Todos ({dayEvents.length})
        </button>
        <button
          onClick={() => setSelectedTypeFilter('prova')}
          className={`px-3 py-1 rounded-full font-semibold transition-all ${
            selectedTypeFilter === 'prova'
              ? 'bg-rose-500 text-white font-bold'
              : 'bg-slate-900 border border-slate-800 text-slate-400'
          }`}
        >
          📝 Provas
        </button>
        <button
          onClick={() => setSelectedTypeFilter('trabalho')}
          className={`px-3 py-1 rounded-full font-semibold transition-all ${
            selectedTypeFilter === 'trabalho'
              ? 'bg-amber-500 text-slate-950 font-bold'
              : 'bg-slate-900 border border-slate-800 text-slate-400'
          }`}
        >
          📚 Trabalhos
        </button>
        <button
          onClick={() => setSelectedTypeFilter('apresentacao')}
          className={`px-3 py-1 rounded-full font-semibold transition-all ${
            selectedTypeFilter === 'apresentacao'
              ? 'bg-purple-500 text-white font-bold'
              : 'bg-slate-900 border border-slate-800 text-slate-400'
          }`}
        >
          🎤 Apresentações
        </button>
        <button
          onClick={() => setSelectedTypeFilter('entrega')}
          className={`px-3 py-1 rounded-full font-semibold transition-all ${
            selectedTypeFilter === 'entrega'
              ? 'bg-cyan-500 text-slate-950 font-bold'
              : 'bg-slate-900 border border-slate-800 text-slate-400'
          }`}
        >
          📦 Entregas
        </button>
      </div>

      {/* 5. VISUALIZAÇÃO DO DIA: Detailed Timeline & Section Breakdown */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
        {/* Day Title */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <span className="text-[11px] font-bold text-indigo-400 tracking-wider">
              {weekdayName}, {selectedDateStr.split('-')[2]}
            </span>
            <h3 className="text-base font-bold text-white font-heading mt-0.5">
              Agenda de {dayMonthFormatted}
            </h3>
          </div>

          <button
            onClick={() => openNewEventModal(selectedDateStr)}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-indigo-300 text-xs font-semibold flex items-center space-x-1 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Adicionar</span>
          </button>
        </div>

        {/* Empty State */}
        {dayEvents.length === 0 && dayTasks.length === 0 && daySessions.length === 0 ? (
          <div className="py-8 text-center text-slate-400 space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mx-auto text-xl">
              📅
            </div>
            <p className="text-xs font-medium text-slate-300">
              Nenhuma atividade, prova ou tarefa registrada para este dia.
            </p>
            <button
              onClick={() => openNewEventModal(selectedDateStr)}
              className="text-xs font-bold text-indigo-400 hover:text-indigo-300 underline"
            >
              + Adicionar prova, trabalho ou evento
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* 1. Provas */}
            {provas.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center space-x-1.5">
                  <span>📝 Provas ({provas.length})</span>
                </span>
                <div className="space-y-2">
                  {provas.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-3 rounded-2xl bg-rose-950/20 border border-rose-500/30 flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start space-x-2.5">
                        <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-300 flex items-center justify-center font-bold text-sm shrink-0 mt-0.5">
                          📝
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex items-center space-x-2">
                            <h4 className="text-sm font-bold text-white leading-tight">
                              {ev.title}
                            </h4>
                            {ev.time && (
                              <span className="text-xs text-rose-300 font-semibold flex items-center space-x-1">
                                <Clock className="w-3 h-3" />
                                <span>{ev.time}</span>
                              </span>
                            )}
                          </div>
                          {ev.notes && (
                            <p className="text-xs text-slate-400 leading-relaxed">
                              {ev.notes}
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        onClick={() => setEventToDelete(ev)}
                        className="p-1 text-slate-500 hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors"
                        title="Excluir prova"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 2. Trabalhos / Apresentações / Entregas */}
            {(trabalhos.length > 0 || apresentacoes.length > 0 || outrosEventos.length > 0) && (
              <div className="space-y-2">
                <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center space-x-1.5">
                  <span>📌 Trabalhos e Atividades</span>
                </span>
                <div className="space-y-2">
                  {[...trabalhos, ...apresentacoes, ...outrosEventos].map((ev) => (
                    <div
                      key={ev.id}
                      className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start space-x-2.5">
                        <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-300 flex items-center justify-center font-bold text-sm shrink-0 mt-0.5">
                          {ev.type === 'apresentacao' ? '🎤' : ev.type === 'entrega' ? '📦' : '📚'}
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex items-center space-x-2 flex-wrap">
                            <h4 className="text-sm font-bold text-white leading-tight">
                              {ev.title}
                            </h4>
                            {getTypeBadge(ev.type)}
                            {ev.time && (
                              <span className="text-xs text-slate-400 flex items-center space-x-1">
                                <Clock className="w-3 h-3 text-slate-500" />
                                <span>{ev.time}</span>
                              </span>
                            )}
                          </div>
                          {ev.notes && (
                            <p className="text-xs text-slate-400 leading-relaxed">
                              {ev.notes}
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        onClick={() => setEventToDelete(ev)}
                        className="p-1 text-slate-500 hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors"
                        title="Excluir evento"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 3. Tarefas do Dia */}
            {dayTasks.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider flex items-center space-x-1.5">
                  <span>📚 Tarefas ({dayTasks.length})</span>
                </span>
                <div className="space-y-1.5">
                  {dayTasks.map((t) => {
                    const isDone = t.status === 'concluida';
                    const category = getCategory(t.categoryId);

                    return (
                      <div
                        key={t.id}
                        className={`flex items-center justify-between p-2.5 rounded-xl border transition-all ${
                          isDone
                            ? 'bg-slate-950/30 border-slate-800/40 opacity-60'
                            : 'bg-slate-950/70 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center space-x-2.5 overflow-hidden">
                          {onToggleTask && (
                            <button
                              onClick={() => onToggleTask(t.id)}
                              className="text-slate-400 hover:text-emerald-400 transition-colors shrink-0"
                            >
                              {isDone ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-400 fill-emerald-400/20" />
                              ) : (
                                <Circle className="w-4 h-4 text-slate-500" />
                              )}
                            </button>
                          )}
                          <div className="truncate">
                            <span className={`text-xs font-semibold ${isDone ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                              {t.title}
                            </span>
                            {category && (
                              <span className="text-[10px] text-slate-400 block">
                                {category.name}
                              </span>
                            )}
                          </div>
                        </div>

                        <span className="text-[10px] font-bold text-slate-400">
                          {isDone ? '✓ Feita' : 'Pendente'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 4. Sessões de Foco Realizadas */}
            {daySessions.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center space-x-1.5">
                  <span>⏱️ Sessões de Foco ({daySessions.length})</span>
                </span>
                <div className="space-y-1.5">
                  {daySessions.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-950/15 border border-emerald-500/20 text-xs"
                    >
                      <div className="flex items-center space-x-2">
                        <Timer className="w-4 h-4 text-emerald-400" />
                        <span className="font-semibold text-emerald-200">
                          Sessão de foco — {s.durationMinutes} min
                        </span>
                        {s.taskTitle && (
                          <span className="text-[11px] text-slate-400 truncate max-w-[140px]">
                            ({s.taskTitle})
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {s.startTime}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* New Event Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white font-heading">
                Novo Evento / Prova
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Suggestions */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-400">
                Sugestões rápidas:
              </label>
              <div className="flex flex-wrap gap-1.5">
                {quickPresets.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setFormTitle(p.title);
                      setFormType(p.type);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
                  >
                    + {p.title}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSaveEvent} className="space-y-3.5">
              {formError && (
                <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Title */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">
                  Título *
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Ex: Prova de Matemática Bimestral"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  autoFocus
                />
              </div>

              {/* Event Types: Prova, Trabalho, Apresentação, Entrega, Outro */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">
                  Tipo de evento
                </label>
                <div className="grid grid-cols-5 gap-1">
                  {[
                    { type: 'prova' as EventType, label: '📝 Prova' },
                    { type: 'trabalho' as EventType, label: '📚 Trab.' },
                    { type: 'apresentacao' as EventType, label: '🎤 Apres.' },
                    { type: 'entrega' as EventType, label: '📦 Entr.' },
                    { type: 'outro' as EventType, label: '📌 Outro' },
                  ].map((t) => (
                    <button
                      key={t.type}
                      type="button"
                      onClick={() => setFormType(t.type)}
                      className={`py-2 px-1 rounded-xl text-[11px] font-bold transition-all text-center ${
                        formType === t.type
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Date & Time Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">
                    Data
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
                    Horário (opcional)
                  </label>
                  <input
                    type="time"
                    value={formTime}
                    onChange={(e) => setFormTime(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Category / Matéria */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">
                  Matéria / Categoria (opcional)
                </label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="">Geral / Sem matéria específica</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.icon || '📌'} {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Notes */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">
                  Observação
                </label>
                <textarea
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Ex: Capítulos 1 ao 5. Trazer calculadora e régua."
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 resize-none"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold font-heading shadow-md shadow-indigo-600/30 transition-all cursor-pointer"
                >
                  Agendar Evento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Event Confirmation Modal */}
      {eventToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-white font-heading">
                Excluir este evento?
              </h3>
              <p className="text-xs text-slate-400">
                "{eventToDelete.title}" será removido do seu calendário escolar.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEventToDelete(null)}
                className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmDeleteEvent}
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
