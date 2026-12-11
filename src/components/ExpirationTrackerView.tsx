import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChefHat,
  Clock,
  Pencil,
  Trash2,
} from 'lucide-react';
import { ExpirationStatus, PantryItem } from '../types';
import { getExpirationInfo } from '../utils/pantryUtils';
import { StatusLabel } from './StatusLabel';

interface ExpirationTrackerViewProps {
  pantry: PantryItem[];
  onFindRecipesWithIngredient: (ingredientName: string) => void;
  onEditProduct: (item: PantryItem) => void;
  onDeleteProduct: (id: string) => void;
}

type PerishableFilter = 'all' | Exclude<ExpirationStatus, 'none'>;

export function ExpirationTrackerView({
  pantry,
  onFindRecipesWithIngredient,
  onEditProduct,
  onDeleteProduct,
}: ExpirationTrackerViewProps) {
  const [filter, setFilter] = useState<PerishableFilter>('all');

  const categorized = useMemo(() => {
    const items = pantry
      .filter((item) => Boolean(item.expirationDate))
      .map((item) => ({
        item,
        exp: getExpirationInfo(item.expirationDate),
      }))
      .sort((a, b) => a.exp.daysRemaining - b.exp.daysRemaining);

    return {
      all: items,
      expired: items.filter((i) => i.exp.status === 'expired'),
      urgent: items.filter((i) => i.exp.status === 'urgent'),
      soon: items.filter((i) => i.exp.status === 'soon'),
      fresh: items.filter((i) => i.exp.status === 'fresh'),
    };
  }, [pantry]);

  const sections: {
    key: Exclude<ExpirationStatus, 'none'>;
    title: string;
    subtitle: string;
    icon: typeof AlertCircle;
    iconClass: string;
    headerBg: string;
  }[] = [
    {
      key: 'expired',
      title: 'Просрочено',
      subtitle: 'Срок годности истёк — проверьте качество или удалите из списка',
      icon: AlertCircle,
      iconClass: 'text-red-700 dark:text-rose-300',
      headerBg: 'bg-red-500/10',
    },
    {
      key: 'urgent',
      title: 'Срочно · До 3 дней',
      subtitle: 'Приготовьте блюда с этими продуктами в ближайшее время',
      icon: AlertTriangle,
      iconClass: 'text-amber-700 dark:text-amber-300',
      headerBg: 'bg-amber-500/10',
    },
    {
      key: 'soon',
      title: 'Истекают на этой неделе · 4–7 дней',
      subtitle: 'Запланируйте эти ингредиенты в меню на ближайшие дни',
      icon: Clock,
      iconClass: 'text-amber-600 dark:text-amber-200',
      headerBg: 'bg-[#E5ECE6]/60 dark:bg-[#182420]',
    },
    {
      key: 'fresh',
      title: 'Свежие · Более 7 дней',
      subtitle: 'Базовые запасы и продукты с хорошим запасом срока годности',
      icon: CheckCircle2,
      iconClass: 'text-emerald-700 dark:text-emerald-300',
      headerBg: 'bg-emerald-500/10',
    },
  ];

  const visibleSections =
    filter === 'all'
      ? sections
      : sections.filter((section) => section.key === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#16201C] dark:text-[#ECF2EE]">
            Контроль сроков годности
          </h1>
          <p className="mt-1 text-sm text-[#52635B] dark:text-[#9CB0A6]">
            Отслеживайте свежесть скоропортящихся продуктов (бессрочные материалы для самоделок скрыты, чтобы не отвлекать).
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#E5ECE6] dark:bg-[#182420] rounded-lg overflow-x-auto">
          {(
            [
              { id: 'all', label: `Все (${categorized.all.length})` },
              { id: 'expired', label: `Просрочено (${categorized.expired.length})` },
              { id: 'urgent', label: `0–3 дн. (${categorized.urgent.length})` },
              { id: 'soon', label: `4–7 дн. (${categorized.soon.length})` },
              { id: 'fresh', label: `Свежие (${categorized.fresh.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                filter === tab.id
                  ? 'bg-[#F7FAF7] dark:bg-[#24342E] text-[#16201C] dark:text-[#ECF2EE] shadow-sm'
                  : 'text-[#52635B] dark:text-[#9CB0A6] hover:text-[#16201C] dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {categorized.all.length === 0 ? (
        <div className="rounded-xl bg-[#F7FAF7] dark:bg-[#121B18] border border-[#D5E0D7] dark:border-[#24342E] p-12 text-center">
          <h2 className="text-base font-semibold text-[#16201C] dark:text-[#ECF2EE]">
            Нет продуктов со сроком годности
          </h2>
          <p className="mt-1 text-sm text-[#52635B] dark:text-[#9CB0A6]">
            Добавьте продукты в разделе «Домашняя кладовая», чтобы контролировать их свежесть.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {visibleSections.map((section) => {
            const groupItems = categorized[section.key];
            if (filter === 'all' && groupItems.length === 0) {
              return null;
            }
            const Icon = section.icon;

            return (
              <section
                key={section.key}
                className="rounded-xl bg-[#F7FAF7] dark:bg-[#121B18] border border-[#D5E0D7] dark:border-[#24342E] overflow-hidden"
              >
                <div
                  className={`flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[#D5E0D7] dark:border-[#24342E] ${section.headerBg}`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${section.iconClass}`}
                      aria-hidden="true"
                    />
                    <div>
                      <h2 className="text-sm font-semibold text-[#16201C] dark:text-[#ECF2EE]">
                        {section.title}
                      </h2>
                      <p className="text-xs text-[#52635B] dark:text-[#9CB0A6]">
                        {section.subtitle}
                      </p>
                    </div>
                  </div>

                  <span className="font-mono text-xs font-semibold text-[#16201C] dark:text-[#D5E3DC] tabular-nums shrink-0">
                    {groupItems.length} шт.
                  </span>
                </div>

                {groupItems.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#52635B] dark:text-[#9CB0A6]">
                    В этой категории пока нет продуктов.
                  </div>
                ) : (
                  <div className="divide-y divide-[#D5E0D7] dark:divide-[#24342E]">
                    {groupItems.map(({ item, exp }) => (
                      <div
                        key={item.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#EEF2EE]/70 dark:hover:bg-[#182420]/70 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-[#16201C] dark:text-[#ECF2EE] truncate">
                              {item.name}
                            </span>
                            <span className="text-xs text-[#6E7F77] dark:text-[#788D82] tabular-nums shrink-0">
                              · {item.quantity} {item.unit} · {item.category}
                            </span>
                          </div>
                          <div className="mt-1">
                            <StatusLabel info={exp} showDate />
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {exp.status !== 'expired' && (
                            <button
                              type="button"
                              onClick={() =>
                                onFindRecipesWithIngredient(item.name)
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 rounded-lg hover:bg-emerald-500/25 transition-colors whitespace-nowrap"
                            >
                              <ChefHat className="w-3.5 h-3.5" aria-hidden="true" />
                              Найти рецепты
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onEditProduct(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#16201C] dark:text-[#D5E3DC] bg-transparent border border-[#D5E0D7] dark:border-[#2A3B34] rounded-lg hover:bg-[#E5ECE6] dark:hover:bg-[#182420] transition-colors whitespace-nowrap"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            Изменить дату
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProduct(item.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#52635B] dark:text-[#9CB0A6] bg-transparent border border-[#D5E0D7] dark:border-[#2A3B34] rounded-lg hover:text-red-700 dark:hover:text-rose-300 hover:border-red-500/30 hover:bg-red-500/10 transition-colors whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Удалить
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
