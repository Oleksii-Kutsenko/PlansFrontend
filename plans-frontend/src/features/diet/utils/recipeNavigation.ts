import { useLocation } from 'react-router-dom';

export interface ReturnLocationState {
  backTo: string;
  backLabel: string;
}

const DEFAULT_RETURN_TARGET: ReturnLocationState = {
  backTo: '/diet/recipes',
  backLabel: 'Back to Recipes',
};

export const useMealPlannerReturnState = (): ReturnLocationState => {
  const { pathname, search } = useLocation();
  return {
    backTo: `${pathname}${search}`,
    backLabel: 'Back to Meal Planner',
  };
};

export const useRecipeReturnState = (): ReturnLocationState | null => {
  const location = useLocation();
  return (location.state as ReturnLocationState | null | undefined) ?? null;
};

export const resolveRecipeReturnTarget = (
  returnState: ReturnLocationState | null,
): ReturnLocationState => returnState ?? DEFAULT_RETURN_TARGET;
