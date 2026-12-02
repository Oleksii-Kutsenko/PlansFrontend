import type { PlanMeal, PlanWeek } from '@/features/diet/types/diet';

export interface WeekTotals {
  calories: number;
  mealCount: number;
}

export const sumMealsCalories = (meals: readonly PlanMeal[]): number => {
  let total = 0;
  for (const meal of meals) {
    total += meal.calories;
  }
  return total;
};

export const getWeekTotals = (week: PlanWeek): WeekTotals => {
  let calories = 0;
  let mealCount = 0;

  for (const day of week.days) {
    calories += sumMealsCalories(day.meals);
    mealCount += day.meals.length;
  }

  return { calories, mealCount };
};

export const formatCalories = (calories: number): string =>
  `${Number(calories.toFixed(1)).toLocaleString()} kcal`;
