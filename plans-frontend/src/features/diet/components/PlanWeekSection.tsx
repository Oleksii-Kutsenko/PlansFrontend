import type { FC } from 'react';
import { useMemo } from 'react';
import { Button, Card } from 'react-bootstrap';

import DayColumn from '@/features/diet/components/DayColumn';
import type { PlanDay, PlanSummaryItem, PlanWeek } from '@/features/diet/types/diet';
import { formatCalories, getWeekTotals } from '@/features/diet/utils/planStats';

interface PlanWeekSectionProps {
  week: PlanWeek;
  focusedNutrient: PlanSummaryItem | null;
  canDeleteWeek: boolean;
  isDeletingWeek: boolean;
  onAddMeal: (planDay: PlanDay, weekNumber: number) => void;
  onDeleteWeek: (week: PlanWeek) => void;
}

const PlanWeekSection: FC<PlanWeekSectionProps> = ({
  week,
  focusedNutrient,
  canDeleteWeek,
  isDeletingWeek,
  onAddMeal,
  onDeleteWeek,
}) => {
  const sortedDays = useMemo(
    () => week.days.toSorted((firstDay, secondDay) => firstDay.dayOfWeek - secondDay.dayOfWeek),
    [week.days],
  );
  const { calories, mealCount } = useMemo(() => getWeekTotals(week), [week]);

  return (
    <Card className="shadow-sm border-0 mb-3">
      <Card.Header className="bg-white py-2 px-3 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div className="d-flex align-items-center gap-2">
          <h6 className="mb-0 fw-bold text-dark">Week {week.weekNumber}</h6>
          <span className="badge bg-primary-subtle text-primary tabular-nums">
            {formatCalories(calories)}
          </span>
          <span className="text-muted small">
            {mealCount} {mealCount === 1 ? 'meal' : 'meals'}
          </span>
        </div>

        <Button
          variant="outline-danger"
          size="sm"
          className="py-0 px-2"
          disabled={!canDeleteWeek || isDeletingWeek}
          title={
            canDeleteWeek
              ? `Delete Week ${String(week.weekNumber)}`
              : 'Cannot delete the only remaining week'
          }
          onClick={() => {
            onDeleteWeek(week);
          }}
        >
          <i className="bi bi-trash me-1"></i> Delete Week
        </Button>
      </Card.Header>

      <Card.Body className="p-2">
        <div className="week-days-grid">
          {sortedDays.map((planDay) => (
            <div key={planDay.id} className="d-flex min-w-0">
              <DayColumn
                planDay={planDay}
                focusedNutrient={focusedNutrient}
                onAddMeal={(selectedDay) => {
                  onAddMeal(selectedDay, week.weekNumber);
                }}
              />
            </div>
          ))}
        </div>
      </Card.Body>
    </Card>
  );
};

export default PlanWeekSection;
