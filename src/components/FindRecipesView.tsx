import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Search,
  ShoppingBasket,
  Users,
  X,
} from 'lucide-react';
import { MealType, RecipeMatchResult } from '../types';
import { normalizeIngredientName } from '../utils/pantryUtils';

interface FindRecipesViewProps {
  recipeMatches: RecipeMatchResult[];
  ingredientFilter: string | null;
  onClearIngredientFilter: () => void;
  onSelectRecipe: (match: RecipeMatchResult) => void;
  onOpenMissingForRecipe: (recipeId: string) => void;
}

type ReadinessFilter = 'all' | 'ready' | 'almost' | 'expiring';

export function FindRecipesView({
  recipeMatches,
  ingredientFilter,
  onClearIngredientFilter,
  onSelectRecipe,
  onOpenMissingForRecipe,
}: FindRecipesViewProps) {
  const [search, setSearch] = useState('');
  const [readiness, setReadiness] = useState<ReadinessFilter>('all');
  const [mealFilter, setMealFilter] = useState<'Все' | MealType>('Все');

  const filteredRecipes = useMemo(() => {
    const query = search.trim().toLowerCase();
    const normFilter = ingredientFilter
      ? normalizeIngredientName(ingredientFilter)
      : null;

    return recipeMatches.filter((match) => {
      const { recipe, isReadyToCook, missingIngredients, expiringMatchCount } =
        match;

      if (readiness === 'ready' && !isReadyToCook) return false;
      if (
        readiness === 'almost' &&
        (isReadyToCook || missingIngredients.length > 2)
      ) {
        return false;
      }
      if (readiness === 'expiring' && expiringMatchCount === 0) return false;

      if (mealFilter !== 'Все' && recipe.mealType !== mealFilter) return false;

      if (normFilter) {
        const usesFilteredIngredient = recipe.ingredients.some((ing) => {
          const normIng = normalizeIngredientName(ing.name);
          if (normIng.includes(normFilter) || normFilter.includes(normIng)) {
            return true;
          }
          return ing.matchKeys.some((k) => {
            const nk = normalizeIngredientName(k);
            return nk.includes(normFilter) || normFilter.includes(nk);
          });
        });
        if (!usesFilteredIngredient) return false;
      }

      if (query) {
        const matchesTitle = recipe.title.toLowerCase().includes(query);
        const matchesDesc = recipe.description.toLowerCase().includes(query);
        const matchesIng = recipe.ingredients.some((ing) =>
          ing.name.toLowerCase().includes(query)
        );
        if (!matchesTitle && !matchesDesc && !matchesIng) return false;
      }

      return true;
    });
  }, [recipeMatches, search, readiness, mealFilter, ingredientFilter]);

  const readyCount = recipeMatches.filter((r) => r.isReadyToCook).length;
  const almostCount = recipeMatches.filter(
    (r) => !r.isReadyToCook && r.missingIngredients.length <= 2
  ).length;
  const expiringCount = recipeMatches.filter(
    (r) => r.expiringMatchCount > 0
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#16201C] dark:text-[#ECF2EE]">
            Подбор рецептов
          </h1>
          <p className="mt-1 text-sm text-[#52635B] dark:text-[#9CB0A6]">
            Блюда автоматически ранжируются по наличию ингредиентов в вашей домашней кладовой.
          </p>
        </div>

        <div className="text-sm text-[#52635B] dark:text-[#9CB0A6] tabular-nums">
          <span className="font-semibold text-emerald-700 dark:text-emerald-300">
            {readyCount}
          </span>{' '}
          готовы к приготовлению ·{' '}
          <span className="font-medium text-[#16201C] dark:text-[#ECF2EE]">
            {recipeMatches.length}
          </span>{' '}
          всего
        </div>
      </div>

      {ingredientFilter && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-sm text-emerald-950 dark:text-emerald-100">
          <span>
            Показаны рецепты с ингредиентом{' '}
            <strong className="font-semibold">{ingredientFilter}</strong>
          </span>
          <button
            type="button"
            onClick={onClearIngredientFilter}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-800 dark:text-emerald-200 bg-[#F7FAF7] dark:bg-[#182420] border border-emerald-500/30 rounded-md hover:bg-emerald-500/20 transition-colors whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            Сбросить фильтр
          </button>
        </div>
      )}

      {/* Панель фильтров */}
      <div className="rounded-xl bg-[#F7FAF7] dark:bg-[#121B18] border border-[#D5E0D7] dark:border-[#24342E] p-4 space-y-4">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#6E7F77] dark:text-[#788D82] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск рецептов или ингредиентов (например: шпинат, паста)..."
              aria-label="Поиск рецептов"
              className="w-full pl-10 pr-4 py-2 text-sm rounded-lg border border-[#D5E0D7] dark:border-[#2A3B34] bg-[#EEF2EE] dark:bg-[#0E1613] text-[#16201C] dark:text-[#ECF2EE] placeholder:text-[#6E7F77] dark:placeholder:text-[#687B72] focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#E5ECE6] dark:bg-[#182420] rounded-lg overflow-x-auto">
            {(
              [
                { id: 'all', label: `Все (${recipeMatches.length})` },
                { id: 'ready', label: `Готовые (${readyCount})` },
                { id: 'almost', label: `Почти готовые (${almostCount})` },
                { id: 'expiring', label: `Из истекающих (${expiringCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setReadiness(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  readiness === tab.id
                    ? 'bg-[#F7FAF7] dark:bg-[#24342E] text-[#16201C] dark:text-[#ECF2EE] shadow-sm'
                    : 'text-[#52635B] dark:text-[#9CB0A6] hover:text-[#16201C] dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {(['Все', 'Завтрак', 'Обед', 'Ужин', 'Перекус'] as const).map(
            (meal) => (
              <button
                key={meal}
                type="button"
                onClick={() => setMealFilter(meal)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  mealFilter === meal
                    ? 'bg-emerald-700 dark:bg-emerald-600 text-white'
                    : 'bg-[#E5ECE6] dark:bg-[#182420] text-[#52635B] dark:text-[#9CB0A6] hover:text-[#16201C] dark:hover:text-white'
                }`}
              >
                {meal === 'Все' ? 'Все приёмы пищи' : meal}
              </button>
            )
          )}
        </div>
      </div>

      {/* Сетка рецептов */}
      {filteredRecipes.length === 0 ? (
        <div className="rounded-xl bg-[#F7FAF7] dark:bg-[#121B18] border border-[#D5E0D7] dark:border-[#24342E] p-12 text-center">
          <h2 className="text-base font-semibold text-[#16201C] dark:text-[#ECF2EE]">
            Подходящие рецепты не найдены
          </h2>
          <p className="mt-1 text-sm text-[#52635B] dark:text-[#9CB0A6]">
            Попробуйте изменить запрос или сбросить фильтры.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setReadiness('all');
              setMealFilter('Все');
              onClearIngredientFilter();
            }}
            className="mt-4 px-4 py-2 text-xs font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 rounded-lg hover:bg-emerald-500/25 transition-colors"
          >
            Сбросить все фильтры
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredRecipes.map((match) => {
            const {
              recipe,
              matchedIngredients,
              missingIngredients,
              matchPercentage,
              isReadyToCook,
              expiringMatchCount,
            } = match;

            return (
              <article
                key={recipe.id}
                className="flex flex-col justify-between rounded-xl bg-[#F7FAF7] dark:bg-[#121B18] border border-[#D5E0D7] dark:border-[#24342E] p-5 hover:border-emerald-500/50 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#52635B] dark:text-[#9CB0A6]">
                    <div className="flex items-center gap-1.5">
                      <span>{recipe.mealType}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        {recipe.prepMinutes} мин
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Users className="w-3.5 h-3.5" aria-hidden="true" />
                        {recipe.servings}
                      </span>
                    </div>

                    {isReadyToCook ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Готово
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-[#52635B] dark:text-[#9CB0A6] tabular-nums whitespace-nowrap">
                        {matchPercentage}% совпад.
                      </span>
                    )}
                  </div>

                  <h2 className="mt-2.5 text-lg font-semibold text-[#16201C] dark:text-[#ECF2EE] leading-snug">
                    {recipe.title}
                  </h2>

                  <p className="mt-1.5 text-sm text-[#52635B] dark:text-[#9CB0A6] line-clamp-2 leading-relaxed">
                    {recipe.description}
                  </p>

                  <div className="mt-4 space-y-2">
                    <div className="h-1.5 w-full rounded-full bg-[#D5E0D7] dark:bg-[#24342E] overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-300"
                        style={{ width: `${matchPercentage}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#52635B] dark:text-[#9CB0A6] tabular-nums">
                      <span>
                        Есть {matchedIngredients.length} из {recipe.ingredients.length}
                      </span>
                      {expiringMatchCount > 0 && (
                        <span className="font-medium text-amber-700 dark:text-amber-300">
                          Спасает {expiringMatchCount} скоро порт.
                        </span>
                      )}
                    </div>
                  </div>

                  {missingIngredients.length > 0 && (
                    <p className="mt-3 text-xs text-[#52635B] dark:text-[#9CB0A6] leading-relaxed">
                      <span className="font-medium text-[#16201C] dark:text-[#D5E3DC]">
                        Не хватает:{' '}
                      </span>
                      {missingIngredients.map((m) => m.name).join(', ')}
                    </p>
                  )}
                </div>

                <div className="mt-5 pt-4 border-t border-[#D5E0D7] dark:border-[#24342E] flex items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => onSelectRecipe(match)}
                    className="flex-1 px-3.5 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Открыть рецепт
                  </button>

                  {missingIngredients.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onOpenMissingForRecipe(recipe.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#16201C] dark:text-[#D5E3DC] bg-transparent border border-[#D5E0D7] dark:border-[#2A3B34] rounded-lg hover:bg-[#E5ECE6] dark:hover:bg-[#182420] transition-colors whitespace-nowrap"
                    >
                      <ShoppingBasket className="w-3.5 h-3.5" aria-hidden="true" />
                      Докупить ({missingIngredients.length})
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
