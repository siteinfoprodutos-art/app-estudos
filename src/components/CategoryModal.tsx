import React, { useState } from 'react';
import { X, Plus, Trash2, Layers, AlertTriangle } from 'lucide-react';
import { Category } from '../types';

interface CategoryModalProps {
  categories: Category[];
  onSaveCategory: (category: Category) => void;
  onDeleteCategory: (categoryId: string) => void;
  onClose: () => void;
}

const COLOR_PALETTE = [
  '#3b82f6', // Blue
  '#ec4899', // Pink
  '#f59e0b', // Amber
  '#10b981', // Emerald
  '#8b5cf6', // Purple
  '#06b6d4', // Cyan
  '#f97316', // Orange
  '#64748b', // Slate
  '#ef4444', // Red
  '#14b8a6', // Teal
  '#a855f7', // Violet
  '#84cc16', // Lime
];

const EMOJI_PALETTE = ['📐', '📚', '🏛️', '🌍', '🗣️', '🔬', '📝', '📌', '💻', '🎨', '🎵', '⚽', '🧪', '💡', '📖', '🚀'];

export const CategoryModal: React.FC<CategoryModalProps> = ({
  categories,
  onSaveCategory,
  onDeleteCategory,
  onClose,
}) => {
  const [name, setName] = useState('');
  const [color, setColor] = useState(COLOR_PALETTE[0]);
  const [icon, setIcon] = useState(EMOJI_PALETTE[0]);
  const [error, setError] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Informe o nome da matéria.');
      return;
    }

    const newCat: Category = {
      id: `cat-custom-${Date.now()}`,
      name: name.trim(),
      color,
      icon,
      isDefault: false,
    };

    onSaveCategory(newCat);
    setName('');
    setError('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2">
            <Layers className="w-4 h-4 text-indigo-400" />
            <h3 className="text-base font-bold text-white font-heading">
              Matérias e Categorias
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Existing Categories List */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-400 block">
            Matérias cadastradas ({categories.length})
          </label>
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between p-2 rounded-xl bg-slate-950/70 border border-slate-800 text-xs"
              >
                <div className="flex items-center space-x-2.5">
                  <span
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-sm"
                    style={{ backgroundColor: `${cat.color}25` }}
                  >
                    {cat.icon || '📌'}
                  </span>
                  <span className="font-semibold text-slate-200">{cat.name}</span>
                </div>

                <div className="flex items-center space-x-2">
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: cat.color }}
                  />
                  {!cat.isDefault ? (
                    <button
                      onClick={() => onDeleteCategory(cat.id)}
                      className="p-1 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded transition-colors"
                      title="Remover matéria personalizada"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <span className="text-[10px] text-slate-500 font-medium">Padrão</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Add New Category Form */}
        <form onSubmit={handleAdd} className="border-t border-slate-800 pt-3.5 space-y-3">
          <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            + Adicionar Nova Matéria
          </h4>

          {error && (
            <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center space-x-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs text-slate-400">Nome da matéria</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Filosofia, Química, Artes..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Color palette selection */}
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Cor de destaque</label>
            <div className="flex flex-wrap gap-2">
              {COLOR_PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-6 h-6 rounded-full transition-transform ${
                    color === c ? 'scale-125 ring-2 ring-white ring-offset-2 ring-offset-slate-900' : 'hover:scale-110'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          {/* Icon/Emoji selection */}
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Ícone</label>
            <div className="flex flex-wrap gap-1.5">
              {EMOJI_PALETTE.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setIcon(em)}
                  className={`w-8 h-8 rounded-lg text-sm flex items-center justify-center transition-all ${
                    icon === em
                      ? 'bg-indigo-600 border border-indigo-400 scale-110'
                      : 'bg-slate-950 border border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold font-heading shadow-md shadow-indigo-600/30 transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Cadastrar Matéria</span>
          </button>
        </form>
      </div>
    </div>
  );
};
