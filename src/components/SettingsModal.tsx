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
  Target,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  RefreshCw,
  Info
} from 'lucide-react';
import { UserSettings } from '../types';
import { playFocusCompleteSound } from '../utils/audio';
import { requestNotificationPermission } from '../utils/notifications';

interface SettingsModalProps {
  settings: UserSettings;
  onSaveSettings: (settings: UserSettings) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonContent: string) => Promise<boolean>;
  onClose: () => void;
}

const AVATAR_OPTIONS = ['⚡', '🚀', '🔥', '💡', '🎓', '📚', '🎯', '⭐', '🎧', '👾', '🦊', '🦁', '🌟', '💎'];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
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
  const [notificationsEnabled, setNotificationsEnabled] = useState(settings.notificationsEnabled ?? false);
  const [importStatus, setImportStatus] = useState<'idle' | 'success' | 'error'>('idle');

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
      notificationsEnabled,
    };
    onSaveSettings(updated);
    onClose();
  };

  const handleTestSound = () => {
    playFocusCompleteSound(soundVolume);
  };

  const handleToggleNotifications = async () => {
    if (!notificationsEnabled) {
      const granted = await requestNotificationPermission();
      setNotificationsEnabled(granted);
    } else {
      setNotificationsEnabled(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const success = await onImportBackup(text);
      if (success) {
        setImportStatus('success');
        setTimeout(() => {
          window.location.reload();
        }, 1200);
      } else {
        setImportStatus('error');
      }
    } catch {
      setImportStatus('error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-white font-heading">
              Configurações
            </h3>
            <p className="text-xs text-slate-400">
              Personalize seu perfil, metas e preferências
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          {/* Profile Section */}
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
                placeholder="Ex: Lucas, Sofia..."
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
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
                    className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center transition-all ${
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

          {/* Study Goals */}
          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80 space-y-3">
            <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wider flex items-center space-x-1.5">
              <Target className="w-3.5 h-3.5" />
              <span>Metas de Estudo</span>
            </h4>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-slate-300 font-semibold">
                  Meta Diária (minutos)
                </label>
                <input
                  type="number"
                  min="10"
                  max="480"
                  step="5"
                  value={dailyGoal}
                  onChange={(e) => setDailyGoal(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-slate-300 font-semibold">
                  Meta Semanal (horas)
                </label>
                <input
                  type="number"
                  min="1"
                  max="60"
                  step="1"
                  value={weeklyGoal}
                  onChange={(e) => setWeeklyGoal(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* Sounds & Notifications */}
          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80 space-y-3">
            <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center space-x-1.5">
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
                  Sino suave com sintetizador Web Audio
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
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
              <div className="pt-1 flex items-center space-x-3">
                <input
                  type="range"
                  min="0.1"
                  max="1"
                  step="0.1"
                  value={soundVolume}
                  onChange={(e) => setSoundVolume(Number(e.target.value))}
                  className="flex-1 accent-indigo-500"
                />
                <button
                  type="button"
                  onClick={handleTestSound}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-300"
                >
                  Testar
                </button>
              </div>
            )}

            {/* Browser Notifications Toggle */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <div>
                <span className="text-xs font-semibold text-slate-200 block">
                  Notificações Locais no Navegador
                </span>
                <span className="text-[10px] text-slate-400">
                  Aviso na tela quando o tempo acabar
                </span>
              </div>
              <button
                type="button"
                onClick={handleToggleNotifications}
                className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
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

          {/* Backup & Restore Section */}
          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80 space-y-3">
            <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center space-x-1.5">
              <Download className="w-3.5 h-3.5" />
              <span>Backup e Dados Locais (IndexedDB)</span>
            </h4>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Todos os seus dados estão salvos com privacidade 100% no seu dispositivo. Você pode exportar uma cópia de segurança a qualquer momento.
            </p>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={onExportBackup}
                className="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>Exportar Dados</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors"
              >
                <Upload className="w-3.5 h-3.5 text-indigo-400" />
                <span>Restaurar Backup</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            {importStatus === 'success' && (
              <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center space-x-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Backup restaurado com sucesso! Recarregando...</span>
              </div>
            )}

            {importStatus === 'error' && (
              <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center space-x-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Arquivo de backup inválido. Verifique o formato JSON.</span>
              </div>
            )}
          </div>

          {/* About AL Studio Jovem Ecosystem */}
          <div className="p-3 rounded-2xl bg-indigo-950/20 border border-indigo-500/20 text-xs space-y-1">
            <div className="flex items-center space-x-1.5 font-bold text-indigo-300">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AL Studio Jovem • Versão 1.0</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              AL Studio Foco é projetado com arquitetura modular e offline-first para impulsionar a rotina e o futuro de jovens e estudantes.
            </p>
          </div>

          {/* Form Submit */}
          <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold font-heading shadow-md shadow-indigo-600/30 transition-all cursor-pointer"
            >
              Salvar Preferências
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
