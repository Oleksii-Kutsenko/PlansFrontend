import { type FC, type ReactElement, useMemo, useState } from 'react';
import { Badge, Button, ButtonGroup, Container, Dropdown, Spinner } from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';

import ConfirmModal from '@/components/ConfirmModal';
import {
  useCreatePlanWeekMutation,
  useDeletePlanMutation,
  useDeletePlanWeekMutation,
  useFetchPlansQuery,
  useFetchPlanSummaryQuery,
  useUpdatePlanMutation,
} from '@/features/diet/api/dietApi';
import AddMealModal from '@/features/diet/components/AddMealModal';
import PlanFormModal from '@/features/diet/components/PlanFormModal';
import PlanNutritionSummary from '@/features/diet/components/PlanNutritionSummary';
import PlanWeekSection from '@/features/diet/components/PlanWeekSection';
import TargetManagerModal from '@/features/diet/components/TargetManagerModal';
import type { Plan, PlanDay, PlanWeek } from '@/features/diet/types/diet';

interface ActiveDayTarget {
  planDay: PlanDay;
  weekNumber: number;
}

const resolveActivePlan = (allPlans: Plan[], idParam: string | undefined): Plan | null => {
  if (allPlans.length === 0) return null;

  if (idParam) {
    const match = allPlans.find((plan) => plan.id === Number(idParam));
    if (match) return match;
  }

  return allPlans.find((plan) => plan.isDefault) ?? allPlans[0] ?? null;
};

const resolveActiveWeek = (
  sortedWeeks: PlanWeek[],
  selectedWeekView: number | 'all' | null,
): PlanWeek | null => {
  if (sortedWeeks.length === 0) return null;

  if (typeof selectedWeekView === 'number') {
    const match = sortedWeeks.find((week) => week.id === selectedWeekView);
    if (match) return match;
  }

  return sortedWeeks[0] ?? null;
};

const getVisibleWeeks = (
  sortedWeeks: PlanWeek[],
  activeWeek: PlanWeek | null,
  isAllWeeksView: boolean,
): PlanWeek[] => {
  if (isAllWeeksView) return sortedWeeks;
  return activeWeek ? [activeWeek] : [];
};

const getWeekMealCount = (week: PlanWeek): number => {
  let count = 0;
  for (const day of week.days) {
    count += day.meals.length;
  }
  return count;
};

const getWeekCalories = (week: PlanWeek): number => {
  let total = 0;
  for (const day of week.days) {
    for (const meal of day.meals) {
      total += Number(meal.calories);
    }
  }
  return total;
};

const getDeleteWeekMessage = (deleteWeekTarget: PlanWeek | null): string => {
  if (!deleteWeekTarget) return '';
  const mealCount = getWeekMealCount(deleteWeekTarget);
  const mealNoun = mealCount === 1 ? 'meal' : 'meals';
  return `Are you sure you want to delete Week ${String(deleteWeekTarget.weekNumber)}? All ${String(mealCount)} scheduled ${mealNoun} in this week will be permanently removed.`;
};

const renderWeekToolbar = (
  sortedWeeks: PlanWeek[],
  activeWeek: PlanWeek | null,
  isAllWeeksView: boolean,
  weekCaloriesById: Map<number, number>,
  isCreatingWeek: boolean,
  isDeletingWeek: boolean,
  onSelectWeekView: (nextView: number | 'all') => void,
  onCreateWeek: () => void,
  onDeleteWeek: (week: PlanWeek) => void,
): ReactElement => (
  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
    <div className="d-flex flex-wrap align-items-center gap-2">
      <ButtonGroup size="sm">
        {sortedWeeks.map((week) => {
          const isSelected = !isAllWeeksView && activeWeek?.id === week.id;
          const weekCalories = weekCaloriesById.get(week.id) ?? 0;

          return (
            <Button
              key={week.id}
              variant={isSelected ? 'primary' : 'outline-secondary'}
              onClick={() => {
                onSelectWeekView(week.id);
              }}
            >
              Week {week.weekNumber} ({Number(weekCalories.toFixed(1))} kcal)
            </Button>
          );
        })}
        {sortedWeeks.length > 1 && (
          <Button
            variant={isAllWeeksView ? 'primary' : 'outline-secondary'}
            onClick={() => {
              onSelectWeekView('all');
            }}
          >
            All Weeks ({sortedWeeks.length})
          </Button>
        )}
      </ButtonGroup>

      <Button variant="outline-primary" size="sm" disabled={isCreatingWeek} onClick={onCreateWeek}>
        <i className="bi bi-plus-lg me-1"></i>
        {isCreatingWeek ? 'Adding...' : 'Add Week'}
      </Button>
    </div>

    {!isAllWeeksView && activeWeek && (
      <Button
        variant="outline-danger"
        size="sm"
        disabled={sortedWeeks.length <= 1 || isDeletingWeek}
        title={
          sortedWeeks.length <= 1
            ? 'Cannot delete the only remaining week'
            : `Delete Week ${String(activeWeek.weekNumber)}`
        }
        onClick={() => {
          onDeleteWeek(activeWeek);
        }}
      >
        <i className="bi bi-trash me-1"></i>
        Delete Week {activeWeek.weekNumber}
      </Button>
    )}
  </div>
);

