export const NUTRIENT_CATEGORIES = {
  macro: { label: 'Macronutrients', badge: 'primary' },
  fat: { label: 'Fats', badge: 'warning' },
  mineral: { label: 'Minerals', badge: 'success' },
  vitamin: { label: 'Vitamins', badge: 'info' },
} as const;

export type NutrientCategory = keyof typeof NUTRIENT_CATEGORIES;
export const NUTRIENT_CATEGORY_KEYS = Object.keys(NUTRIENT_CATEGORIES) as NutrientCategory[];

export const NUTRIENT_UNITS = ['g', 'mg', 'mcg', 'kcal'] as const;
export type NutrientUnit = (typeof NUTRIENT_UNITS)[number];

export interface Nutrient {
  id: number;
  name: string;
  displayName: string;
  unit: NutrientUnit;
  category: NutrientCategory;
}

export interface CreateNutrientPayload {
  name: string;
  displayName: string;
  unit: NutrientUnit;
  category: NutrientCategory;
}

export type UpdateNutrientPayload = Partial<CreateNutrientPayload>;

export interface IngredientNutrient {
  id: number;
  nutrient: number;
  nutrientName: string;
  nutrientDisplayName: string;
  nutrientUnit: NutrientUnit;
  nutrientCategory: NutrientCategory;
  amountPer100g: number;
}

export interface Ingredient {
  id: number;
  name: string;
  nutrientMap: Record<string, number> | null;
}

export interface CreateIngredientPayload {
  name: string;
  nutrientValues?: {
    nutrient: number;
    amountPer100g: string;
  }[];
}

export type UpdateIngredientPayload = Partial<CreateIngredientPayload>;

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface FetchIngredientsParams {
  search?: string;
  page?: number;
  nutrientId?: number | null;
  ordering?: string | undefined;
}

export interface RecipeIngredientItem {
  id: number;
  ingredient: number;
  ingredientName: string;
  amountGrams: number;
}

export interface CalculatedNutrient {
  nutrient: Nutrient;
  amount: string;
}

export interface Recipe {
  id: number;
  name: string;
  notes: string;
  ingredients: RecipeIngredientItem[];
  calculatedNutrients: CalculatedNutrient[];
}

export interface CreateRecipeIngredientPayload {
  ingredient: number;
  amountGrams: number;
}

export interface CreateRecipePayload {
  name: string;
  notes?: string;
  ingredients?: CreateRecipeIngredientPayload[];
}

export type UpdateRecipePayload = Partial<CreateRecipePayload>;

// --- Weekly Meal Plans ---
export interface PlanMeal {
  id: number;
  planDay: number;
  recipe: number;
  recipeName: string;
  order: number;
  calories: number;
}
export interface CreatePlanMealPayload {
  planDay: number;
  recipe: number;
  order: number;
}
export interface UpdatePlanMealPayload {
  order?: number;
  recipe?: number;
}
export interface PlanDay {
  id: number;
  week: number;
  dayOfWeek: number; // 0 = Mon, ..., 6 = Sun
  dayName: string;
  meals: PlanMeal[];
}
export interface PlanWeek {
  id: number;
  plan: number;
  weekNumber: number;
  days: PlanDay[];
}
export interface CreatePlanWeekPayload {
  plan: number;
}
export interface Plan {
  id: number;
  name: string;
  isDefault: boolean;
  weeks: PlanWeek[];
}
export interface FetchPlansParams {
  isDefault?: boolean;
}
export interface CreatePlanPayload {
  name: string;
  isDefault?: boolean;
}
export interface UpdatePlanPayload {
  name?: string;
  isDefault?: boolean;
}

export interface UserNutrientTarget {
  id: number;
  nutrient: number;
  nutrientName: string;
  nutrientDisplayName: string;
  nutrientUnit: NutrientUnit;
  nutrientCategory: NutrientCategory;
  weeklyMin: number | null;
  weeklyTarget: number | null;
  weeklyMax: number | null;
  defaultMin: number | null;
  defaultTarget: number | null;
  defaultMax: number | null;
  isChanged: boolean;
}
export interface CreateTargetPayload {
  nutrient: number;
  weeklyMin?: number | null;
  weeklyTarget?: number | null;
  weeklyMax?: number | null;
}
export type UpdateTargetPayload = Partial<CreateTargetPayload>;

export interface NutrientIngredientContribution {
  ingredientId: number;
  ingredientName: string;
  gramsPerMeal: number;
  perMealAmount: number;
  totalAmount: number;
}

export interface NutrientRecipeContribution {
  recipeId: number;
  recipeName: string;
  mealCount: number;
  perMealAmount: number;
  totalAmount: number;
  ingredients: NutrientIngredientContribution[];
}

export interface PlanSummaryItem {
  nutrientId: number;
  name: string;
  displayName: string;
  unit: NutrientUnit;
  category: NutrientCategory;
  actualAmount: number;
  minAmount: number | null;
  targetAmount: number | null;
  maxAmount: number | null;
  fulfillmentPercent: number;
  accuracyScore: number;
  contributors: NutrientRecipeContribution[];
}

export interface PlanSummary {
  planId: number;
  planName: string;
  reassuranceScore: number;
  items: PlanSummaryItem[];
}
