import type { FC } from 'react';
import { useMemo } from 'react';
import { Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';

import { useDeletePlanMealMutation, useUpdatePlanMealMutation } from '@/features/diet/api/dietApi';
import type {
  NutrientRecipeContribution,
  PlanDay,
  PlanMeal,
  PlanSummaryItem,
} from '@/features/diet/types/diet';
import { formatCalories, sumMealsCalories } from '@/features/diet/utils/planStats';
import { useMealPlannerReturnState } from '@/features/diet/utils/recipeNavigation';

interface DayColumnProps {
  planDay: PlanDay;
  focusedNutrient: PlanSummaryItem | null;
  onAddMeal: (planDay: PlanDay) => void;
}

const BASE_MEAL_ROW_CLASS =
  'meal-row bg-white d-flex align-items-center justify-content-between gap-1 border rounded-1 px-2 py-1';

interface MealDisplay {
  rowClassName: string;
  metricLabel: string | null;
  title: string | undefined;
}

const getMealDisplay = (
  meal: PlanMeal,
  focusedNutrient: PlanSummaryItem | null,
  contributionsByRecipeId: Map<number, NutrientRecipeContribution>,
): MealDisplay => {
  if (!focusedNutrient) {
    return {
      rowClassName: `${BASE_MEAL_ROW_CLASS} border-light-subtle`,
      metricLabel: `${String(meal.calories)} kcal`,
      title: undefined,
    };
  }

  const contributor = contributionsByRecipeId.get(meal.recipe);
  if (!contributor) {
    return {
      rowClassName: `${BASE_MEAL_ROW_CLASS} border-light-subtle opacity-50`,
      metricLabel: null,
      title: undefined,
    };
  }

  const sharePercent =
    focusedNutrient.actualAmount > 0
      ? Math.round((contributor.perMealAmount / focusedNutrient.actualAmount) * 100)
      : 0;
  const amountLabel = `${String(contributor.perMealAmount)} ${focusedNutrient.unit}`;

  return {
    rowClassName: `${BASE_MEAL_ROW_CLASS} border-primary`,
    metricLabel: amountLabel,
    title: `${amountLabel} (${String(sharePercent)}% of ${focusedNutrient.displayName})`,
  };
};

const DayColumn: FC<DayColumnProps> = ({ planDay, focusedNutrient, onAddMeal }) => {
  const [updatePlanMeal, { isLoading: isUpdating }] = useUpdatePlanMealMutation();
  const returnState = useMealPlannerReturnState();
  const [deletePlanMeal] = useDeletePlanMealMutation();

  const sortedMeals = useMemo(
    () => planDay.meals.toSorted((firstMeal, secondMeal) => firstMeal.order - secondMeal.order),
    [planDay.meals],
  );

  const dayCalories = sumMealsCalories(sortedMeals);

  const contributorByRecipeId = useMemo(() => {
    const contributionsByRecipeId = new Map<number, NutrientRecipeContribution>();
    if (!focusedNutrient) return contributionsByRecipeId;

    for (const recipeContribution of focusedNutrient.contributors) {
      contributionsByRecipeId.set(recipeContribution.recipeId, recipeContribution);
    }
    return contributionsByRecipeId;
  }, [focusedNutrient]);

  const handleMoveMeal = async (meal: PlanMeal, direction: 'up' | 'down'): Promise<void> => {
    const index = sortedMeals.indexOf(meal);
    const targetMeal = sortedMeals[direction === 'up' ? index - 1 : index + 1];
    if (!targetMeal) return;

    try {
      await updatePlanMeal({ id: meal.id, data: { order: targetMeal.order } }).unwrap();
    } catch {
      toast.error('Failed to reorder meal.');
    }
  };

  const handleDeleteMeal = async (meal: PlanMeal): Promise<void> => {
    try {
      await deletePlanMeal(meal.id).unwrap();
      toast.success(`Removed meal from ${planDay.dayName}`);
    } catch {
      toast.error('Failed to remove meal.');
    }
  };

  const handleAddMealClick = (): void => {
    onAddMeal(planDay);
  };

  return (
    <div className="d-flex flex-column bg-light rounded border p-2 w-100 h-100 min-w-0">
      {/* Day Header */}
      <div className="d-flex justify-content-between align-items-baseline gap-2 mb-2 pb-2 border-bottom">
        <h6 className="mb-0 fw-bold text-dark text-truncate">{planDay.dayName}</h6>
        <span
          className="text-muted fw-medium tabular-nums flex-shrink-0"
          style={{ fontSize: '0.75rem' }}
          title={`${String(sortedMeals.length)} ${sortedMeals.length === 1 ? 'meal' : 'meals'}`}
        >
          {formatCalories(dayCalories)}
        </span>
      </div>

      {/* Scheduled Meals List */}
      <div className="flex-grow-1 d-flex flex-column gap-1 min-w-0">
        {sortedMeals.length === 0 ? (
          <div className="text-center py-2 text-muted small">No meals planned</div>
        ) : (
          sortedMeals.map((meal, index) => {
            const { rowClassName, metricLabel, title } = getMealDisplay(
              meal,
              focusedNutrient,
              contributorByRecipeId,
            );

            return (
              <div key={meal.id} className={rowClassName} title={title}>
                <Link
                  to={`/diet/recipes/${String(meal.recipe)}`}
                  state={returnState}
                  className="flex-grow-1 min-w-0 text-truncate fw-medium text-dark text-decoration-none small"
                  title={meal.recipeName}
                >
                  {meal.recipeName}
                </Link>

                <div className="meal-row-slot d-flex align-items-center justify-content-end gap-1 flex-shrink-0">
                  {metricLabel && (
                    <span
                      className={`meal-row-metric text-end text-truncate small tabular-nums ${
                        focusedNutrient ? 'text-primary fw-semibold' : 'text-muted'
                      }`}
                      style={{ fontSize: '11px', lineHeight: '20px' }}
                    >
                      {metricLabel}
                    </span>
                  )}

                  <div className="meal-row-actions d-flex align-items-center justify-content-end gap-1">
                    <Button
                      variant="link"
                      size="sm"
                      className="p-0 text-secondary lh-1"
                      disabled={isUpdating || index === 0}
                      title="Move Up"
                      aria-label="Move Up"
                      onClick={() => {
                        void handleMoveMeal(meal, 'up');
                      }}
                    >
                      <i className="bi bi-arrow-up" style={{ fontSize: '0.75rem' }}></i>
                    </Button>
                    <Button
                      variant="link"
                      size="sm"
                      className="p-0 text-secondary lh-1"
                      disabled={isUpdating || index === sortedMeals.length - 1}
                      title="Move Down"
                      aria-label="Move Down"
                      onClick={() => {
                        void handleMoveMeal(meal, 'down');
                      }}
                    >
                      <i className="bi bi-arrow-down" style={{ fontSize: '0.75rem' }}></i>
                    </Button>
                    <Button
                      variant="link"
                      size="sm"
                      className="p-0 text-danger lh-1"
                      title="Remove meal"
                      aria-label="Remove meal"
                      onClick={() => {
                        void handleDeleteMeal(meal);
                      }}
                    >
                      <i className="bi bi-x-lg" style={{ fontSize: '0.75rem' }}></i>
                    </Button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Meal Trigger */}
      <Button
        variant="outline-primary"
        size="sm"
        className="w-100 mt-2 py-1 d-flex align-items-center justify-content-center gap-1"
        onClick={handleAddMealClick}
      >
        <i className="bi bi-plus-lg"></i>
        Add Meal
      </Button>
    </div>
  );
};

export default DayColumn;
