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

interface DayColumnProps {
  planDay: PlanDay;
  focusedNutrient: PlanSummaryItem | null;
  onAddMeal: (planDay: PlanDay) => void;
}

const BASE_MEAL_ROW_CLASS =
  'meal-row bg-white d-flex align-items-center justify-content-between gap-1 border rounded-1 px-2 py-1';

const getMealHighlight = (
  meal: PlanMeal,
  focusedNutrient: PlanSummaryItem | null,
  contributionsByRecipeId: Map<number, NutrientRecipeContribution>,
): {
  contributor: NutrientRecipeContribution | undefined;
  rowClassName: string;
  sharePercent: number;
} => {
  if (!focusedNutrient) {
    return {
      contributor: undefined,
      rowClassName: `${BASE_MEAL_ROW_CLASS} border-light-subtle`,
      sharePercent: 0,
    };
  }

  const contributor = contributionsByRecipeId.get(meal.recipe);
  if (!contributor) {
    return {
      contributor: undefined,
      rowClassName: `${BASE_MEAL_ROW_CLASS} border-light-subtle opacity-50`,
      sharePercent: 0,
    };
  }

  const sharePercent =
    focusedNutrient.actualAmount > 0
      ? Math.round((contributor.perMealAmount / focusedNutrient.actualAmount) * 100)
      : 0;

  return {
    contributor,
    rowClassName: `${BASE_MEAL_ROW_CLASS} border-primary`,
    sharePercent,
  };
};

const getMealMetric = (
  meal: PlanMeal,
  focusedNutrient: PlanSummaryItem | null,
  contributor: NutrientRecipeContribution | undefined,
): { label: string; isFocused: boolean } | null => {
  if (focusedNutrient) {
    if (!contributor) return null;
    return {
      label: `${String(contributor.perMealAmount)} ${focusedNutrient.unit}`,
      isFocused: true,
    };
  }

  return {
    label: `${String(meal.calories)} kcal`,
    isFocused: false,
  };
};

const DayColumn: FC<DayColumnProps> = ({ planDay, focusedNutrient, onAddMeal }) => {
  const [updatePlanMeal, { isLoading: isUpdating }] = useUpdatePlanMealMutation();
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
            const { contributor, rowClassName, sharePercent } = getMealHighlight(
              meal,
              focusedNutrient,
              contributorByRecipeId,
            );
            const metric = getMealMetric(meal, focusedNutrient, contributor);
            const contributionTitle =
              focusedNutrient && contributor
                ? `${String(contributor.perMealAmount)} ${focusedNutrient.unit} (${String(sharePercent)}% of ${focusedNutrient.displayName})`
                : undefined;

            return (
              <div key={meal.id} className={rowClassName} title={contributionTitle}>
                <Link
                  to={`/diet/recipes/${String(meal.recipe)}`}
                  className="flex-grow-1 min-w-0 text-truncate fw-medium text-dark text-decoration-none small"
                  title={meal.recipeName}
                >
                  {meal.recipeName}
                </Link>

                <div className="meal-row-slot d-flex align-items-center justify-content-end gap-1 flex-shrink-0">
                  {metric && (
                    <span
                      className={`meal-row-metric text-end text-truncate small tabular-nums ${
                        metric.isFocused ? 'text-primary fw-semibold' : 'text-muted'
                      }`}
                      style={{ fontSize: '11px', lineHeight: '20px' }}
                    >
                      {metric.label}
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
