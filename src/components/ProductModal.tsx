import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Category, PantryItem, Unit } from '../types';
import {
  CATEGORIES,
  UNITS,
  getRelativeDateString,
  inferCategoryForName,
} from '../utils/pantryUtils';
import { QUICK_INGREDIENT_SUGGESTIONS } from '../data/initialData';
import { DIY_QUICK_SUGGESTIONS } from '../data/diyData';

interface ProductModalProps {
  isOpen: boolean;
  editingItem: PantryItem | null;
  defaultMode?: 'food' | 'diy';
  onClose: () => void;
  onSave: (data: Omit<PantryItem, 'id' | 'addedAt'>, existingId?: string) => void;
}

export function ProductModal({
  isOpen,
  editingItem,
  defaultMode = 'food',
  onClose,
  onSave,
}: ProductModalProps) {
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState<Unit>('шт');
  const [category, setCategory] = useState<Category>('Овощи и зелень');
  const [noExpiry, setNoExpiry] = useState(false);
  const [expirationDate, setExpirationDate] = useState(getRelativeDateString(7));
  const [suggestionGroup, setSuggestionGroup] = useState<'food' | 'diy'>(defaultMode);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingItem) {
      setName(editingItem.name);
      setQuantity(String(editingItem.quantity));
      setUnit(editingItem.unit);
      setCategory(editingItem.category);
      const isUnlimited = !editingItem.expirationDate;
      setNoExpiry(isUnlimited);
      setExpirationDate(
        editingItem.expirationDate || getRelativeDateString(30)
      );
    } else {
      setName('');
      setQuantity('1');
      setUnit('шт');
      const isDiy = defaultMode === 'diy';
      setCategory(isDiy ? 'Материалы и DIY' : 'Овощи и зелень');
      setNoExpiry(isDiy);
      setExpirationDate(getRelativeDateString(7));
      setSuggestionGroup(defaultMode);
    }
    setError(null);
  }, [isOpen, editingItem, defaultMode]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleNameChange = (value: string) => {
    setName(value);
    if (!editingItem && value.trim().length > 2) {
      const inferred = inferCategoryForName(value);
      setCategory(inferred);
      if (inferred === 'Материалы и DIY') {
        setNoExpiry(true);
      }
    }
  };

  const handleCategoryChange = (nextCategory: Category) => {
    setCategory(nextCategory);
    if (!editingItem) {
      setNoExpiry(nextCategory === 'Материалы и DIY');
    }
  };

  const applySuggestion = (
    suggestion: (typeof QUICK_INGREDIENT_SUGGESTIONS)[number]
  ) => {
    setName(suggestion.name);
    setCategory(suggestion.category);
    setUnit(suggestion.unit);
    setQuantity(String(suggestion.quantity));
    if (suggestion.shelfDays === 0) {
      setNoExpiry(true);
    } else {
      setNoExpiry(false);
      setExpirationDate(getRelativeDateString(suggestion.shelfDays));
    }
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const parsedQty = Number(quantity);

    if (!trimmedName) {
      setError('Пожалуйста, введите название.');
      return;
    }
    if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      setError('Количество должно быть больше нуля.');
      return;
    }
    if (!noExpiry && !expirationDate) {
      setError('Укажите срок годности или выберите «Без срока годности».');
      return;
    }

    onSave(
      {
        name: trimmedName,
        quantity: Math.round(parsedQty * 100) / 100,
        unit,
        category,
        expirationDate: noExpiry ? '' : expirationDate,
      },
      editingItem?.id
    );
    onClose();
  };

  const suggestions =
    suggestionGroup === 'diy' ? DIY_QUICK_SUGGESTIONS : QUICK_INGREDIENT_SUGGESTIONS;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-xl bg-[#F7FAF7] dark:bg-[#121B18] border border-[#D5E0D7] dark:border-[#24342E] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#D5E0D7] dark:border-[#24342E]">
          <h2
            id="product-modal-title"
            className="text-lg font-semibold text-[#16201C] dark:text-[#ECF2EE]"
          >
            {editingItem
              ? 'Редактировать позицию'
              : 'Добавить продукт или материал'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 -mr-2 rounded-lg text-[#6E7F77] dark:text-[#9CB0A6] hover:text-[#16201C] dark:hover:text-white hover:bg-[#E5ECE6] dark:hover:bg-[#1C2A25] transition-colors"
            aria-label="Закрыть окно"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {!editingItem && (
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <p className="text-xs font-medium text-[#52635B] dark:text-[#9CB0A6]">
                  Быстрое заполнение
                </p>
                <div className="inline-flex p-0.5 rounded-lg bg-[#E5ECE6] dark:bg-[#182420]">
                  <button
                    type="button"
                    onClick={() => setSuggestionGroup('food')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                      suggestionGroup === 'food'
                        ? 'bg-[#F7FAF7] dark:bg-[#24342E] text-[#16201C] dark:text-white'
                        : 'text-[#52635B] dark:text-[#9CB0A6]'
                    }`}
                  >
                    Продукты
                  </button>
                  <button
                    type="button"
                    onClick={() => setSuggestionGroup('diy')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                      suggestionGroup === 'diy'
                        ? 'bg-[#F7FAF7] dark:bg-[#24342E] text-[#16201C] dark:text-white'
                        : 'text-[#52635B] dark:text-[#9CB0A6]'
                    }`}
                  >
                    Для самоделок
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {suggestions.map((s) => (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => applySuggestion(s)}
                    className="px-2.5 py-1 text-xs font-medium rounded-md border border-[#D5E0D7] dark:border-[#2A3B34] bg-[#EEF2EE] dark:bg-[#182420] text-[#16201C] dark:text-[#D5E3DC] hover:border-emerald-500/50 hover:bg-emerald-500/10 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors whitespace-nowrap"
                  >
                    + {s.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="product-name"
              className="block text-sm font-medium text-[#16201C] dark:text-[#D5E3DC] mb-1.5"
            >
              Название
            </label>
            <input
              id="product-name"
              type="text"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Например: Молодой шпинат, Стеклянная банка, Картон"
              autoFocus
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D5E0D7] dark:border-[#2A3B34] bg-[#EEF2EE] dark:bg-[#0E1613] text-sm text-[#16201C] dark:text-[#ECF2EE] placeholder:text-[#6E7F77] dark:placeholder:text-[#687B72] focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="product-qty"
                className="block text-sm font-medium text-[#16201C] dark:text-[#D5E3DC] mb-1.5"
              >
                Количество
              </label>
              <input
                id="product-qty"
                type="number"
                step="any"
                min="0.1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#D5E0D7] dark:border-[#2A3B34] bg-[#EEF2EE] dark:bg-[#0E1613] text-sm text-[#16201C] dark:text-[#ECF2EE] tabular-nums focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="product-unit"
                className="block text-sm font-medium text-[#16201C] dark:text-[#D5E3DC] mb-1.5"
              >
                Единица
              </label>
              <select
                id="product-unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value as Unit)}
                className="w-full px-3 py-2.5 rounded-lg border border-[#D5E0D7] dark:border-[#2A3B34] bg-[#EEF2EE] dark:bg-[#0E1613] text-sm text-[#16201C] dark:text-[#ECF2EE] focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="product-category"
                className="block text-sm font-medium text-[#16201C] dark:text-[#D5E3DC] mb-1.5"
              >
                Категория
              </label>
              <select
                id="product-category"
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value as Category)}
                className="w-full px-3 py-2.5 rounded-lg border border-[#D5E0D7] dark:border-[#2A3B34] bg-[#EEF2EE] dark:bg-[#0E1613] text-sm text-[#16201C] dark:text-[#ECF2EE] focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2.5">
            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={noExpiry}
                onChange={(e) => setNoExpiry(e.target.checked)}
                className="w-4 h-4 rounded border-[#D5E0D7] dark:border-[#2A3B34] text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-sm text-[#16201C] dark:text-[#D5E3DC]">
                Без срока годности (для подручных материалов и быта)
              </span>
            </label>

            {!noExpiry && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="product-exp"
                    className="block text-sm font-medium text-[#16201C] dark:text-[#D5E3DC]"
                  >
                    Срок годности (до)
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[
                      { label: '+3 дн.', days: 3 },
                      { label: '+1 нед.', days: 7 },
                      { label: '+2 нед.', days: 14 },
                      { label: '+1 мес.', days: 30 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          setExpirationDate(getRelativeDateString(preset.days))
                        }
                        className="px-2 py-0.5 text-xs font-medium rounded border border-[#D5E0D7] dark:border-[#2A3B34] text-[#52635B] dark:text-[#9CB0A6] hover:bg-emerald-500/15 hover:border-emerald-500/40 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors tabular-nums"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  id="product-exp"
                  type="date"
                  value={expirationDate}
                  onChange={(e) => setExpirationDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D5E0D7] dark:border-[#2A3B34] bg-[#EEF2EE] dark:bg-[#0E1613] text-sm text-[#16201C] dark:text-[#ECF2EE] tabular-nums focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            )}
          </div>

          {error && (
            <p className="text-sm text-red-700 dark:text-rose-300 bg-red-500/10 border border-red-500/25 rounded-lg px-3.5 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#D5E0D7] dark:border-[#24342E]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#16201C] dark:text-[#D5E3DC] bg-transparent border border-[#D5E0D7] dark:border-[#2A3B34] rounded-lg hover:bg-[#E5ECE6] dark:hover:bg-[#182420] transition-colors whitespace-nowrap"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap"
            >
              {editingItem ? 'Сохранить' : 'Добавить'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
