import type { PlanMeal, PlanWeek } from '@/features/diet/types/diet';

export const sumMealsCalories = (meals: readonly PlanMeal[]): number => {
  let total = 0;
  for (const meal of meals) {
    total += meal.calories;
  }
  return total;
};

export const getWeekCalories = (week: PlanWeek): number =>
  week.days.reduce((total, day) => total + sumMealsCalories(day.meals), 0);

export const formatCalories = (calories: number): string =>
  `${Number(calories.toFixed(1)).toLocaleString()} kcal`;
