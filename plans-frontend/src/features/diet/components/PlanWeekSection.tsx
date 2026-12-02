import type { FC } from 'react';
import { useMemo } from 'react';
import { Button } from 'react-bootstrap';

import DayColumn from '@/features/diet/components/DayColumn';
import type { PlanDay, PlanSummaryItem, PlanWeek } from '@/features/diet/types/diet';

interface PlanWeekSectionProps {
    week: PlanWeek;
    weekCalories: number;
    focusedNutrient: PlanSummaryItem | null;
    canDeleteWeek: boolean;
    isDeletingWeek: boolean;
    showHeader: boolean;
    onAddMeal: (planDay: PlanDay, weekNumber: number) => void;
    onDeleteWeek: (week: PlanWeek) => void;
}

const PlanWeekSection: FC<PlanWeekSectionProps> = ({
    week,
    weekCalories,
    focusedNutrient,
    canDeleteWeek,
    isDeletingWeek,
    showHeader,
    onAddMeal,
    onDeleteWeek,
}) => {
    const sortedDays = useMemo(
        () => week.days.toSorted((firstDay, secondDay) => firstDay.dayOfWeek - secondDay.dayOfWeek),
        [week.days],
    );

    return (
        <div className="mb-3">
            {showHeader && (
                <div className="d-flex justify-content-between align-items-center mb-2">
                    <div className="d-flex align-items-center gap-2">
                        <h6 className="mb-0 fw-bold text-dark">Week {week.weekNumber}</h6>
                        <span className="badge bg-light text-dark border">
                            {Number(weekCalories.toFixed(1))} kcal
                        </span>
                    </div>
                    <Button
                        variant="outline-danger"
                        size="sm"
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
                </div>
            )}

            <div className="row flex-nowrap overflow-auto g-2 pb-2">
                {sortedDays.map((planDay) => (
                    <div key={planDay.id} className="col-10 col-sm-6 col-md-4 col-lg flex-lg-fill d-flex">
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
        </div>
    );
};

export default PlanWeekSection;