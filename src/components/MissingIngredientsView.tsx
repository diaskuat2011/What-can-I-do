import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ClipboardCopy,
  FileDown,
  Plus,
  ShoppingBasket,
} from 'lucide-react';
import { RecipeIngredient, RecipeMatchResult } from '../types';
import { downloadMissingListPdf } from '../utils/pdfExport';

interface MissingIngredientsViewProps {
  recipeMatches: RecipeMatchResult[];
  selectedRecipeId: string | null;
  onSelectRecipeId: (id: string) => void;
  onAddMissingToPantry: (ingredient: RecipeIngredient) => void;
  onOpenRecipeDetail: (match: RecipeMatchResult) => void;
}

export function MissingIngredientsView({
  recipeMatches,
  selectedRecipeId,
  onSelectRecipeId,
  onAddMissingToPantry,
  onOpenRecipeDetail,
}: MissingIngredientsViewProps) {
  const [checkedNames, setCheckedNames] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);

  const incompleteRecipes = recipeMatches.filter(
    (m) => m.missingIngredients.length > 0
  );

  const activeMatch =
    recipeMatches.find((m) => m.recipe.id === selectedRecipeId) ??
    incompleteRecipes[0] ??
    recipeMatches[0] ??
    null;

  useEffect(() => {
    setCopied(false);
  }, [activeMatch?.recipe.id]);

  const toggleChecked = (ingredientName: string) => {
    setCheckedNames((prev) => ({
      ...prev,
      [ingredientName]: !prev[ingredientName],
    }));
  };

  const handleCopyList = async () => {
    if (!activeMatch || activeMatch.missingIngredients.length === 0) return;
    const text = [
      `Список покупок для блюда «${activeMatch.recipe.title}»:`,
      ...activeMatch.missingIngredients.map(
        (ing) => `- ${ing.name} (${ing.amount})`
      ),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Игнорируем ошибку доступа к буферу обмена
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#16201C] dark:text-[#ECF2EE]">
            Недостающие ингредиенты
          </h1>
          <p className="mt-1 text-sm text-[#52635B] dark:text-[#9CB0A6]">
            Выберите блюдо, чтобы увидеть, каких продуктов не хватает дома, и сразу добавить покупки в кладовую.
          </p>
        </div>

        <div className="text-sm text-[#52635B] dark:text-[#9CB0A6] tabular-nums">
          <span className="font-semibold text-[#16201C] dark:text-[#ECF2EE]">
            {incompleteRecipes.length}
          </span>{' '}
          рецептов требуют докупки
        </div>
      </div>

      {!activeMatch ? (
        <div className="rounded-xl bg-[#F7FAF7] dark:bg-[#121B18] border border-[#D5E0D7] dark:border-[#24342E] p-12 text-center">
          <p className="text-sm text-[#52635B] dark:text-[#9CB0A6]">
            Рецепты отсутствуют.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Список блюд слева */}
          <aside className="lg:col-span-5 rounded-xl bg-[#F7FAF7] dark:bg-[#121B18] border border-[#D5E0D7] dark:border-[#24342E] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#D5E0D7] dark:border-[#24342E] bg-[#E5ECE6]/60 dark:bg-[#182420]">
              <h2 className="text-xs font-semibold text-[#52635B] dark:text-[#9CB0A6]">
                Выберите блюдо ({recipeMatches.length})
              </h2>
            </div>

            <div className="divide-y divide-[#D5E0D7] dark:divide-[#24342E] max-h-[540px] overflow-y-auto">
              {recipeMatches.map((match) => {
                const isSelected = match.recipe.id === activeMatch.recipe.id;
                const missingCount = match.missingIngredients.length;

                return (
                  <button
                    key={match.recipe.id}
                    type="button"
                    onClick={() => onSelectRecipeId(match.recipe.id)}
                    className={`w-full text-left px-5 py-3.5 transition-colors flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-emerald-500/15'
                        : 'hover:bg-[#EEF2EE]/70 dark:hover:bg-[#182420]/70'
                    }`}
                  >
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium truncate ${
                          isSelected
                            ? 'text-emerald-950 dark:text-emerald-200'
                            : 'text-[#16201C] dark:text-[#ECF2EE]'
                        }`}
                      >
                        {match.recipe.title}
                      </p>
                      <p className="text-xs text-[#52635B] dark:text-[#9CB0A6] mt-0.5 tabular-nums">
                        {match.recipe.mealType} · {match.matchedIngredients.length}/
                        {match.recipe.ingredients.length} готово
                      </p>
                    </div>

                    {missingCount === 0 ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-300 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Готово
                      </span>
                    ) : (
                      <span
                        className={`text-xs font-medium tabular-nums shrink-0 ${
                          isSelected
                            ? 'text-emerald-800 dark:text-emerald-300'
                            : 'text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        не хв. {missingCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Правая панель недостающих продуктов */}
          <section className="lg:col-span-7 rounded-xl bg-[#F7FAF7] dark:bg-[#121B18] border border-[#D5E0D7] dark:border-[#24342E] overflow-hidden">
            <div className="px-6 py-5 border-b border-[#D5E0D7] dark:border-[#24342E] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs text-[#52635B] dark:text-[#9CB0A6] tabular-nums">
                  {activeMatch.recipe.mealType} · {activeMatch.recipe.prepMinutes} мин ·{' '}
                  {activeMatch.matchPercentage}% совпадение
                </p>
                <h2 className="text-xl font-semibold text-[#16201C] dark:text-[#ECF2EE] mt-1">
                  {activeMatch.recipe.title}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => downloadMissingListPdf(activeMatch)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#16201C] dark:text-[#D5E3DC] bg-transparent border border-[#D5E0D7] dark:border-[#2A3B34] rounded-lg hover:bg-[#E5ECE6] dark:hover:bg-[#182420] transition-colors whitespace-nowrap"
                >
                  <FileDown className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                  Скачать PDF
                </button>
                {activeMatch.missingIngredients.length > 0 && (
                  <button
                    type="button"
                    onClick={handleCopyList}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#16201C] dark:text-[#D5E3DC] bg-transparent border border-[#D5E0D7] dark:border-[#2A3B34] rounded-lg hover:bg-[#E5ECE6] dark:hover:bg-[#182420] transition-colors whitespace-nowrap"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300" aria-hidden="true" />
                        Скопировано
                      </>
                    ) : (
                      <>
                        <ClipboardCopy className="w-3.5 h-3.5" aria-hidden="true" />
                        Копировать список
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenRecipeDetail(activeMatch)}
                  className="px-3.5 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap"
                >
                  Открыть рецепт
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {activeMatch.missingIngredients.length === 0 ? (
                <div className="p-6 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center">
                  <CheckCircle2
                    className="w-8 h-8 text-emerald-700 dark:text-emerald-300 mx-auto mb-2"
                    aria-hidden="true"
                  />
                  <h3 className="text-base font-semibold text-emerald-950 dark:text-emerald-100">
                    Все продукты есть дома!
                  </h3>
                  <p className="text-sm text-emerald-800 dark:text-emerald-300 mt-1">
                    Для приготовления «{activeMatch.recipe.title}» ничего докупать не нужно.
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenRecipeDetail(activeMatch)}
                    className="mt-4 px-4 py-2 text-xs font-medium text-white bg-emerald-700 dark:bg-emerald-600 rounded-lg hover:bg-emerald-800 dark:hover:bg-emerald-500 transition-colors"
                  >
                    Смотреть шаги приготовления
                  </button>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-[#16201C] dark:text-[#ECF2EE] flex items-center gap-2">
                      <ShoppingBasket
                        className="w-4 h-4 text-amber-600 dark:text-amber-300"
                        aria-hidden="true"
                      />
                      Нужно докупить ({activeMatch.missingIngredients.length})
                    </h3>
                    <span className="text-xs text-[#52635B] dark:text-[#9CB0A6]">
                      Нажмите «В кладовую» после покупки
                    </span>
                  </div>

                  <ul className="divide-y divide-[#D5E0D7] dark:divide-[#24342E] border border-[#D5E0D7] dark:border-[#24342E] rounded-xl overflow-hidden">
                    {activeMatch.missingIngredients.map((ing) => {
                      const isChecked = Boolean(checkedNames[ing.name]);
                      return (
                        <li
                          key={ing.name}
                          className="flex items-center justify-between gap-3 px-4 py-3 bg-[#F7FAF7] dark:bg-[#141F1B] hover:bg-[#EEF2EE]/70 dark:hover:bg-[#182420] transition-colors"
                        >
                          <label className="flex items-center gap-3 min-w-0 cursor-pointer flex-1">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleChecked(ing.name)}
                              className="w-4 h-4 rounded border-[#D5E0D7] dark:border-[#2A3B34] text-emerald-600 focus:ring-emerald-500"
                            />
                            <div className="min-w-0">
                              <p
                                className={`text-sm font-medium truncate ${
                                  isChecked
                                    ? 'line-through text-[#6E7F77] dark:text-[#788D82]'
                                    : 'text-[#16201C] dark:text-[#ECF2EE]'
                                }`}
                              >
                                {ing.name}
                              </p>
                              <p className="text-xs text-[#52635B] dark:text-[#9CB0A6] tabular-nums">
                                Требуется: {ing.amount} · {ing.defaultCategory}
                              </p>
                            </div>
                          </label>

                          <button
                            type="button"
                            onClick={() => onAddMissingToPantry(ing)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 rounded-lg hover:bg-emerald-500/25 transition-colors whitespace-nowrap shrink-0"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            В кладовую
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {/* Уже есть дома */}
              {activeMatch.matchedIngredients.length > 0 && (
                <div className="pt-4 border-t border-[#D5E0D7] dark:border-[#24342E]">
                  <h3 className="text-xs font-semibold text-[#52635B] dark:text-[#9CB0A6] mb-3">
                    Уже есть в кладовой ({activeMatch.matchedIngredients.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeMatch.matchedIngredients.map(
                      ({ ingredient, pantryItem, expiringSoon }) => (
                        <div
                          key={ingredient.name}
                          className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-[#E5ECE6]/60 dark:bg-[#182420] border border-[#D5E0D7] dark:border-[#24342E] text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <CheckCircle2
                              className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                              aria-hidden="true"
                            />
                            <span className="font-medium text-[#16201C] dark:text-[#ECF2EE] truncate">
                              {ingredient.name}
                            </span>
                          </div>
                          <span className="text-[#52635B] dark:text-[#9CB0A6] tabular-nums shrink-0">
                            {pantryItem.quantity} {pantryItem.unit}
                            {expiringSoon ? ' · Скоро' : ''}
                          </span>
                        </div>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