const MealPlanner: FC = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();

  const [showPlanModal, setShowPlanModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [deletePlanTarget, setDeletePlanTarget] = useState<Plan | null>(null);
  const [deleteWeekTarget, setDeleteWeekTarget] = useState<PlanWeek | null>(null);
  const [showTargetsModal, setShowTargetsModal] = useState(false);

  const [selectedWeekView, setSelectedWeekView] = useState<number | 'all' | null>(null);
  const [activePlanDay, setActivePlanDay] = useState<ActiveDayTarget | null>(null);
  const [selectedNutrientId, setSelectedNutrientId] = useState<number | null>(null);

  const { data: allPlans = [], isLoading: isPlansLoading } = useFetchPlansQuery();

  const [updatePlan] = useUpdatePlanMutation();
  const [deletePlan, { isLoading: isDeletingPlan }] = useDeletePlanMutation();
  const [createPlanWeek, { isLoading: isCreatingWeek }] = useCreatePlanWeekMutation();
  const [deletePlanWeek, { isLoading: isDeletingWeek }] = useDeletePlanWeekMutation();

  const activePlan = useMemo(() => resolveActivePlan(allPlans, id), [allPlans, id]);

  const { data: planSummary } = useFetchPlanSummaryQuery(activePlan?.id ?? 0, {
    skip: !activePlan,
  });

  const focusedNutrient = useMemo(() => {
    if (!planSummary || selectedNutrientId === null) return null;
    return (
      planSummary.items.find((summaryItem) => summaryItem.nutrientId === selectedNutrientId) ?? null
    );
  }, [planSummary, selectedNutrientId]);

  const sortedWeeks = useMemo(
    () =>
      activePlan
        ? activePlan.weeks.toSorted(
          (firstWeek, secondWeek) => firstWeek.weekNumber - secondWeek.weekNumber,
        )
        : [],
    [activePlan],
  );

  const weekCaloriesById = useMemo(() => {
    const caloriesMap = new Map<number, number>();
    for (const week of sortedWeeks) {
      caloriesMap.set(week.id, getWeekCalories(week));
    }
    return caloriesMap;
  }, [sortedWeeks]);

  const isAllWeeksView = selectedWeekView === 'all' && sortedWeeks.length > 1;
  const activeWeek = useMemo(
    () => resolveActiveWeek(sortedWeeks, selectedWeekView),
    [sortedWeeks, selectedWeekView],
  );
  const visibleWeeks = getVisibleWeeks(sortedWeeks, activeWeek, isAllWeeksView);

  const handleSelectNutrient = (nutrientId: number): void => {
    setSelectedNutrientId((previousNutrientId) =>
      previousNutrientId === nutrientId ? null : nutrientId,
    );
  };

  const handleSelectPlan = (selectedId: number): void => {
    setSelectedWeekView(null);
    void navigate(`/diet/plans/${String(selectedId)}`);
  };

  const handleSetDefault = async (plan: Plan): Promise<void> => {
    try {
      await updatePlan({ id: plan.id, data: { isDefault: true } }).unwrap();
      toast.success(`"${plan.name}" is now your default meal plan.`);
    } catch {
      toast.error('Failed to set default plan.');
    }
  };

  const handleDeletePlanConfirm = async (): Promise<void> => {
    if (!deletePlanTarget) return;
    try {
      await deletePlan(deletePlanTarget.id).unwrap();
      toast.success(`Deleted plan "${deletePlanTarget.name}".`);
      setDeletePlanTarget(null);
      void navigate('/diet/plans');
    } catch {
      toast.error('Failed to delete plan.');
    }
  };

  const handleCreateWeek = async (planId: number): Promise<void> => {
    try {
      const createdWeek = await createPlanWeek({ plan: planId }).unwrap();
      if (selectedWeekView !== 'all') {
        setSelectedWeekView(createdWeek.id);
      }
      toast.success(`Added Week ${String(createdWeek.weekNumber)}.`);
    } catch {
      toast.error('Failed to add week.');
    }
  };

  const executeDeleteWeek = async (week: PlanWeek): Promise<void> => {
    try {
      await deletePlanWeek(week.id).unwrap();
      toast.success(`Deleted Week ${String(week.weekNumber)}.`);
      setDeleteWeekTarget(null);
      if (selectedWeekView === week.id) {
        const remaining = sortedWeeks.find((candidate) => candidate.id !== week.id);
        setSelectedWeekView(remaining?.id ?? null);
      }
    } catch {
      toast.error('Failed to delete week.');
    }
  };

  const handleRequestDeleteWeek = (week: PlanWeek): void => {
    if (sortedWeeks.length <= 1) return;
    if (getWeekMealCount(week) > 0) {
      setDeleteWeekTarget(week);
      return;
    }
    void executeDeleteWeek(week);
  };

  const handleDeleteWeekConfirm = async (): Promise<void> => {
    if (!deleteWeekTarget) return;
    await executeDeleteWeek(deleteWeekTarget);
  };

  if (isPlansLoading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" role="status">
          <span className="visually-hidden">Loading meal plans...</span>
        </Spinner>
      </Container>
    );
  }

  return (
    <Container fluid className="py-4 px-4">
      <title>
        {activePlan ? `${activePlan.name} - Meal Planner | Plans` : 'Meal Planner | Plans'}
      </title>
      {/* Top Header & Plan Switcher Toolbar */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div className="d-flex align-items-center gap-3">
          <div>
            <h2 className="mb-0 fw-bold d-flex align-items-center gap-2">
              <i className="bi bi-calendar-week text-primary"></i>
              Meal Planner
            </h2>
            <small className="text-muted">
              Organize your weekly meals and track daily nutrition
            </small>
          </div>

          {activePlan && (
            <Dropdown>
              <Dropdown.Toggle
                variant="outline-secondary"
                size="sm"
                className="d-flex align-items-center gap-2 shadow-sm"
              >
                <span className="fw-semibold">{activePlan.name}</span>
                {activePlan.isDefault && (
                  <Badge bg="success" style={{ fontSize: '10px' }}>
                    Default
                  </Badge>
                )}
              </Dropdown.Toggle>
              <Dropdown.Menu className="shadow-sm">
                <Dropdown.Header>Switch Plan</Dropdown.Header>
                {allPlans.map((plan) => (
                  <Dropdown.Item
                    key={plan.id}
                    active={plan.id === activePlan.id}
                    onClick={() => {
                      handleSelectPlan(plan.id);
                    }}
                  >
                    <div className="d-flex justify-content-between align-items-center gap-3">
                      <span>{plan.name}</span>
                      {plan.isDefault && (
                        <Badge bg="success" style={{ fontSize: '9px' }}>
                          Default
                        </Badge>
                      )}
                    </div>
                  </Dropdown.Item>
                ))}
                <Dropdown.Divider />
                <Dropdown.Item
                  onClick={() => {
                    setEditingPlan(null);
                    setShowPlanModal(true);
                  }}
                >
                  <i className="bi bi-plus-lg me-1 text-primary"></i> Create New Plan
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
          )}
        </div>

        {/* Right Actions */}
        <div className="d-flex align-items-center gap-2">
          {activePlan && (
            <>
              {!activePlan.isDefault && (
                <Button
                  variant="outline-success"
                  size="sm"
                  className="shadow-sm"
                  onClick={() => {
                    void handleSetDefault(activePlan);
                  }}
                >
                  <i className="bi bi-star me-1"></i> Set as Default
                </Button>
              )}
              <Button
                variant="outline-secondary"
                size="sm"
                className="shadow-sm"
                onClick={() => {
                  setEditingPlan(activePlan);
                  setShowPlanModal(true);
                }}
              >
                <i className="bi bi-pencil me-1"></i> Rename
              </Button>
              <Button
                variant="outline-danger"
                size="sm"
                className="shadow-sm"
                onClick={() => {
                  setDeletePlanTarget(activePlan);
                }}
              >
                <i className="bi bi-trash"></i>
              </Button>
            </>
          )}

          <Button
            variant="outline-primary"
            size="sm"
            className="shadow-sm"
            onClick={() => {
              setShowTargetsModal(true);
            }}
          >
            <i className="bi bi-bullseye me-1"></i> Targets
          </Button>

          <Button
            variant="primary"
            size="sm"
            className="shadow-sm"
            onClick={() => {
              setEditingPlan(null);
              setShowPlanModal(true);
            }}
          >
            <i className="bi bi-plus-lg me-1"></i> New Plan
          </Button>
        </div>
      </div>

      {/* Main Board Container */}
      {activePlan ? (
        <>
          {renderWeekToolbar(
            sortedWeeks,
            activeWeek,
            isAllWeeksView,
            weekCaloriesById,
            isCreatingWeek,
            isDeletingWeek,
            setSelectedWeekView,
            () => {
              void handleCreateWeek(activePlan.id);
            },
            handleRequestDeleteWeek,
          )}

          {visibleWeeks.map((week) => (
            <PlanWeekSection
              key={week.id}
              week={week}
              weekCalories={weekCaloriesById.get(week.id) ?? 0}
              focusedNutrient={focusedNutrient}
              canDeleteWeek={sortedWeeks.length > 1}
              isDeletingWeek={isDeletingWeek}
              showHeader={isAllWeeksView}
              onAddMeal={(planDay, weekNumber) => {
                setActivePlanDay({ planDay, weekNumber });
              }}
              onDeleteWeek={handleRequestDeleteWeek}
            />
          ))}

          <PlanNutritionSummary
            planId={activePlan.id}
            selectedNutrientId={selectedNutrientId}
            onSelectNutrient={handleSelectNutrient}
          />
        </>
      ) : (
        <div className="card text-center py-5 border-dashed">
          <div className="card-body">
            <i className="bi bi-calendar-plus fs-1 text-muted d-block mb-3"></i>
            <h5 className="fw-bold">No Meal Plans Found</h5>
            <p className="text-muted mb-3">
              Create your first weekly meal plan to start scheduling your recipes across the week.
            </p>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setEditingPlan(null);
                setShowPlanModal(true);
              }}
            >
              <i className="bi bi-plus-lg me-1"></i> Create First Plan
            </Button>
          </div>
        </div>
      )}

      {/* Modals */}
      <PlanFormModal
        show={showPlanModal}
        planToEdit={editingPlan}
        onClose={() => {
          setShowPlanModal(false);
          setEditingPlan(null);
        }}
        onSuccess={(savedPlan) => {
          void navigate(`/diet/plans/${String(savedPlan.id)}`);
        }}
      />

      {activePlanDay && (
        <AddMealModal
          planDay={activePlanDay.planDay}
          weekNumber={activePlanDay.weekNumber}
          onClose={() => {
            setActivePlanDay(null);
          }}
        />
      )}

      <ConfirmModal
        show={Boolean(deletePlanTarget)}
        title="Delete Meal Plan"
        message={`Are you sure you want to delete "${deletePlanTarget?.name ?? ''}"? All scheduled days and meals will be permanently removed.`}
        confirmLabel={isDeletingPlan ? 'Deleting...' : 'Delete Plan'}
        variant="danger"
        onConfirm={handleDeletePlanConfirm}
        onCancel={() => {
          setDeletePlanTarget(null);
        }}
      />

      <ConfirmModal
        show={Boolean(deleteWeekTarget)}
        title="Delete Week"
        message={getDeleteWeekMessage(deleteWeekTarget)}
        confirmLabel={isDeletingWeek ? 'Deleting...' : 'Delete Week'}
        variant="danger"
        onConfirm={handleDeleteWeekConfirm}
        onCancel={() => {
          setDeleteWeekTarget(null);
        }}
      />

      <TargetManagerModal
        show={showTargetsModal}
        onClose={() => {
          setShowTargetsModal(false);
        }}
      />
    </Container>
  );
};

export default MealPlanner;