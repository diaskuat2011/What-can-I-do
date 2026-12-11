import { useEffect, useMemo, useState } from 'react';
import {
  ChefHat,
  Clock,
  Hammer,
  LayoutDashboard,
  Leaf,
  Menu,
  Moon,
  Package,
  Plus,
  ShoppingBasket,
  Sun,
  X,
} from 'lucide-react';
import { createDemoPantryItems, RECIPES } from './data/initialData';
import { DIY_PROJECTS } from './data/diyData';
import {
  AppSection,
  DiyMaterial,
  DiyMatchResult,
  PantryItem,
  RecipeIngredient,
  RecipeMatchResult,
} from './types';
import {
  evaluateAllDiyProjects,
  evaluateAllRecipes,
  getExpirationInfo,
  getRelativeDateString,
} from './utils/pantryUtils';
import { DashboardView } from './components/DashboardView';
import { InventoryView } from './components/InventoryView';
import { FindRecipesView } from './components/FindRecipesView';
import { DiyView } from './components/DiyView';
import { MissingIngredientsView } from './components/MissingIngredientsView';
import { ExpirationTrackerView } from './components/ExpirationTrackerView';
import { ProductModal } from './components/ProductModal';
import { RecipeDetailModal } from './components/RecipeDetailModal';
import { DiyDetailModal } from './components/DiyDetailModal';

const STORAGE_KEY = 'whatcanido_pantry_ru_v2';
const THEME_STORAGE_KEY = 'whatcanido_theme_v1';

type ThemeMode = 'dark' | 'light';

function loadInitialPantry(): PantryItem[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Игнорируем ошибку чтения и используем демонстрационный набор
  }
  return createDemoPantryItems();
}

function loadInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // По умолчанию тёмная тема без бликов
  }
  return 'dark';
}

