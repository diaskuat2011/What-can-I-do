export type Category =
  | 'Овощи и зелень'
  | 'Молочное и яйца'
  | 'Крупы и паста'
  | 'Белки и мясо'
  | 'Бакалея'
  | 'Масла и специи'
  | 'Материалы и DIY';

export type Unit =
  | 'шт'
  | 'г'
  | 'кг'
  | 'мл'
  | 'л'
  | 'м'
  | 'стак.'
  | 'ст. л.'
  | 'зубч.'
  | 'пуч.';

export interface PantryItem {
  id: string;
  name: string;
  quantity: number;
  unit: Unit;
  category: Category;
  expirationDate: string; // YYYY-MM-DD или '' для бессрочных материалов
  addedAt: string; // ISO date string
}

export interface RecipeIngredient {
  name: string;
  amount: string;
  matchKeys: string[];
  defaultCategory: Category;
  defaultQuantity: number;
  defaultUnit: Unit;
  defaultShelfDays: number;
}

export type MealType = 'Завтрак' | 'Обед' | 'Ужин' | 'Перекус';

export interface Recipe {
  id: string;
  title: string;
  description: string;
  mealType: MealType;
  prepMinutes: number;
  servings: number;
  ingredients: RecipeIngredient[];
  steps: string[];
}

export type DiyCategory =
  | 'Органайзеры'
  | 'Эко-уборка'
  | 'Уют и декор'
  | 'Ремонт и быт'
  | 'Сад и растения';

export type DiyDifficulty = 'Легко' | 'Средне';

export interface DiyMaterial {
  name: string;
  amount: string;
  matchKeys: string[];
  defaultCategory: Category;
  defaultQuantity: number;
  defaultUnit: Unit;
  defaultShelfDays: number; // 0 = без срока годности
}

export interface DiyProject {
  id: string;
  title: string;
  description: string;
  category: DiyCategory;
  difficulty: DiyDifficulty;
  durationMinutes: number;
  materials: DiyMaterial[];
  steps: string[];
  tip?: string;
}

export interface MatchedDiyMaterialDetail {
  material: DiyMaterial;
  pantryItem: PantryItem;
}

export interface DiyMatchResult {
  project: DiyProject;
  matchedMaterials: MatchedDiyMaterialDetail[];
  missingMaterials: DiyMaterial[];
  matchPercentage: number;
  isReadyToMake: boolean;
}

export type ExpirationStatus = 'expired' | 'urgent' | 'soon' | 'fresh' | 'none';

export interface ExpirationInfo {
  status: ExpirationStatus;
  daysRemaining: number;
  label: string;
  formattedDate: string;
}

export interface MatchedIngredientDetail {
  ingredient: RecipeIngredient;
  pantryItem: PantryItem;
  expiringSoon: boolean;
}

export interface RecipeMatchResult {
  recipe: Recipe;
  matchedIngredients: MatchedIngredientDetail[];
  missingIngredients: RecipeIngredient[];
  matchPercentage: number;
  isReadyToCook: boolean;
  expiringMatchCount: number;
}

export type AppSection =
  | 'dashboard'
  | 'inventory'
  | 'recipes'
  | 'diy'
  | 'missing'
  | 'expiration';
