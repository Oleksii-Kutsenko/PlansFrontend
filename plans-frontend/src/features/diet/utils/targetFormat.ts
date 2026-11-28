import type { PlanSummaryItem, UserNutrientTarget } from '@/features/diet/types/diet';

const BOUND_FIELDS = [
  ['min', 'weeklyMin', 'defaultMin'],
  ['target', 'weeklyTarget', 'defaultTarget'],
  ['max', 'weeklyMax', 'defaultMax'],
] as const;

export const formatBoundValue = (value: number | null, unit: string, emptyLabel = '—'): string =>
  value === null ? emptyLabel : `${String(value)} ${unit}`;

export const formatChangedTargetDefaults = (
  target: UserNutrientTarget,
  emptyLabel = 'none',
): string => {
  const parts: string[] = [];

  for (const [label, currentKey, defaultKey] of BOUND_FIELDS) {
    if (target[currentKey] !== target[defaultKey]) {
      const formattedDefault = formatBoundValue(
        target[defaultKey],
        target.nutrientUnit,
        emptyLabel,
      );
      parts.push(`${label}: ${formattedDefault}`);
    }
  }

  return parts.join(', ');
};

export const formatSummaryTargetLabel = (summaryItem: PlanSummaryItem): string => {
  const { minAmount, targetAmount, maxAmount, unit } = summaryItem;
  if ((targetAmount === null || targetAmount === 0) && maxAmount !== null) {
    return `≤${maxAmount.toFixed(1)} ${unit}`;
  }
  if (targetAmount !== null) {
    return `${targetAmount.toFixed(1)} ${unit}`;
  }
  if (minAmount !== null) {
    return `≥${minAmount.toFixed(1)} ${unit}`;
  }
  return unit;
};
