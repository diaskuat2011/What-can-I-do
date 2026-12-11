import {
  Category,
  DiyMatchResult,
  DiyProject,
  ExpirationInfo,
  MatchedDiyMaterialDetail,
  MatchedIngredientDetail,
  PantryItem,
  Recipe,
  RecipeIngredient,
  RecipeMatchResult,
} from '../types';

const RU_DATE_FORMATTER = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const NORMALIZE_CACHE = new Map<string, string>();
const EXPIRATION_CACHE = new Map<string, { dayKey: string; info: ExpirationInfo }>();

function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
}

/**
 * Возвращает локальную дату в формате YYYY-MM-DD со смещением на `offsetDays` от сегодня.
 */
export function getRelativeDateString(offsetDays: number): string {
  const now = new Date();
  const target = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + offsetDays
  );
  const year = target.getFullYear();
  const month = String(target.getMonth() + 1).padStart(2, '0');
  const day = String(target.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
  return new Date(y, m - 1, d);
}

export function pluralizeDays(count: number): string {
  const abs = Math.abs(count);
  const mod10 = abs % 10;
  const mod100 = abs % 100;
  if (mod10 === 1 && mod100 !== 11) return `${abs} день`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${abs} дня`;
  }
  return `${abs} дней`;
}

export function getExpirationInfo(expirationDate: string): ExpirationInfo {
  if (!expirationDate) {
    return {
      status: 'none',
      daysRemaining: 9999,
      label: 'Без срока годности',
      formattedDate: 'Бессрочно',
    };
  }

  const dayKey = getTodayKey();
  const cached = EXPIRATION_CACHE.get(expirationDate);
  if (cached && cached.dayKey === dayKey) {
    return cached.info;
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const exp = parseLocalDate(expirationDate);
  const diffMs = exp.getTime() - today.getTime();
  const daysRemaining = Math.round(diffMs / (1000 * 60 * 60 * 24));
  const formattedDate = RU_DATE_FORMATTER.format(exp);

  let info: ExpirationInfo;
  if (daysRemaining < 0) {
    const overdue = Math.abs(daysRemaining);
    info = {
      status: 'expired',
      daysRemaining,
      label: `Просрочено ${pluralizeDays(overdue)} назад`,
      formattedDate,
    };
  } else if (daysRemaining === 0) {
    info = {
      status: 'urgent',
      daysRemaining: 0,
      label: 'Истекает сегодня',
      formattedDate,
    };
  } else if (daysRemaining === 1) {
    info = {
      status: 'urgent',
      daysRemaining: 1,
      label: 'Истекает завтра',
      formattedDate,
    };
  } else if (daysRemaining <= 3) {
    info = {
      status: 'urgent',
      daysRemaining,
      label: `Осталось ${pluralizeDays(daysRemaining)}`,
      formattedDate,
    };
  } else if (daysRemaining <= 7) {
    info = {
      status: 'soon',
      daysRemaining,
      label: `Осталось ${pluralizeDays(daysRemaining)}`,
      formattedDate,
    };
  } else {
    info = {
      status: 'fresh',
      daysRemaining,
      label: `Свежее · ${pluralizeDays(daysRemaining)}`,
      formattedDate,
    };
  }

  EXPIRATION_CACHE.set(expirationDate, { dayKey, info });
  return info;
}

const RU_SUFFIXES = [
  'ами',
  'ями',
  'ого',
  'его',
  'ому',
  'ему',
  'ыми',
  'ими',
  'ой',
  'ей',
  'ий',
  'ый',
  'ая',
  'яя',
  'ое',
  'ее',
  'ые',
  'ие',
  'ов',
  'ев',
  'ам',
  'ям',
  'ах',
  'ях',
  'ом',
  'ем',
  'а',
  'я',
  'ы',
  'и',
  'у',
  'ю',
  'е',
  'о',
];

/**
 * Быстрая кэшируемая нормализация названий ингредиентов и материалов.
 */
export function normalizeIngredientName(raw: string): string {
  const cached = NORMALIZE_CACHE.get(raw);
  if (cached !== undefined) return cached;

  const result = raw
    .toLowerCase()
    .replace(/ё/g, 'е')
    .trim()
    .replace(/[^a-zа-я0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((word) => {
      if (word.length <= 3) return word;
      for (const suffix of RU_SUFFIXES) {
        if (word.length - suffix.length >= 3 && word.endsWith(suffix)) {
          return word.slice(0, -suffix.length);
        }
      }
      if (word.endsWith('ies')) return word.slice(0, -3) + 'y';
      if (word.endsWith('s') && !word.endsWith('ss')) {
        return word.slice(0, -1);
      }
      return word;
    })
    .join(' ')
    .trim();

  NORMALIZE_CACHE.set(raw, result);
  return result;
}

function doesNormalizedPantryMatchKeys(
  normalizedPantry: string,
  targetName: string,
  matchKeys: string[]
): boolean {
  const normalizedTarget = normalizeIngredientName(targetName);

  if (
    normalizedPantry === normalizedTarget ||
    normalizedPantry.includes(normalizedTarget) ||
    normalizedTarget.includes(normalizedPantry)
  ) {
    return true;
  }

  for (let i = 0; i < matchKeys.length; i++) {
    const normKey = normalizeIngredientName(matchKeys[i]);
    if (
      normalizedPantry === normKey ||
      normalizedPantry.includes(normKey) ||
      normKey.includes(normalizedPantry)
    ) {
      return true;
    }
  }
  return false;
}

export function doesPantryItemMatchIngredient(
  pantryItem: PantryItem,
  ingredient: RecipeIngredient
): boolean {
  if (pantryItem.quantity <= 0) return false;
  return doesNormalizedPantryMatchKeys(
    normalizeIngredientName(pantryItem.name),
    ingredient.name,
    ingredient.matchKeys
  );
}

interface PreparedPantryEntry {
  item: PantryItem;
  normalizedName: string;
  expStatus: ExpirationInfo['status'];
}

function preparePantry(pantry: PantryItem[]): PreparedPantryEntry[] {
  const result: PreparedPantryEntry[] = [];
  for (let i = 0; i < pantry.length; i++) {
    const item = pantry[i];
    if (item.quantity <= 0) continue;
    result.push({
      item,
      normalizedName: normalizeIngredientName(item.name),
      expStatus: getExpirationInfo(item.expirationDate).status,
    });
  }
  // Предварительная сортировка по дате истечения срока, чтобы не сортировать на каждый ингредиент
  result.sort((a, b) => {
    if (!a.item.expirationDate && !b.item.expirationDate) return 0;
    if (!a.item.expirationDate) return 1;
    if (!b.item.expirationDate) return -1;
    return a.item.expirationDate.localeCompare(b.item.expirationDate);
  });
  return result;
}

export function evaluateRecipeMatch(
  recipe: Recipe,
  pantry: PantryItem[],
  prepared?: PreparedPantryEntry[]
): RecipeMatchResult {
  const entries = prepared ?? preparePantry(pantry);
  const matchedIngredients: MatchedIngredientDetail[] = [];
  const missingIngredients: RecipeIngredient[] = [];
  let expiringMatchCount = 0;

  for (let i = 0; i < recipe.ingredients.length; i++) {
    const ingredient = recipe.ingredients[i];
    let chosen: PreparedPantryEntry | undefined;

    for (let j = 0; j < entries.length; j++) {
      const entry = entries[j];
      if (
        entry.expStatus !== 'expired' &&
        doesNormalizedPantryMatchKeys(
          entry.normalizedName,
          ingredient.name,
          ingredient.matchKeys
        )
      ) {
        chosen = entry;
        break;
      }
    }

    if (chosen) {
      const expiringSoon =
        chosen.expStatus === 'urgent' || chosen.expStatus === 'soon';
      if (expiringSoon) {
        expiringMatchCount += 1;
      }
      matchedIngredients.push({
        ingredient,
        pantryItem: chosen.item,
        expiringSoon,
      });
    } else {
      missingIngredients.push(ingredient);
    }
  }

  const total = recipe.ingredients.length;
  const matchPercentage =
    total === 0 ? 100 : Math.round((matchedIngredients.length / total) * 100);

  return {
    recipe,
    matchedIngredients,
    missingIngredients,
    matchPercentage,
    isReadyToCook: missingIngredients.length === 0,
    expiringMatchCount,
  };
}

export function evaluateAllRecipes(
  recipes: Recipe[],
  pantry: PantryItem[]
): RecipeMatchResult[] {
  const prepared = preparePantry(pantry);
  return recipes
    .map((recipe) => evaluateRecipeMatch(recipe, pantry, prepared))
    .sort((a, b) => {
      if (b.matchPercentage !== a.matchPercentage) {
        return b.matchPercentage - a.matchPercentage;
      }
      if (b.expiringMatchCount !== a.expiringMatchCount) {
        return b.expiringMatchCount - a.expiringMatchCount;
      }
      return a.recipe.prepMinutes - b.recipe.prepMinutes;
    });
}

export function evaluateDiyMatch(
  project: DiyProject,
  pantry: PantryItem[],
  prepared?: PreparedPantryEntry[]
): DiyMatchResult {
  const entries = prepared ?? preparePantry(pantry);
  const matchedMaterials: MatchedDiyMaterialDetail[] = [];
  const missingMaterials: DiyProject['materials'] = [];

  for (let i = 0; i < project.materials.length; i++) {
    const material = project.materials[i];
    let found: PreparedPantryEntry | undefined;

    for (let j = 0; j < entries.length; j++) {
      const entry = entries[j];
      if (
        doesNormalizedPantryMatchKeys(
          entry.normalizedName,
          material.name,
          material.matchKeys
        )
      ) {
        found = entry;
        break;
      }
    }

    if (found) {
      matchedMaterials.push({ material, pantryItem: found.item });
    } else {
      missingMaterials.push(material);
    }
  }

  const total = project.materials.length;
  const matchPercentage =
    total === 0 ? 100 : Math.round((matchedMaterials.length / total) * 100);

  return {
    project,
    matchedMaterials,
    missingMaterials,
    matchPercentage,
    isReadyToMake: missingMaterials.length === 0,
  };
}

export function evaluateAllDiyProjects(
  projects: DiyProject[],
  pantry: PantryItem[]
): DiyMatchResult[] {
  const prepared = preparePantry(pantry);
  return projects
    .map((project) => evaluateDiyMatch(project, pantry, prepared))
    .sort((a, b) => {
      if (b.matchPercentage !== a.matchPercentage) {
        return b.matchPercentage - a.matchPercentage;
      }
      return a.project.durationMinutes - b.project.durationMinutes;
    });
}

export const CATEGORIES: Category[] = [
  'Овощи и зелень',
  'Молочное и яйца',
  'Крупы и паста',
  'Белки и мясо',
  'Бакалея',
  'Масла и специи',
  'Материалы и DIY',
];

export const UNITS = [
  'шт',
  'г',
  'кг',
  'мл',
  'л',
  'м',
  'стак.',
  'ст. л.',
  'зубч.',
  'пуч.',
] as const;

export function inferCategoryForName(name: string): Category {
  const lower = name.toLowerCase();
  if (
    /банк|картон|втулк|бутылк|футболк|ткань|шпагат|верев|верёв|скотч|клей|ножниц|губк|фольг|свеч|крышк|прищепк/.test(
      lower
    )
  ) {
    return 'Материалы и DIY';
  }
  if (/молок|сыр|йогурт|масл.*сливоч|сливк|яйц|творог|сметан|чеддер|пармезан|моцарелл/.test(lower)) {
    return 'Молочное и яйца';
  }
  if (/куриц|курин|говядин|свинин|лосос|рыб|тофу|нут|фасол|чечевиц|тунец|индейк|филе/.test(lower)) {
    return 'Белки и мясо';
  }
  if (/рис|паст|спагетти|овсян|хлеб|мука|лапш|киноа|гречк|батон|тост/.test(lower)) {
    return 'Крупы и паста';
  }
  if (/оливков|подсолнеч|уксус|соль|перец|соус|кумин|паприк|кориц|орегано|карри|спец/.test(lower)) {
    return 'Масла и специи';
  }
  if (/шпинат|томат|помидор|авокадо|лук|чеснок|гриб|шампиньон|картоф|морков|лимон|банан|ягод|базилик|брокколи|огурец/.test(lower)) {
    return 'Овощи и зелень';
  }
  return 'Бакалея';
}
