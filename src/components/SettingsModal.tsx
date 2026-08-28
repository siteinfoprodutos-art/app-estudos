import React, { useState, useRef } from 'react';
import {
  X,
  User,
  Volume2,
  VolumeX,
  Bell,
  BellOff,
  Sun,
  Moon,
  Laptop,
  Target,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Sparkles,
  RefreshCw,
  Info,
  Clock,
  Music,
  ShieldCheck,
  Smartphone,
  Layers,
  HelpCircle
} from 'lucide-react';
import { UserSettings, SoundType, Category, Task, FocusSession, PlanningEvent } from '../types';
import { playFocusCompleteSound } from '../utils/audio';
import { requestNotificationPermission } from '../utils/notifications';
import { validateBackupData, BackupValidationResult, restoreBackupData } from '../db/indexedDb';

interface SettingsModalProps {
  settings: UserSettings;
  categories?: Category[];
  tasks?: Task[];
  sessions?: FocusSession[];
  events?: PlanningEvent[];
  onSaveSettings: (settings: UserSettings) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonContent: string) => Promise<boolean>;
  onClose: () => void;
}

const AVATAR_OPTIONS = ['⚡', '🚀', '🔥', '💡', '🎓', '📚', '🎯', '⭐', '🎧', '👾', '🦊', '🦁', '🌟', '💎'];