export default function App() {
  const [pantry, setPantry] = useState<PantryItem[]>(loadInitialPantry);
  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);
  const [activeSection, setActiveSection] = useState<AppSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [recipeIngredientFilter, setRecipeIngredientFilter] = useState<string | null>(
    null
  );
  const [missingRecipeId, setMissingRecipeId] = useState<string | null>(null);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [productModalMode, setProductModalMode] = useState<'food' | 'diy'>('food');
  const [editingItem, setEditingItem] = useState<PantryItem | null>(null);
  const [selectedRecipeIdForModal, setSelectedRecipeIdForModal] = useState<
    string | null
  >(null);
  const [selectedDiyIdForModal, setSelectedDiyIdForModal] = useState<
    string | null
  >(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Игнорируем ошибку записи темы
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(pantry));
    } catch {
      // Игнорируем ошибку записи в localStorage
    }
  }, [pantry]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 2600);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const recipeMatches = useMemo(
    () => evaluateAllRecipes(RECIPES, pantry),
    [pantry]
  );

  const diyMatches = useMemo(
    () => evaluateAllDiyProjects(DIY_PROJECTS, pantry),
    [pantry]
  );

  const selectedRecipeMatch: RecipeMatchResult | null = useMemo(() => {
    if (!selectedRecipeIdForModal) return null;
    return (
      recipeMatches.find((m) => m.recipe.id === selectedRecipeIdForModal) ?? null
    );
  }, [recipeMatches, selectedRecipeIdForModal]);

  const selectedDiyMatch: DiyMatchResult | null = useMemo(() => {
    if (!selectedDiyIdForModal) return null;
    return (
      diyMatches.find((m) => m.project.id === selectedDiyIdForModal) ?? null
    );
  }, [diyMatches, selectedDiyIdForModal]);

  const readyRecipesCount = recipeMatches.filter((r) => r.isReadyToCook).length;
  const readyDiyCount = diyMatches.filter((d) => d.isReadyToMake).length;
  const expiringAlertCount = pantry.filter((item) => {
    if (!item.expirationDate) return false;
    const status = getExpirationInfo(item.expirationDate).status;
    return status === 'expired' || status === 'urgent' || status === 'soon';
  }).length;
  const incompleteRecipesCount = recipeMatches.filter(
    (r) => r.missingIngredients.length > 0
  ).length;

  const handleOpenAddModal = (mode: 'food' | 'diy' = 'food') => {
    setEditingItem(null);
    setProductModalMode(mode);
    setProductModalOpen(true);
  };

  const handleOpenEditModal = (item: PantryItem) => {
    setEditingItem(item);
    setProductModalMode(item.category === 'Материалы и DIY' ? 'diy' : 'food');
    setProductModalOpen(true);
  };

  const handleSaveProduct = (
    data: Omit<PantryItem, 'id' | 'addedAt'>,
    existingId?: string
  ) => {
    if (existingId) {
      setPantry((prev) =>
        prev.map((item) =>
          item.id === existingId ? { ...item, ...data } : item
        )
      );
      showToast(`Обновлено: ${data.name}`);
    } else {
      const newItem: PantryItem = {
        ...data,
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        addedAt: new Date().toISOString(),
      };
      setPantry((prev) => [newItem, ...prev]);
      showToast(`Добавлено в запасы: ${data.name}`);
    }
  };

  const handleDeleteProduct = (id: string) => {
    const target = pantry.find((p) => p.id === id);
    setPantry((prev) => prev.filter((item) => item.id !== id));
    if (target) {
      showToast(`Удалено: ${target.name}`);
    }
  };

  const handleAdjustQuantity = (id: string, delta: number) => {
    setPantry((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextQty = Math.max(
          0,
          Math.round((item.quantity + delta) * 100) / 100
        );
        return { ...item, quantity: nextQty };
      })
    );
  };

  const handleAddMissingToPantry = (ingredient: RecipeIngredient) => {
    const newItem: PantryItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: ingredient.name,
      quantity: ingredient.defaultQuantity,
      unit: ingredient.defaultUnit,
      category: ingredient.defaultCategory,
      expirationDate: getRelativeDateString(ingredient.defaultShelfDays),
      addedAt: new Date().toISOString(),
    };
    setPantry((prev) => [newItem, ...prev]);
    showToast(`Добавлено в кладовую: ${ingredient.name}`);
  };

  const handleAddMissingDiyMaterial = (material: DiyMaterial) => {
    const newItem: PantryItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: material.name,
      quantity: material.defaultQuantity,
      unit: material.defaultUnit,
      category: material.defaultCategory,
      expirationDate:
        material.defaultShelfDays > 0
          ? getRelativeDateString(material.defaultShelfDays)
          : '',
      addedAt: new Date().toISOString(),
    };
    setPantry((prev) => [newItem, ...prev]);
    showToast(`Добавлено в запасы: ${material.name}`);
  };

  const handleResetDemoData = () => {
    const freshDemo = createDemoPantryItems();
    setPantry(freshDemo);
    showToast('Восстановлен демонстрационный набор продуктов и материалов');
  };

  const handleFindRecipesWithIngredient = (ingredientName: string) => {
    setRecipeIngredientFilter(ingredientName);
    setActiveSection('recipes');
    setMobileMenuOpen(false);
  };

  const handleOpenMissingForRecipe = (recipeId: string) => {
    setMissingRecipeId(recipeId);
    setActiveSection('missing');
    setMobileMenuOpen(false);
  };

  const navItems: {
    id: AppSection;
    label: string;
    icon: typeof LayoutDashboard;
    count?: number;
  }[] = [
    { id: 'dashboard', label: 'Главная панель', icon: LayoutDashboard },
    {
      id: 'inventory',
      label: 'Домашняя кладовая',
      icon: Package,
      count: pantry.length,
    },
    {
      id: 'recipes',
      label: 'Подбор рецептов',
      icon: ChefHat,
      count: readyRecipesCount,
    },
    {
      id: 'diy',
      label: 'Самоделки',
      icon: Hammer,
      count: readyDiyCount,
    },
    {
      id: 'missing',
      label: 'Недостающие продукты',
      icon: ShoppingBasket,
      count: incompleteRecipesCount,
    },
    {
      id: 'expiration',
      label: 'Сроки годности',
      icon: Clock,
      count: expiringAlertCount,
    },
  ];

  const currentNavLabel =
    navItems.find((n) => n.id === activeSection)?.label ?? 'Главная панель';

  const navigateTo = (section: AppSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <div className="min-h-screen bg-[#EEF2EE] dark:bg-[#0B110F] text-[#16201C] dark:text-[#ECF2EE] flex">
      {/* Боковая панель для компьютеров */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-[#F7FAF7] dark:bg-[#121B18] border-r border-[#D5E0D7] dark:border-[#24342E] sticky top-0 h-screen">
        <div className="h-16 px-6 flex items-center gap-2.5 border-b border-[#D5E0D7] dark:border-[#24342E]">
          <span className="w-8 h-8 rounded-lg bg-emerald-700 dark:bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <Leaf className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-[#16201C] dark:text-[#ECF2EE] whitespace-nowrap">
            WhatCanIDo
          </span>
        </div>

        <nav className="flex-1 p-4 space-y-1" aria-label="Основная навигация">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-950 dark:text-emerald-200'
                    : 'text-[#52635B] dark:text-[#9CB0A6] hover:bg-[#E5ECE6] dark:hover:bg-[#182420] hover:text-[#16201C] dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-[#6E7F77] dark:text-[#788D82]'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      active
                        ? 'text-emerald-800 dark:text-emerald-300 font-semibold'
                        : 'text-[#6E7F77] dark:text-[#788D82]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 space-y-3 border-t border-[#D5E0D7] dark:border-[#24342E]">
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center justify-between px-3.5 py-2 rounded-lg text-xs font-medium text-[#52635B] dark:text-[#9CB0A6] bg-[#E5ECE6]/80 dark:bg-[#182420] hover:text-[#16201C] dark:hover:text-white border border-[#D5E0D7] dark:border-[#24342E]"
          >
            <span className="flex items-center gap-2">
              {theme === 'dark' ? (
                <Moon className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
              )}
              <span>{theme === 'dark' ? 'Тёмная тема' : 'Мягкая светлая'}</span>
            </span>
            <span className="text-[11px] opacity-75">Сменить</span>
          </button>

          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
            <p className="text-xs font-semibold text-emerald-950 dark:text-emerald-200">
              Всё в дело
            </p>
            <p className="mt-1 text-xs text-emerald-900/80 dark:text-emerald-300/80 leading-relaxed tabular-nums">
              Блюд: {readyRecipesCount} · Самоделок: {readyDiyCount}
            </p>
          </div>
        </div>
      </aside>

      {/* Основная область */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Верхняя панель */}
        <header className="sticky top-0 z-30 h-16 bg-[#F7FAF7] dark:bg-[#121B18] border-b border-[#D5E0D7] dark:border-[#24342E] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#52635B] dark:text-[#9CB0A6] hover:bg-[#E5ECE6] dark:hover:bg-[#182420] transition-colors"
              aria-label="Открыть меню навигации"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>

            <div className="flex items-center gap-2 lg:hidden">
              <span className="w-7 h-7 rounded-md bg-emerald-700 dark:bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Leaf className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              <span className="font-display text-base font-bold text-[#16201C] dark:text-[#ECF2EE] whitespace-nowrap">
                WhatCanIDo
              </span>
            </div>

            <div className="hidden lg:flex items-center gap-2 text-sm text-[#52635B] dark:text-[#9CB0A6]">
              <span>WhatCanIDo</span>
              <span aria-hidden="true">/</span>
              <span className="font-medium text-[#16201C] dark:text-[#ECF2EE]">
                {currentNavLabel}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              handleOpenAddModal(activeSection === 'diy' ? 'diy' : 'food')
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            {activeSection === 'diy' ? 'Добавить материал' : 'Добавить в запасы'}
          </button>
        </header>

        {/* Мобильное меню */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#F7FAF7] dark:bg-[#121B18] border-b border-[#D5E0D7] dark:border-[#24342E] px-4 py-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-950 dark:text-emerald-200'
                      : 'text-[#52635B] dark:text-[#9CB0A6] hover:bg-[#E5ECE6] dark:hover:bg-[#182420]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`w-4 h-4 ${
                        active
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-[#6E7F77] dark:text-[#788D82]'
                      }`}
                      aria-hidden="true"
                    />
                    {item.label}
                  </span>
                  {typeof item.count === 'number' && (
                    <span className="font-mono text-xs tabular-nums text-[#6E7F77] dark:text-[#788D82]">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}

            <div className="pt-2 mt-2 border-t border-[#D5E0D7] dark:border-[#24342E]">
              <button
                type="button"
                onClick={toggleTheme}
                className="w-full flex items-center justify-between px-3.5 py-2 rounded-lg text-xs font-medium text-[#52635B] dark:text-[#9CB0A6] bg-[#E5ECE6] dark:bg-[#182420]"
              >
                <span className="flex items-center gap-2">
                  {theme === 'dark' ? (
                    <Moon className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Sun className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                  )}
                  {theme === 'dark' ? 'Тёмная тема' : 'Мягкая светлая'}
                </span>
                <span>Сменить</span>
              </button>
            </div>
          </div>
        )}

        {/* Рабочая область */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {activeSection === 'dashboard' && (
            <DashboardView
              pantry={pantry}
              recipeMatches={recipeMatches}
              diyMatches={diyMatches}
              onNavigate={navigateTo}
              onAddProduct={() => handleOpenAddModal('food')}
              onFindRecipesWithIngredient={handleFindRecipesWithIngredient}
              onSelectRecipe={(match) =>
                setSelectedRecipeIdForModal(match.recipe.id)
              }
              onSelectDiy={(match) =>
                setSelectedDiyIdForModal(match.project.id)
              }
              onOpenMissingForRecipe={handleOpenMissingForRecipe}
            />
          )}

          {activeSection === 'inventory' && (
            <InventoryView
              pantry={pantry}
              onAddProduct={() => handleOpenAddModal('food')}
              onEditProduct={handleOpenEditModal}
              onDeleteProduct={handleDeleteProduct}
              onAdjustQuantity={handleAdjustQuantity}
              onFindRecipesWithIngredient={handleFindRecipesWithIngredient}
              onOpenDiySection={() => navigateTo('diy')}
              onResetDemoData={handleResetDemoData}
            />
          )}

          {activeSection === 'recipes' && (
            <FindRecipesView
              recipeMatches={recipeMatches}
              ingredientFilter={recipeIngredientFilter}
              onClearIngredientFilter={() => setRecipeIngredientFilter(null)}
              onSelectRecipe={(match) =>
                setSelectedRecipeIdForModal(match.recipe.id)
              }
              onOpenMissingForRecipe={handleOpenMissingForRecipe}
            />
          )}

          {activeSection === 'diy' && (
            <DiyView
              diyMatches={diyMatches}
              onSelectDiy={(match) =>
                setSelectedDiyIdForModal(match.project.id)
              }
              onAddDiyMaterial={() => handleOpenAddModal('diy')}
            />
          )}

          {activeSection === 'missing' && (
            <MissingIngredientsView
              recipeMatches={recipeMatches}
              selectedRecipeId={missingRecipeId}
              onSelectRecipeId={(id) => setMissingRecipeId(id)}
              onAddMissingToPantry={handleAddMissingToPantry}
              onOpenRecipeDetail={(match) =>
                setSelectedRecipeIdForModal(match.recipe.id)
              }
            />
          )}

          {activeSection === 'expiration' && (
            <ExpirationTrackerView
              pantry={pantry}
              onFindRecipesWithIngredient={handleFindRecipesWithIngredient}
              onEditProduct={handleOpenEditModal}
              onDeleteProduct={handleDeleteProduct}
            />
          )}
        </main>
      </div>

      {/* Модальные окна */}
      <ProductModal
        isOpen={productModalOpen}
        editingItem={editingItem}
        defaultMode={productModalMode}
        onClose={() => {
          setProductModalOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSaveProduct}
      />

      <RecipeDetailModal
        match={selectedRecipeMatch}
        onClose={() => setSelectedRecipeIdForModal(null)}
        onAddMissingToPantry={handleAddMissingToPantry}
        onOpenMissingView={handleOpenMissingForRecipe}
      />

      <DiyDetailModal
        match={selectedDiyMatch}
        onClose={() => setSelectedDiyIdForModal(null)}
        onAddMissingMaterial={handleAddMissingDiyMaterial}
      />

      {/* Уведомление */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-[#16201C] dark:bg-[#ECF2EE] text-[#ECF2EE] dark:text-[#0B110F] text-sm font-medium shadow-xl border border-[#24342E] dark:border-[#D5E0D7]"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
