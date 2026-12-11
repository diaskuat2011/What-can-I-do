import { useMemo, useState } from 'react';
import {
  ChefHat,
  FileDown,
  Hammer,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { Category, ExpirationStatus, PantryItem } from '../types';
import { CATEGORIES, getExpirationInfo } from '../utils/pantryUtils';
import { downloadPantryPdf } from '../utils/pdfExport';
import { StatusLabel } from './StatusLabel';

interface InventoryViewProps {
  pantry: PantryItem[];
  onAddProduct: () => void;
  onEditProduct: (item: PantryItem) => void;
  onDeleteProduct: (id: string) => void;
  onAdjustQuantity: (id: string, delta: number) => void;
  onFindRecipesWithIngredient: (ingredientName: string) => void;
  onOpenDiySection: () => void;
  onResetDemoData: () => void;
}

type SortKey = 'expiration' | 'name' | 'category';

export function InventoryView({
  pantry,
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
  onAdjustQuantity,
  onFindRecipesWithIngredient,
  onOpenDiySection,
  onResetDemoData,
}: InventoryViewProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Все' | Category>('Все');
  const [statusFilter, setStatusFilter] = useState<'all' | ExpirationStatus>('all');
  const [sortBy, setSortBy] = useState<SortKey>('expiration');

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();

    return pantry
      .filter((item) => {
        if (selectedCategory !== 'Все' && item.category !== selectedCategory) {
          return false;
        }
        const exp = getExpirationInfo(item.expirationDate);
        if (statusFilter !== 'all' && exp.status !== statusFilter) {
          return false;
        }
        if (
          query &&
          !item.name.toLowerCase().includes(query) &&
          !item.category.toLowerCase().includes(query)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'expiration') {
          if (!a.expirationDate && !b.expirationDate) {
            return a.name.localeCompare(b.name, 'ru');
          }
          if (!a.expirationDate) return 1;
          if (!b.expirationDate) return -1;
          return a.expirationDate.localeCompare(b.expirationDate);
        }
        if (sortBy === 'name') {
          return a.name.localeCompare(b.name, 'ru');
        }
        return a.category.localeCompare(b.category, 'ru');
      });
  }, [pantry, search, selectedCategory, statusFilter, sortBy]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#16201C] dark:text-[#ECF2EE]">
            Домашняя кладовая
          </h1>
          <p className="mt-1 text-sm text-[#52635B] dark:text-[#9CB0A6]">
            Управляйте продуктами питания и подручными материалами для самоделок в одном месте.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {pantry.length > 0 && (
            <button
              type="button"
              onClick={() => downloadPantryPdf(pantry)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#16201C] dark:text-[#ECF2EE] bg-[#F7FAF7] dark:bg-[#182420] border border-[#D5E0D7] dark:border-[#24342E] rounded-lg hover:bg-[#E5ECE6] dark:hover:bg-[#1E2D28] transition-colors whitespace-nowrap"
            >
              <FileDown className="w-4 h-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              Скачать PDF
            </button>
          )}
          <button
            type="button"
            onClick={onResetDemoData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#52635B] dark:text-[#9CB0A6] bg-[#F7FAF7] dark:bg-[#182420] border border-[#D5E0D7] dark:border-[#24342E] rounded-lg hover:text-[#16201C] dark:hover:text-white transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Сбросить демо
          </button>
          <button
            type="button"
            onClick={onAddProduct}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Добавить позицию
          </button>
        </div>
      </div>

      {/* Панель фильтров */}
      <div className="rounded-xl bg-[#F7FAF7] dark:bg-[#121B18] border border-[#D5E0D7] dark:border-[#24342E] p-4 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#6E7F77] dark:text-[#788D82] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск продуктов и материалов по названию или категории..."
              aria-label="Поиск в кладовой"
              className="w-full pl-10 pr-4 py-2 text-sm rounded-lg border border-[#D5E0D7] dark:border-[#2A3B34] bg-[#EEF2EE] dark:bg-[#0E1613] text-[#16201C] dark:text-[#ECF2EE] placeholder:text-[#6E7F77] dark:placeholder:text-[#687B72] focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | ExpirationStatus)
              }
              aria-label="Фильтр по сроку годности"
              className="px-3 py-2 text-sm rounded-lg border border-[#D5E0D7] dark:border-[#2A3B34] bg-[#EEF2EE] dark:bg-[#0E1613] text-[#16201C] dark:text-[#ECF2EE] focus:outline-none focus:border-emerald-500"
            >
              <option value="all">Любой срок</option>
              <option value="urgent">Срочно (0–3 дня)</option>
              <option value="soon">На этой неделе (4–7 дней)</option>
              <option value="fresh">Свежие (&gt;7 дней)</option>
              <option value="expired">Просрочено</option>
              <option value="none">Без срока (материалы)</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label="Сортировка"
              className="px-3 py-2 text-sm rounded-lg border border-[#D5E0D7] dark:border-[#2A3B34] bg-[#EEF2EE] dark:bg-[#0E1613] text-[#16201C] dark:text-[#ECF2EE] focus:outline-none focus:border-emerald-500"
            >
              <option value="expiration">Сначала истекающие</option>
              <option value="name">По названию (А–Я)</option>
              <option value="category">По категории</option>
            </select>
          </div>
        </div>

        {/* Кнопки категорий */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(['Все', ...CATEGORIES] as const).map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-emerald-700 dark:bg-emerald-600 text-white'
                    : 'bg-[#E5ECE6] dark:bg-[#182420] text-[#52635B] dark:text-[#9CB0A6] hover:text-[#16201C] dark:hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Таблица и мобильный список */}
      {pantry.length === 0 ? (
        <div className="rounded-xl bg-[#F7FAF7] dark:bg-[#121B18] border border-[#D5E0D7] dark:border-[#24342E] p-12 text-center">
          <h2 className="text-base font-semibold text-[#16201C] dark:text-[#ECF2EE]">
            Ваша виртуальная кладовая пуста
          </h2>
          <p className="mt-1 text-sm text-[#52635B] dark:text-[#9CB0A6] max-w-md mx-auto">
            Добавьте продукты или материалы, которые есть у вас дома, либо загрузите демонстрационный набор.
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={onAddProduct}
              className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 dark:bg-emerald-600 rounded-lg hover:bg-emerald-800 dark:hover:bg-emerald-500 transition-colors"
            >
              Добавить первую позицию
            </button>
            <button
              type="button"
              onClick={onResetDemoData}
              className="px-4 py-2 text-sm font-medium text-[#16201C] dark:text-[#ECF2EE] border border-[#D5E0D7] dark:border-[#2A3B34] rounded-lg hover:bg-[#E5ECE6] dark:hover:bg-[#182420] transition-colors"
            >
              Загрузить демо-данные
            </button>
          </div>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-xl bg-[#F7FAF7] dark:bg-[#121B18] border border-[#D5E0D7] dark:border-[#24342E] p-10 text-center">
          <p className="text-sm font-medium text-[#16201C] dark:text-[#ECF2EE]">
            По заданным фильтрам ничего не найдено
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSelectedCategory('Все');
              setStatusFilter('all');
            }}
            className="mt-3 px-3.5 py-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 rounded-lg hover:bg-emerald-500/25 transition-colors"
          >
            Сбросить фильтры
          </button>
        </div>
      ) : (
        <div className="rounded-xl bg-[#F7FAF7] dark:bg-[#121B18] border border-[#D5E0D7] dark:border-[#24342E] overflow-hidden">
          {/* Десктоп таблица */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#D5E0D7] dark:border-[#24342E] bg-[#E5ECE6]/60 dark:bg-[#182420] text-xs font-medium text-[#52635B] dark:text-[#9CB0A6]">
                  <th className="py-3 pl-5 pr-4">Название</th>
                  <th className="py-3 px-4">Категория</th>
                  <th className="py-3 px-4">Количество</th>
                  <th className="py-3 px-4">Срок годности</th>
                  <th className="py-3 pl-4 pr-5 text-right">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5E0D7] dark:divide-[#24342E] text-sm">
                {filteredItems.map((item) => {
                  const exp = getExpirationInfo(item.expirationDate);
                  const step =
                    item.unit === 'г' || item.unit === 'мл'
                      ? 50
                      : item.unit === 'кг' || item.unit === 'л' || item.unit === 'м'
                      ? 0.5
                      : 1;
                  const isDiyMaterial = item.category === 'Материалы и DIY';
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-[#EEF2EE]/70 dark:hover:bg-[#182420]/70 transition-colors"
                    >
                      <td className="py-3.5 pl-5 pr-4 font-medium text-[#16201C] dark:text-[#ECF2EE]">
                        {item.name}
                      </td>
                      <td className="py-3.5 px-4 text-[#52635B] dark:text-[#9CB0A6]">
                        {item.category}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="inline-flex items-center gap-1.5 border border-[#D5E0D7] dark:border-[#2A3B34] rounded-lg bg-[#EEF2EE] dark:bg-[#0E1613] px-1 py-0.5">
                          <button
                            type="button"
                            onClick={() => onAdjustQuantity(item.id, -step)}
                            className="p-1 rounded text-[#52635B] dark:text-[#9CB0A6] hover:text-[#16201C] dark:hover:text-white hover:bg-[#D5E0D7]/50 dark:hover:bg-[#1C2A25] transition-colors"
                            aria-label={`Уменьшить количество: ${item.name}`}
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="min-w-[4.75rem] text-center font-mono text-xs font-medium text-[#16201C] dark:text-[#ECF2EE] tabular-nums">
                            {item.quantity} {item.unit}
                          </span>
                          <button
                            type="button"
                            onClick={() => onAdjustQuantity(item.id, step)}
                            className="p-1 rounded text-[#52635B] dark:text-[#9CB0A6] hover:text-[#16201C] dark:hover:text-white hover:bg-[#D5E0D7]/50 dark:hover:bg-[#1C2A25] transition-colors"
                            aria-label={`Увеличить количество: ${item.name}`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusLabel info={exp} showDate />
                      </td>
                      <td className="py-3.5 pl-4 pr-5">
                        <div className="flex items-center justify-end gap-1.5">
                          {isDiyMaterial ? (
                            <button
                              type="button"
                              onClick={onOpenDiySection}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 rounded-lg hover:bg-emerald-500/25 transition-colors whitespace-nowrap"
                            >
                              <Hammer className="w-3.5 h-3.5" aria-hidden="true" />
                              Самоделки
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onFindRecipesWithIngredient(item.name)}
                              title="Найти рецепты с этим продуктом"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 rounded-lg hover:bg-emerald-500/25 transition-colors whitespace-nowrap"
                            >
                              <ChefHat className="w-3.5 h-3.5" aria-hidden="true" />
                              Рецепты
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onEditProduct(item)}
                            className="p-2 rounded-lg text-[#52635B] dark:text-[#9CB0A6] hover:text-[#16201C] dark:hover:text-white hover:bg-[#E5ECE6] dark:hover:bg-[#1C2A25] transition-colors"
                            aria-label={`Редактировать ${item.name}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProduct(item.id)}
                            className="p-2 rounded-lg text-[#6E7F77] dark:text-[#788D82] hover:text-red-700 dark:hover:text-rose-300 hover:bg-red-500/10 transition-colors"
                            aria-label={`Удалить ${item.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Мобильный список */}
          <div className="md:hidden divide-y divide-[#D5E0D7] dark:divide-[#24342E]">
            {filteredItems.map((item) => {
              const exp = getExpirationInfo(item.expirationDate);
              const step =
                item.unit === 'г' || item.unit === 'мл'
                  ? 50
                  : item.unit === 'кг' || item.unit === 'л' || item.unit === 'м'
                  ? 0.5
                  : 1;
              const isDiyMaterial = item.category === 'Материалы и DIY';
              return (
                <div key={item.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-[#16201C] dark:text-[#ECF2EE]">
                        {item.name}
                      </h3>
                      <p className="text-xs text-[#52635B] dark:text-[#9CB0A6] mt-0.5">
                        {item.category}
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-1 border border-[#D5E0D7] dark:border-[#2A3B34] rounded-lg bg-[#EEF2EE] dark:bg-[#0E1613] px-1 py-0.5">
                      <button
                        type="button"
                        onClick={() => onAdjustQuantity(item.id, -step)}
                        className="p-1.5 text-[#52635B] dark:text-[#9CB0A6]"
                        aria-label={`Уменьшить количество: ${item.name}`}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-1.5 font-mono text-xs font-medium text-[#16201C] dark:text-[#ECF2EE] tabular-nums">
                        {item.quantity} {item.unit}
                      </span>
                      <button
                        type="button"
                        onClick={() => onAdjustQuantity(item.id, step)}
                        className="p-1.5 text-[#52635B] dark:text-[#9CB0A6]"
                        aria-label={`Увеличить количество: ${item.name}`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <StatusLabel info={exp} />
                    <div className="flex items-center gap-1">
                      {isDiyMaterial ? (
                        <button
                          type="button"
                          onClick={onOpenDiySection}
                          className="px-2.5 py-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 rounded-lg"
                        >
                          Самоделки
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onFindRecipesWithIngredient(item.name)}
                          className="px-2.5 py-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 rounded-lg"
                        >
                          Рецепты
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onEditProduct(item)}
                        className="p-2 text-[#52635B] dark:text-[#9CB0A6] hover:text-[#16201C] dark:hover:text-white"
                        aria-label={`Редактировать ${item.name}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProduct(item.id)}
                        className="p-2 text-[#6E7F77] dark:text-[#788D82] hover:text-red-700 dark:hover:text-rose-300"
                        aria-label={`Удалить ${item.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
