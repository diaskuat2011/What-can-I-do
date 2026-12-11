import { useEffect } from 'react';
import {
  CheckCircle2,
  Clock,
  FileDown,
  Plus,
  ShoppingBasket,
  Users,
  X,
} from 'lucide-react';
import { RecipeIngredient, RecipeMatchResult } from '../types';
import { downloadRecipePdf } from '../utils/pdfExport';

interface RecipeDetailModalProps {
  match: RecipeMatchResult | null;
  onClose: () => void;
  onAddMissingToPantry: (ingredient: RecipeIngredient) => void;
  onOpenMissingView: (recipeId: string) => void;
}

export function RecipeDetailModal({
  match,
  onClose,
  onAddMissingToPantry,
  onOpenMissingView,
}: RecipeDetailModalProps) {
  useEffect(() => {
    if (!match) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [match, onClose]);

  if (!match) return null;

  const { recipe, matchedIngredients, missingIngredients, matchPercentage, isReadyToCook } =
    match;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl bg-[#F7FAF7] dark:bg-[#121B18] border border-[#D5E0D7] dark:border-[#24342E] shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#D5E0D7] dark:border-[#24342E]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-[#52635B] dark:text-[#9CB0A6] mb-1.5">
              <span>{recipe.mealType}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                {recipe.prepMinutes} мин
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                {recipe.servings} порц.
              </span>
            </div>
            <h2
              id="recipe-detail-title"
              className="text-xl font-semibold text-[#16201C] dark:text-[#ECF2EE]"
            >
              {recipe.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 -mr-2 rounded-lg text-[#6E7F77] dark:text-[#9CB0A6] hover:text-[#16201C] dark:hover:text-white hover:bg-[#E5ECE6] dark:hover:bg-[#1C2A25] transition-colors shrink-0"
            aria-label="Закрыть рецепт"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          <p className="text-sm text-[#52635B] dark:text-[#B4C4BC] leading-relaxed">
            {recipe.description}
          </p>

          <div className="p-4 rounded-lg bg-[#E5ECE6] dark:bg-[#182420] border border-[#D5E0D7] dark:border-[#24342E]">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="font-medium text-[#16201C] dark:text-[#ECF2EE]">
                Совместимость с кладовой
              </span>
              <span
                className={`font-semibold tabular-nums ${
                  isReadyToCook
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-[#52635B] dark:text-[#9CB0A6]'
                }`}
              >
                {matchedIngredients.length} из {recipe.ingredients.length} ({matchPercentage}%)
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#D5E0D7] dark:bg-[#24342E] overflow-hidden">
              <div
                className="h-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-300"
                style={{ width: `${matchPercentage}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-sm font-semibold text-[#16201C] dark:text-[#ECF2EE] mb-3">
                Ингредиенты ({recipe.ingredients.length})
              </h3>
              <ul className="divide-y divide-[#D5E0D7] dark:divide-[#24342E] border border-[#D5E0D7] dark:border-[#24342E] rounded-lg overflow-hidden">
                {matchedIngredients.map(({ ingredient, pantryItem, expiringSoon }) => (
                  <li
                    key={ingredient.name}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-[#F7FAF7] dark:bg-[#141F1B] text-sm"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CheckCircle2
                        className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="font-medium text-[#16201C] dark:text-[#ECF2EE] truncate">
                          {ingredient.name}
                        </p>
                        <p className="text-xs text-[#52635B] dark:text-[#9CB0A6] truncate">
                          Есть дома: {pantryItem.name}
                          {expiringSoon ? ' · Скоро истекает' : ''}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-mono text-[#52635B] dark:text-[#9CB0A6] tabular-nums shrink-0">
                      {ingredient.amount}
                    </span>
                  </li>
                ))}

                {missingIngredients.map((ingredient) => (
                  <li
                    key={ingredient.name}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-amber-500/10 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[#16201C] dark:text-[#ECF2EE] truncate">
                        {ingredient.name}
                      </p>
                      <p className="text-xs text-amber-700 dark:text-amber-300">
                        Нет дома · Нужно {ingredient.amount}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAddMissingToPantry(ingredient)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 rounded-md hover:bg-emerald-500/25 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      В кладовую
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#16201C] dark:text-[#ECF2EE] mb-3">
                Шаги приготовления
              </h3>
              <ol className="space-y-3">
                {recipe.steps.map((step, index) => (
                  <li
                    key={index}
                    className="flex gap-3 text-sm text-[#35443D] dark:text-[#C4D3CB] leading-relaxed"
                  >
                    <span className="w-6 h-6 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                      {index + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-[#D5E0D7] dark:border-[#24342E] bg-[#EEF2EE] dark:bg-[#0E1613]">
          {missingIngredients.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenMissingView(recipe.id);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-emerald-800 dark:text-emerald-300 bg-[#F7FAF7] dark:bg-[#182420] border border-emerald-600/30 rounded-lg hover:bg-emerald-500/15 transition-colors whitespace-nowrap"
            >
              <ShoppingBasket className="w-4 h-4" aria-hidden="true" />
              Недостающие ингредиенты ({missingIngredients.length})
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              Все ингредиенты для приготовления есть дома
            </span>
          )}

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={() => downloadRecipePdf(match)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#16201C] dark:text-[#ECF2EE] bg-[#F7FAF7] dark:bg-[#182420] border border-[#D5E0D7] dark:border-[#24342E] rounded-lg hover:bg-[#E5ECE6] dark:hover:bg-[#1E2D28] transition-colors whitespace-nowrap"
            >
              <FileDown className="w-4 h-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              Скачать PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap"
            >
              Готово
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
