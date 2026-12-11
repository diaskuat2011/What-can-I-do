import {
  ArrowRight,
  ChefHat,
  Clock,
  FileDown,
  Hammer,
  Package,
  Plus,
} from 'lucide-react';
import {
  AppSection,
  DiyMatchResult,
  PantryItem,
  RecipeMatchResult,
} from '../types';
import { CATEGORIES, getExpirationInfo } from '../utils/pantryUtils';
import { downloadPantryPdf } from '../utils/pdfExport';
import { StatusLabel } from './StatusLabel';

interface DashboardViewProps {
  pantry: PantryItem[];
  recipeMatches: RecipeMatchResult[];
  diyMatches: DiyMatchResult[];
  onNavigate: (section: AppSection) => void;
  onAddProduct: () => void;
  onFindRecipesWithIngredient: (ingredientName: string) => void;
  onSelectRecipe: (match: RecipeMatchResult) => void;
  onSelectDiy: (match: DiyMatchResult) => void;
  onOpenMissingForRecipe: (recipeId: string) => void;
}

export function DashboardView({
  pantry,
  recipeMatches,
  diyMatches,
  onNavigate,
  onAddProduct,
  onFindRecipesWithIngredient,
  onSelectRecipe,
  onSelectDiy,
  onOpenMissingForRecipe,
}: DashboardViewProps) {
  const readyRecipes = recipeMatches.filter((r) => r.isReadyToCook);
  const readyDiy = diyMatches.filter((d) => d.isReadyToMake);

  const perishableWithExp = pantry
    .filter((item) => Boolean(item.expirationDate))
    .map((item) => ({
      item,
      exp: getExpirationInfo(item.expirationDate),
    }))
    .sort((a, b) => a.exp.daysRemaining - b.exp.daysRemaining);

  const expiringSoonItems = perishableWithExp.filter(
    ({ exp }) => exp.status === 'urgent' || exp.status === 'soon'
  );
  const expiredItems = perishableWithExp.filter(
    ({ exp }) => exp.status === 'expired'
  );

  const priorityItems = perishableWithExp
    .filter(({ exp }) => exp.daysRemaining <= 7)
    .slice(0, 5);

  const topRecipes = recipeMatches.slice(0, 4);
  const topDiy = diyMatches.slice(0, 3);

  const diyMaterialsCount = pantry.filter(
    (p) => p.category === 'Материалы и DIY'
  ).length;
  const foodItemsCount = pantry.length - diyMaterialsCount;

  return (
    <div className="space-y-8">
      {/* Заголовок */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#16201C] dark:text-[#ECF2EE]">
            Главная панель
          </h1>
          <p className="mt-1 text-sm text-[#52635B] dark:text-[#9CB0A6] max-w-2xl">
            Превращайте то, что уже есть дома, в готовые блюда и полезные самоделки — без лишних покупок и порчи продуктов.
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
            onClick={() => onNavigate('diy')}
            className="px-4 py-2 text-sm font-medium text-[#16201C] dark:text-[#ECF2EE] bg-[#F7FAF7] dark:bg-[#182420] border border-[#D5E0D7] dark:border-[#24342E] rounded-lg hover:bg-[#E5ECE6] dark:hover:bg-[#1E2D28] transition-colors whitespace-nowrap"
          >
            Самоделки
          </button>
          <button
            type="button"
            onClick={onAddProduct}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Добавить в запасы
          </button>
        </div>
      </div>

      {/* 4 карточки статистики */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('inventory')}
          className="text-left p-5 rounded-xl bg-[#F7FAF7] dark:bg-[#121B18] border border-[#D5E0D7] dark:border-[#24342E] hover:border-emerald-500/50 transition-colors group"
        >
          <div className="flex items-center justify-between text-[#52635B] dark:text-[#9CB0A6] text-xs font-medium mb-3">
            <span>Всего в запасах</span>
            <Package
              className="w-4 h-4 text-[#6E7F77] dark:text-[#788D82] group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors"
              aria-hidden="true"
            />
          </div>
          <div className="text-3xl font-semibold text-[#16201C] dark:text-[#ECF2EE] tabular-nums">
            {pantry.length}
          </div>
          <p className="mt-1.5 text-xs text-[#52635B] dark:text-[#9CB0A6] tabular-nums">
            {foodItemsCount} продуктов · {diyMaterialsCount} материалов
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('recipes')}
          className="text-left p-5 rounded-xl bg-emerald-500/10 border border-emerald-600/25 dark:border-emerald-500/30 hover:border-emerald-500/60 transition-colors group"
        >
          <div className="flex items-center justify-between text-emerald-800 dark:text-emerald-300 text-xs font-medium mb-3">
            <span>Готово рецептов</span>
            <ChefHat
              className="w-4 h-4 text-emerald-700 dark:text-emerald-300"
              aria-hidden="true"
            />
          </div>
          <div className="text-3xl font-semibold text-emerald-950 dark:text-emerald-100 tabular-nums">
            {readyRecipes.length}
          </div>
          <p className="mt-1.5 text-xs text-emerald-800/80 dark:text-emerald-300/80 tabular-nums">
            Из {recipeMatches.length} блюд в базе
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('diy')}
          className="text-left p-5 rounded-xl bg-[#F7FAF7] dark:bg-[#121B18] border border-[#D5E0D7] dark:border-[#24342E] hover:border-emerald-500/50 transition-colors group"
        >
          <div className="flex items-center justify-between text-[#52635B] dark:text-[#9CB0A6] text-xs font-medium mb-3">
            <span>Готово самоделок</span>
            <Hammer
              className="w-4 h-4 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
          </div>
          <div className="text-3xl font-semibold text-[#16201C] dark:text-[#ECF2EE] tabular-nums">
            {readyDiy.length}
          </div>
          <p className="mt-1.5 text-xs text-[#52635B] dark:text-[#9CB0A6] tabular-nums">
            Из {diyMatches.length} идей для дома
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('expiration')}
          className="text-left p-5 rounded-xl bg-[#F7FAF7] dark:bg-[#121B18] border border-[#D5E0D7] dark:border-[#24342E] hover:border-amber-500/50 transition-colors group"
        >
          <div className="flex items-center justify-between text-[#52635B] dark:text-[#9CB0A6] text-xs font-medium mb-3">
            <span>Требуют внимания</span>
            <Clock
              className="w-4 h-4 text-amber-600 dark:text-amber-300"
              aria-hidden="true"
            />
          </div>
          <div className="text-3xl font-semibold text-[#16201C] dark:text-[#ECF2EE] tabular-nums">
            {expiringSoonItems.length + expiredItems.length}
          </div>
          <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-300 tabular-nums">
            {expiringSoonItems.length} истекают · {expiredItems.length} просрочено
          </p>
        </button>
      </div>

      {/* Две основные колонки */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Левая колонка: скоро истекают */}
        <section className="lg:col-span-5 flex flex-col rounded-xl bg-[#F7FAF7] dark:bg-[#121B18] border border-[#D5E0D7] dark:border-[#24342E] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#D5E0D7] dark:border-[#24342E]">
            <div>
              <h2 className="text-base font-semibold text-[#16201C] dark:text-[#ECF2EE]">
                Использовать в первую очередь
              </h2>
              <p className="text-xs text-[#52635B] dark:text-[#9CB0A6] mt-0.5">
                Продукты с ближайшим сроком годности
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('expiration')}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:underline whitespace-nowrap"
            >
              Трекер
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 divide-y divide-[#D5E0D7] dark:divide-[#24342E]">
            {priorityItems.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-medium text-[#16201C] dark:text-[#ECF2EE]">
                  Срочных продуктов нет
                </p>
                <p className="text-xs text-[#52635B] dark:text-[#9CB0A6] mt-1">
                  У всех скоропортящихся продуктов запас свежести более 7 дней.
                </p>
              </div>
            ) : (
              priorityItems.map(({ item, exp }) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#EEF2EE]/70 dark:hover:bg-[#182420]/70 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-[#16201C] dark:text-[#ECF2EE] truncate">
                        {item.name}
                      </span>
                      <span className="text-xs text-[#6E7F77] dark:text-[#788D82] tabular-nums shrink-0">
                        · {item.quantity} {item.unit}
                      </span>
                    </div>
                    <div className="mt-1">
                      <StatusLabel info={exp} />
                    </div>
                  </div>
                  {exp.status !== 'expired' ? (
                    <button
                      type="button"
                      onClick={() => onFindRecipesWithIngredient(item.name)}
                      className="px-3 py-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 rounded-lg hover:bg-emerald-500/25 transition-colors whitespace-nowrap shrink-0"
                    >
                      Рецепты
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigate('expiration')}
                      className="px-3 py-1.5 text-xs font-medium text-red-700 dark:text-rose-300 bg-red-500/15 border border-red-500/30 rounded-lg hover:bg-red-500/25 transition-colors whitespace-nowrap shrink-0"
                    >
                      Проверить
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </section>

        {/* Правая колонка: лучшие рецепты */}
        <section className="lg:col-span-7 flex flex-col rounded-xl bg-[#F7FAF7] dark:bg-[#121B18] border border-[#D5E0D7] dark:border-[#24342E] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#D5E0D7] dark:border-[#24342E]">
            <div>
              <h2 className="text-base font-semibold text-[#16201C] dark:text-[#ECF2EE]">
                Лучшие рецепты из вашей кладовой
              </h2>
              <p className="text-xs text-[#52635B] dark:text-[#9CB0A6] mt-0.5">
                Отсортированы по совпадению продуктов и приоритету свежести
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('recipes')}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:underline whitespace-nowrap"
            >
              Все {recipeMatches.length} рецептов
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {pantry.length === 0 ? (
            <div className="flex-1 p-8 flex flex-col items-center justify-center text-center">
              <p className="text-sm font-medium text-[#16201C] dark:text-[#ECF2EE]">
                Ваша кладовая пока пуста
              </p>
              <p className="text-xs text-[#52635B] dark:text-[#9CB0A6] mt-1 mb-4 max-w-sm">
                Добавьте продукты и материалы, чтобы WhatCanIDo подобрал блюда и идеи самоделок.
              </p>
              <button
                type="button"
                onClick={onAddProduct}
                className="px-4 py-2 text-xs font-medium text-white bg-emerald-700 dark:bg-emerald-600 rounded-lg hover:bg-emerald-800 dark:hover:bg-emerald-500 transition-colors"
              >
                Добавить первую позицию
              </button>
            </div>
          ) : (
            <div className="flex-1 divide-y divide-[#D5E0D7] dark:divide-[#24342E]">
              {topRecipes.map((match) => (
                <div
                  key={match.recipe.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 hover:bg-[#EEF2EE]/70 dark:hover:bg-[#182420]/70 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs text-[#52635B] dark:text-[#9CB0A6]">
                      <span>{match.recipe.mealType}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {match.recipe.prepMinutes} мин
                      </span>
                      {match.expiringMatchCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-700 dark:text-amber-300 font-medium tabular-nums">
                            Спасает {match.expiringMatchCount} скоро портящ.
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="text-sm font-semibold text-[#16201C] dark:text-[#ECF2EE] mt-1 truncate">
                      {match.recipe.title}
                    </h3>
                    <div className="flex items-center gap-3 mt-2">
                      <div className="w-28 h-1.5 rounded-full bg-[#D5E0D7] dark:bg-[#24342E] overflow-hidden shrink-0">
                        <div
                          className="h-full bg-emerald-600 dark:bg-emerald-400"
                          style={{ width: `${match.matchPercentage}%` }}
                        />
                      </div>
                      <span className="text-xs text-[#52635B] dark:text-[#9CB0A6] tabular-nums">
                        {match.isReadyToCook
                          ? 'Все продукты в наличии'
                          : `${match.matchedIngredients.length}/${match.recipe.ingredients.length} · Не хватает ${match.missingIngredients.length}`}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!match.isReadyToCook && (
                      <button
                        type="button"
                        onClick={() => onOpenMissingForRecipe(match.recipe.id)}
                        className="px-3 py-1.5 text-xs font-medium text-[#16201C] dark:text-[#D5E3DC] bg-transparent border border-[#D5E0D7] dark:border-[#2A3B34] rounded-lg hover:bg-[#E5ECE6] dark:hover:bg-[#1E2D28] transition-colors whitespace-nowrap"
                      >
                        Не хватает ({match.missingIngredients.length})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectRecipe(match)}
                      className="px-3.5 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap"
                    >
                      Открыть рецепт
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Секция самоделок на главной */}
      <section className="rounded-xl bg-[#F7FAF7] dark:bg-[#121B18] border border-[#D5E0D7] dark:border-[#24342E] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#D5E0D7] dark:border-[#24342E]">
          <div>
            <h2 className="text-base font-semibold text-[#16201C] dark:text-[#ECF2EE]">
              Самоделки из подручных средств
            </h2>
            <p className="text-xs text-[#52635B] dark:text-[#9CB0A6] mt-0.5">
              Что полезного можно сделать дома прямо сейчас из имеющихся вещей и материалов
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('diy')}
            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:underline whitespace-nowrap"
          >
            Все {diyMatches.length} идей
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#D5E0D7] dark:divide-[#24342E]">
          {topDiy.map((match) => (
            <div
              key={match.project.id}
              className="p-5 flex flex-col justify-between gap-4 hover:bg-[#EEF2EE]/60 dark:hover:bg-[#182420]/60 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#52635B] dark:text-[#9CB0A6]">
                  <span>{match.project.category}</span>
                  <span className="tabular-nums font-medium text-emerald-700 dark:text-emerald-300">
                    {match.isReadyToMake
                      ? 'Всё есть дома'
                      : `${match.matchPercentage}% совпад.`}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-[#16201C] dark:text-[#ECF2EE] mt-2 leading-snug">
                  {match.project.title}
                </h3>
                <p className="text-xs text-[#52635B] dark:text-[#9CB0A6] mt-1.5 line-clamp-2">
                  {match.project.description}
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                <span className="text-xs text-[#6E7F77] dark:text-[#788D82] tabular-nums">
                  {match.matchedMaterials.length}/{match.project.materials.length} мат. · {match.project.durationMinutes} мин
                </span>
                <button
                  type="button"
                  onClick={() => onSelectDiy(match)}
                  className="px-3 py-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 rounded-lg hover:bg-emerald-500/25 transition-colors whitespace-nowrap"
                >
                  Инструкция
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Распределение по категориям */}
      <section className="rounded-xl bg-[#F7FAF7] dark:bg-[#121B18] border border-[#D5E0D7] dark:border-[#24342E] p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-[#16201C] dark:text-[#ECF2EE]">
            Состав запасов по категориям
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('inventory')}
            className="text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:underline whitespace-nowrap"
          >
            Управлять кладовой
          </button>
        </div>

        {pantry.length === 0 ? (
          <p className="text-xs text-[#52635B] dark:text-[#9CB0A6]">
            В кладовой пока нет распределённых позиций.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4">
            {CATEGORIES.map((category) => {
              const count = pantry.filter((p) => p.category === category).length;
              const pct =
                pantry.length > 0 ? Math.round((count / pantry.length) * 100) : 0;
              return (
                <div key={category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#52635B] dark:text-[#9CB0A6] truncate pr-2">
                      {category}
                    </span>
                    <span className="font-mono font-medium text-[#16201C] dark:text-[#ECF2EE] tabular-nums">
                      {count}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#D5E0D7] dark:bg-[#24342E] overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