const SOUND_OPTIONS: { id: SoundType; label: string; desc: string; icon: string }[] = [
  { id: 'sino', label: 'Sino Suave', desc: 'Acorde harmônico relaxante', icon: '🔔' },
  { id: 'digital', label: 'Digital / Bip', desc: 'Triplo tom moderno e claro', icon: '📟' },
  { id: 'zen', label: 'Tigela Zen', desc: 'Ressonância profunda e calma', icon: '🧘' },
  { id: 'energia', label: 'Energia', desc: 'Fanfarra triunfante ascendente', icon: '🎺' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  categories = [],
  tasks = [],
  sessions = [],
  events = [],
  onSaveSettings,
  onExportBackup,
  onImportBackup,
  onClose,
}) => {
  const [name, setName] = useState(settings.userName || 'Estudante');
  const [avatar, setAvatar] = useState(settings.avatar || '⚡');
  const [dailyGoal, setDailyGoal] = useState(settings.dailyGoalMinutes || 60);
  const [weeklyGoal, setWeeklyGoal] = useState(settings.weeklyGoalHours || 5);
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>(settings.theme || 'dark');
  const [soundEnabled, setSoundEnabled] = useState(settings.soundEnabled ?? true);
  const [soundVolume, setSoundVolume] = useState(settings.soundVolume ?? 0.8);
  const [soundType, setSoundType] = useState<SoundType>(settings.soundType || 'sino');
  const [notificationsEnabled, setNotificationsEnabled] = useState(settings.notificationsEnabled ?? false);
  const [defaultFocus, setDefaultFocus] = useState(settings.defaultFocusMinutes || 25);
  const [defaultShortBreak, setDefaultShortBreak] = useState(settings.defaultShortBreakMinutes || 5);
  const [defaultLongBreak, setDefaultLongBreak] = useState(settings.defaultLongBreakMinutes || 15);

  // Backup & Restore states
  const [validationResult, setValidationResult] = useState<BackupValidationResult | null>(null);
  const [restoreConfirmationOpen, setRestoreConfirmationOpen] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreSuccess, setRestoreSuccess] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: UserSettings = {
      ...settings,
      userName: name.trim() || 'Estudante',
      avatar,
      dailyGoalMinutes: Number(dailyGoal) || 60,
      weeklyGoalHours: Number(weeklyGoal) || 5,
      theme,
      soundEnabled,
      soundVolume,
      soundType,
      notificationsEnabled,
      defaultFocusMinutes: Number(defaultFocus) || 25,
      defaultShortBreakMinutes: Number(defaultShortBreak) || 5,
      defaultLongBreakMinutes: Number(defaultLongBreak) || 15,
    };
    onSaveSettings(updated);
    onClose();
  };

  const handleTestSound = (selectedSound?: SoundType) => {
    playFocusCompleteSound(soundVolume, selectedSound || soundType);
  };

  const handleToggleNotifications = async () => {
    if (!notificationsEnabled) {
      const granted = await requestNotificationPermission();
      setNotificationsEnabled(granted);
    } else {
      setNotificationsEnabled(false);
    }
  };

  // 1. File selected by user
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setRestoreError(null);
    setValidationResult(null);

    try {
      const text = await file.text();
      // Validate without mutating database
      const result = validateBackupData(text);

      if (result.isValid && result.validatedPayload) {
        setValidationResult(result);
        setRestoreConfirmationOpen(true);
      } else {
        setRestoreError(result.error || 'Arquivo de backup inválido.');
      }
    } catch (err) {
      setRestoreError('Falha ao ler o arquivo JSON selecionado.');
    } finally {
      // Reset input value so same file can be selected again if needed
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // 2. User confirms restore
  const handleConfirmRestore = async () => {
    if (!validationResult?.validatedPayload) return;

    setIsRestoring(true);
    setRestoreError(null);

    try {
      const success = await restoreBackupData(validationResult.validatedPayload, true);
      if (success) {
        setRestoreSuccess(true);
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } else {
        setRestoreError('Não foi possível aplicar os dados no IndexedDB. Tente novamente.');
        setIsRestoring(false);
      }
    } catch (err) {
      setRestoreError('Ocorreu um erro ao restaurar os dados.');
      setIsRestoring(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-white font-heading">
              Configurações
            </h3>
            <p className="text-xs text-slate-400">
              Personalize seu perfil, metas, tema e preferências
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Fechar configurações"
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          {/* 1. Profile Section */}
          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80 space-y-3">
            <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider flex items-center space-x-1.5">
              <User className="w-3.5 h-3.5" />
              <span>Perfil do Estudante</span>
            </h4>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">
                Seu Nome ou Apelido
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Lucas, Sofia, Alex..."
                maxLength={30}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">
                Escolha seu Avatar
              </label>
              <div className="flex flex-wrap gap-2">
                {AVATAR_OPTIONS.map((av) => (
                  <button
                    key={av}
                    type="button"
                    onClick={() => setAvatar(av)}
                    className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center transition-all cursor-pointer ${
                      avatar === av
                        ? 'bg-indigo-600 border border-indigo-400 scale-110 shadow-md shadow-indigo-600/30'
                        : 'bg-slate-900 border border-slate-800 hover:bg-slate-800'
                    }`}
                  >
                    {av}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 2. Theme Selection */}
          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80 space-y-3">
            <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center space-x-1.5">
              <Sun className="w-3.5 h-3.5" />
              <span>Aparência & Tema</span>
            </h4>

            <div className="grid grid-cols-3 gap-2">
              {/* Claro */}
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`p-3 rounded-2xl border flex flex-col items-center justify-center space-y-1.5 transition-all cursor-pointer ${
                  theme === 'light'
                    ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-md shadow-indigo-500/20'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                <div className="w-7 h-7 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                  <Sun className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold">☀️ Claro</span>
                <span className="text-[10px] text-slate-400">Ambiente iluminado</span>
              </button>

              {/* Escuro */}
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`p-3 rounded-2xl border flex flex-col items-center justify-center space-y-1.5 transition-all cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-md shadow-indigo-500/20'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                <div className="w-7 h-7 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
                  <Moon className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold">🌙 Escuro</span>
                <span className="text-[10px] text-slate-400">Alto contraste</span>
              </button>

              {/* Sistema */}
              <button
                type="button"
                onClick={() => setTheme('system')}
                className={`p-3 rounded-2xl border flex flex-col items-center justify-center space-y-1.5 transition-all cursor-pointer ${
                  theme === 'system'
                    ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-md shadow-indigo-500/20'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                <div className="w-7 h-7 rounded-xl bg-slate-800 text-slate-300 flex items-center justify-center">
                  <Laptop className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold">🌓 Sistema</span>
                <span className="text-[10px] text-slate-400">Automático</span>
              </button>
            </div>
          </div>

          {/* 3. Study Goals */}
          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80 space-y-3">
            <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wider flex items-center space-x-1.5">
              <Target className="w-3.5 h-3.5" />
              <span>Metas de Estudo</span>
            </h4>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs text-slate-300 font-semibold">
                    Meta Diária de Foco
                  </label>
                  <span className="text-xs font-bold text-indigo-400">
                    {dailyGoal} minutos ({Math.floor(dailyGoal / 60)}h {dailyGoal % 60}m)
                  </span>
                </div>
                <input
                  type="number"
                  min="10"
                  max="480"
                  step="5"
                  value={dailyGoal}
                  onChange={(e) => setDailyGoal(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[30, 45, 60, 90, 120, 180].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setDailyGoal(m)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                        dailyGoal === m
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {m} min
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                <div className="flex items-center justify-between">
                  <label className="text-xs text-slate-300 font-semibold">
                    Meta Semanal
                  </label>
                  <span className="text-xs font-bold text-cyan-400">
                    {weeklyGoal} horas / semana
                  </span>
                </div>
                <input
                  type="number"
                  min="1"
                  max="60"
                  step="1"
                  value={weeklyGoal}
                  onChange={(e) => setWeeklyGoal(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[3, 5, 8, 10, 15, 20].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setWeeklyGoal(h)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                        weeklyGoal === h
                          ? 'bg-cyan-600 text-white'
                          : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {h}h
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 4. Sounds & Notifications */}
          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80 space-y-3">
            <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center space-x-1.5">
              <Volume2 className="w-3.5 h-3.5" />
              <span>Sons e Notificações</span>
            </h4>

            {/* Sound Toggle */}
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-slate-200 block">
                  Som ao terminar sessão de foco
                </span>
                <span className="text-[10px] text-slate-400">
                  Gerado localmente com sintetizador Web Audio
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                  soundEnabled ? 'bg-indigo-600' : 'bg-slate-800'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    soundEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {soundEnabled && (
              <div className="space-y-3 pt-2">
                {/* Sound Type Selection */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">
                    Estilo do Som do Cronômetro
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {SOUND_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setSoundType(opt.id);
                          handleTestSound(opt.id);
                        }}
                        className={`p-2.5 rounded-xl border text-left flex items-start space-x-2.5 transition-all cursor-pointer ${
                          soundType === opt.id
                            ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-sm'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <span className="text-base shrink-0">{opt.icon}</span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate leading-tight">{opt.label}</p>
                          <p className="text-[10px] text-slate-400 mt-0.5 truncate">{opt.desc}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Volume Slider */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span>Volume do Som</span>
                    <span className="font-bold text-indigo-400">{Math.round(soundVolume * 100)}%</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <input
                      type="range"
                      min="0.1"
                      max="1"
                      step="0.05"
                      value={soundVolume}
                      onChange={(e) => setSoundVolume(Number(e.target.value))}
                      className="flex-1 accent-indigo-500 cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => handleTestSound()}
                      className="px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer shrink-0"
                    >
                      Testar
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Browser Notifications Toggle */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <div>
                <span className="text-xs font-semibold text-slate-200 block">
                  Notificações Locais no Navegador
                </span>
                <span className="text-[10px] text-slate-400">
                  Aviso no dispositivo ao término da sessão
                </span>
              </div>
              <button
                type="button"
                onClick={handleToggleNotifications}
                className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                  notificationsEnabled ? 'bg-indigo-600' : 'bg-slate-800'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    notificationsEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* 5. Backup & Restore Section */}
          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80 space-y-3">
            <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider flex items-center space-x-1.5">
              <Download className="w-3.5 h-3.5" />
              <span>Backup e Restauração dos Dados</span>
            </h4>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Todos os seus dados estão salvos 100% no seu dispositivo (IndexedDB). Exporte ou restaure uma cópia de segurança em formato JSON a qualquer momento.
            </p>

            {/* Current Data Summary */}
            <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-[11px] text-slate-300 grid grid-cols-2 gap-2">
              <div className="flex items-center space-x-1.5">
                <span className="text-indigo-400 font-bold">📋</span>
                <span>{tasks.length} Tarefas</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <span className="text-cyan-400 font-bold">⏱️</span>
                <span>{sessions.length} Sessões de Foco</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <span className="text-amber-400 font-bold">📅</span>
                <span>{events.length} Eventos / Provas</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <span className="text-emerald-400 font-bold">🏷️</span>
                <span>{categories.length} Matérias</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {/* Export Backup Button */}
              <button
                type="button"
                onClick={onExportBackup}
                className="py-2.5 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center space-x-2 shadow-md shadow-indigo-600/30 transition-all cursor-pointer active:scale-95"
              >
                <Download className="w-4 h-4" />
                <span>Backup dos Meus Dados</span>
              </button>

              {/* Restore Backup Button */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="py-2.5 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center space-x-2 transition-all cursor-pointer active:scale-95"
              >
                <Upload className="w-4 h-4 text-cyan-400" />
                <span>Restaurar Backup</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            {/* Error Message if file was rejected */}
            {restoreError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start space-x-2 animate-fade-in">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-bold">Não foi possível importar o arquivo:</p>
                  <p className="text-[11px] text-rose-300/90 mt-0.5">{restoreError}</p>
                </div>
              </div>
            )}
          </div>

          {/* 6. About App Section */}
          <div className="p-4 rounded-2xl bg-indigo-950/20 border border-indigo-500/20 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-black text-xs">
                  ⚡
                </div>
                <div>
                  <h4 className="font-bold text-white leading-tight">AL Studio Foco</h4>
                  <p className="text-[10px] text-indigo-300">Versão 1.2.0 • PWA Offline</p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                100% Local
              </span>
            </div>

            <p className="text-[11px] text-slate-300 leading-relaxed">
              O <strong>AL Studio Foco</strong> faz parte do ecossistema <strong>AL Studio Jovem</strong>, criado para oferecer autonomia, clareza e ritmo de estudo com privacidade total no seu navegador.
            </p>

            <div className="grid grid-cols-2 gap-2 pt-1 text-[10px] text-slate-400">
              <div className="flex items-center space-x-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Sem rastreadores ou anúncios</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <Smartphone className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <span>Funciona 100% sem internet</span>
              </div>
            </div>
          </div>

          {/* Form Submit Footer */}
          <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold font-heading shadow-md shadow-indigo-600/30 transition-all cursor-pointer active:scale-95"
            >
              Salvar Preferências
            </button>
          </div>
        </form>
      </div>

      {/* 7. Safety Confirmation Modal for Backup Restoration */}
      {restoreConfirmationOpen && validationResult && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center space-x-3 text-amber-400 border-b border-slate-800 pb-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/20 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white font-heading">
                  Restaurar Backup
                </h3>
                <p className="text-xs text-amber-300">
                  Confirmação de segurança
                </p>
              </div>
            </div>

            <div className="space-y-3 text-xs text-slate-300">
              <p className="font-semibold text-white leading-relaxed">
                Restaurar um backup pode alterar os dados atuais. Deseja continuar?
              </p>

              {/* Summary of items inside the backup */}
              <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                <p className="text-[11px] font-bold text-indigo-300 uppercase tracking-wider">
                  Conteúdo do arquivo selecionado:
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center space-x-1.5">
                    <span>👤 Estudante:</span>
                    <strong className="text-white">{validationResult.summary?.userName || 'Estudante'}</strong>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <span>📋 Tarefas:</span>
                    <strong className="text-white">{validationResult.summary?.tasksCount}</strong>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <span>⏱️ Sessões Foco:</span>
                    <strong className="text-white">{validationResult.summary?.sessionsCount}</strong>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <span>📅 Eventos:</span>
                    <strong className="text-white">{validationResult.summary?.eventsCount}</strong>
                  </div>
                </div>
              </div>

              {/* Safety recommendation */}
              <div className="p-3 rounded-xl bg-indigo-950/30 border border-indigo-500/20 text-[11px] space-y-2">
                <p className="text-indigo-200">
                  💡 <strong>Dica de segurança:</strong> Faça um backup dos dados atuais antes de continuar caso queira guardar uma cópia deste momento.
                </p>
                <button
                  type="button"
                  onClick={onExportBackup}
                  className="w-full py-1.5 px-3 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 font-semibold text-[11px] border border-indigo-500/30 flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Baixar cópia dos dados atuais agora</span>
                </button>
              </div>
            </div>

            {restoreSuccess ? (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center space-x-2">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span className="font-bold">Backup restaurado com sucesso! Atualizando...</span>
              </div>
            ) : (
              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  disabled={isRestoring}
                  onClick={() => {
                    setRestoreConfirmationOpen(false);
                    setValidationResult(null);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isRestoring}
                  onClick={handleConfirmRestore}
                  className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow-md shadow-amber-600/30 flex items-center space-x-1.5 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
                >
                  {isRestoring ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Restaurando...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Restaurar</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
