import { type FC, type ReactElement, type ReactNode, useState } from 'react';
import { Badge, Button, ButtonGroup, Form, Modal, Spinner, Table } from 'react-bootstrap';
import { toast } from 'react-toastify';

import {
  useFetchTargetsQuery,
  useResetAllTargetsMutation,
  useResetTargetMutation,
  useUpdateTargetMutation,
} from '@/features/diet/api/dietApi';
import type { UserNutrientTarget } from '@/features/diet/types/diet';
import { formatBoundValue, formatChangedTargetDefaults } from '@/features/diet/utils/targetFormat';

interface TargetManagerModalProps {
  show: boolean;
  onClose: () => void;
}

interface EditTargetValues {
  weeklyMin: string;
  weeklyTarget: string;
  weeklyMax: string;
}

interface ParsedTargetBounds {
  weeklyMin: number | null;
  weeklyTarget: number | null;
  weeklyMax: number | null;
}

type ParseBoundResult = { ok: true; value: number | null } | { ok: false };

type ParseEditResult = { ok: true; bounds: ParsedTargetBounds } | { ok: false; error: string };

const EMPTY_EDIT_VALUES: EditTargetValues = {
  weeklyMin: '',
  weeklyTarget: '',
  weeklyMax: '',
};

const getRowClassName = (isEditing: boolean, isChanged: boolean): string => {
  if (isEditing) return 'table-primary';
  if (isChanged) return 'table-warning';
  return '';
};

const formatDailyValue = (value: number | null, unit: string): string | null => {
  if (value === null) return null;
  const daily = Math.round((value / 7) * 10) / 10;
  return `~${String(daily)} ${unit}/day`;
};

const getChangedSummaryText = (changedCount: number): string => {
  if (changedCount === 0) return 'All targets match defaults';
  const suffix = changedCount === 1 ? 'target differs' : 'targets differ';
  return `${String(changedCount)} ${suffix} from default`;
};

const getResetButtonTitle = (target: UserNutrientTarget): string => {
  if (!target.isChanged) return 'Matches default';
  const changedDefaults = formatChangedTargetDefaults(target, '—');
  return changedDefaults ? `Reset to default (${changedDefaults})` : 'Reset to default';
};

const parseBoundInput = (rawValue: string): ParseBoundResult => {
  const trimmed = rawValue.trim();
  if (trimmed === '') return { ok: true, value: null };
  const numeric = Number(trimmed);
  if (!Number.isFinite(numeric) || numeric < 0) return { ok: false };
  return { ok: true, value: numeric };
};

const parseEditBounds = (editValues: EditTargetValues): ParseEditResult => {
  const minResult = parseBoundInput(editValues.weeklyMin);
  const targetResult = parseBoundInput(editValues.weeklyTarget);
  const maxResult = parseBoundInput(editValues.weeklyMax);

  if (!minResult.ok || !targetResult.ok || !maxResult.ok) {
    return { ok: false, error: 'Target values must be 0 or greater.' };
  }

  const weeklyMin = minResult.value;
  const weeklyTarget = targetResult.value;
  const weeklyMax = maxResult.value;

  if (weeklyMin === null && weeklyTarget === null && weeklyMax === null) {
    return { ok: false, error: 'Enter at least one bound (Min, Target, or Max).' };
  }
  if (weeklyMin !== null && weeklyMax !== null && weeklyMin > weeklyMax) {
    return { ok: false, error: 'Min cannot exceed Max.' };
  }

  return { ok: true, bounds: { weeklyMin, weeklyTarget, weeklyMax } };
};

const renderBoundCell = (
  value: number | null,
  defaultValue: number | null,
  unit: string,
  isEditing: boolean,
  editFieldValue: string,
  ariaLabel: string,
  isBusy: boolean,
  onFieldChange: (nextValue: string) => void,
  onSave: () => void,
  onCancel: () => void,
): ReactElement => {
  const isFieldChanged = value !== defaultValue;

  if (isEditing) {
    const parsedPreview = parseBoundInput(editFieldValue);
    const dailyPreview =
      parsedPreview.ok && parsedPreview.value !== null
        ? formatDailyValue(parsedPreview.value, unit)
        : null;

    return (
      <div style={{ minWidth: '110px', maxWidth: '140px' }}>
        <Form.Control
          size="sm"
          type="number"
          step="any"
          min="0"
          placeholder="—"
          aria-label={ariaLabel}
          disabled={isBusy}
          value={editFieldValue}
          onChange={(e) => {
            onFieldChange(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onSave();
            if (e.key === 'Escape') onCancel();
          }}
        />
        <div className="text-muted mt-1" style={{ fontSize: '11px' }}>
          {dailyPreview ?? 'No limit'} &bull; Def: {formatBoundValue(defaultValue, unit)}
        </div>
      </div>
    );
  }

  const dailyLabel = formatDailyValue(value, unit);

  return (
    <div>
      <span className={value === null ? 'text-muted' : 'fw-semibold'}>
        {formatBoundValue(value, unit)}
      </span>
      {dailyLabel && (
        <div className="text-muted" style={{ fontSize: '11px' }}>
          {dailyLabel}
        </div>
      )}
      {isFieldChanged && (
        <div className="text-warning-emphasis" style={{ fontSize: '11px' }}>
          Default: {formatBoundValue(defaultValue, unit)}
        </div>
      )}
    </div>
  );
};

const renderActionCell = (
  target: UserNutrientTarget,
  isEditing: boolean,
  isBusy: boolean,
  isUpdating: boolean,
  onStartEdit: (target: UserNutrientTarget) => void,
  onSave: (target: UserNutrientTarget) => Promise<void>,
  onCancel: () => void,
  onResetSingle: (target: UserNutrientTarget) => Promise<void>,
): ReactElement => {
  if (isEditing) {
    return (
      <div className="d-flex justify-content-end gap-1">
        <Button
          variant="success"
          size="sm"
          className="py-0 px-2"
          disabled={isBusy}
          onClick={() => {
            void onSave(target);
          }}
          title="Save"
        >
          {isUpdating ? (
            <Spinner animation="border" size="sm" />
          ) : (
            <i className="bi bi-check-lg"></i>
          )}
        </Button>
        <Button
          variant="outline-secondary"
          size="sm"
          className="py-0 px-2"
          disabled={isBusy}
          onClick={onCancel}
          title="Cancel"
        >
          <i className="bi bi-x-lg"></i>
        </Button>
      </div>
    );
  }

  return (
    <div className="d-flex justify-content-end gap-1">
      <Button
        variant="outline-primary"
        size="sm"
        className="py-0 px-2"
        disabled={isBusy}
        onClick={() => {
          onStartEdit(target);
        }}
      >
        <i className="bi bi-pencil me-1"></i> Edit
      </Button>
      <Button
        variant="outline-secondary"
        size="sm"
        className="py-0 px-2"
        disabled={isBusy || !target.isChanged}
        title={getResetButtonTitle(target)}
        onClick={() => {
          void onResetSingle(target);
        }}
      >
        <i className="bi bi-arrow-counterclockwise"></i>
      </Button>
    </div>
  );
};

const renderTargetsTable = (
  visibleTargets: UserNutrientTarget[],
  editingId: number | null,
  editValues: EditTargetValues,
  isBusy: boolean,
  isUpdating: boolean,
  onEditFieldChange: (field: keyof EditTargetValues, value: string) => void,
  onStartEdit: (target: UserNutrientTarget) => void,
  onSave: (target: UserNutrientTarget) => Promise<void>,
  onCancel: () => void,
  onResetSingle: (target: UserNutrientTarget) => Promise<void>,
): ReactElement => (
  <div className="border rounded overflow-auto">
    <Table responsive hover className="align-middle mb-0 small">
      <thead className="table-light sticky-top">
        <tr>
          <th>Nutrient</th>
          <th>Category</th>
          <th>Min</th>
          <th>Target</th>
          <th>Max</th>
          <th className="text-end">Action</th>
        </tr>
      </thead>
      <tbody>
        {visibleTargets.length === 0 ? (
          <tr>
            <td colSpan={6} className="text-center text-muted py-4">
              All targets match their defaults.
            </td>
          </tr>
        ) : (
          visibleTargets.map((target) => {
            const isEditing = editingId === target.id;
            const handleSaveRow = (): void => {
              void onSave(target);
            };

            return (
              <tr key={target.id} className={getRowClassName(isEditing, target.isChanged)}>
                <td className="fw-semibold">
                  <span>{target.nutrientDisplayName}</span>
                  {target.isChanged && (
                    <Badge bg="warning" text="dark" className="ms-2">
                      Custom
                    </Badge>
                  )}
                </td>
                <td>
                  <Badge bg="light" text="dark" className="border text-capitalize">
                    {target.nutrientCategory}
                  </Badge>
                </td>
                <td>
                  {renderBoundCell(
                    target.weeklyMin,
                    target.defaultMin,
                    target.nutrientUnit,
                    isEditing,
                    editValues.weeklyMin,
                    `${target.nutrientDisplayName} weekly minimum`,
                    isBusy,
                    (value) => {
                      onEditFieldChange('weeklyMin', value);
                    },
                    handleSaveRow,
                    onCancel,
                  )}
                </td>
                <td>
                  {renderBoundCell(
                    target.weeklyTarget,
                    target.defaultTarget,
                    target.nutrientUnit,
                    isEditing,
                    editValues.weeklyTarget,
                    `${target.nutrientDisplayName} weekly target`,
                    isBusy,
                    (value) => {
                      onEditFieldChange('weeklyTarget', value);
                    },
                    handleSaveRow,
                    onCancel,
                  )}
                </td>
                <td>
                  {renderBoundCell(
                    target.weeklyMax,
                    target.defaultMax,
                    target.nutrientUnit,
                    isEditing,
                    editValues.weeklyMax,
                    `${target.nutrientDisplayName} weekly maximum`,
                    isBusy,
                    (value) => {
                      onEditFieldChange('weeklyMax', value);
                    },
                    handleSaveRow,
                    onCancel,
                  )}
                </td>
                <td className="text-end">
                  {renderActionCell(
                    target,
                    isEditing,
                    isBusy,
                    isUpdating,
                    onStartEdit,
                    onSave,
                    onCancel,
                    onResetSingle,
                  )}
                </td>
              </tr>
            );
          })
        )}
      </tbody>
    </Table>
  </div>
);

const TargetManagerModal: FC<TargetManagerModalProps> = ({ show, onClose }) => {
  const { data: targets = [], isLoading } = useFetchTargetsQuery();
  const [updateTarget, { isLoading: isUpdating }] = useUpdateTargetMutation();
  const [resetTarget, { isLoading: isResettingOne }] = useResetTargetMutation();
  const [resetAllTargets, { isLoading: isResettingAll }] = useResetAllTargetsMutation();

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValues, setEditValues] = useState<EditTargetValues>(EMPTY_EDIT_VALUES);
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const [showChangedOnly, setShowChangedOnly] = useState(false);

  const isBusy = isUpdating || isResettingOne || isResettingAll;
  const changedCount = targets.filter((target) => target.isChanged).length;
  const visibleTargets = showChangedOnly ? targets.filter((target) => target.isChanged) : targets;

  const handleStartEdit = (target: UserNutrientTarget): void => {
    setEditingId(target.id);
    setEditValues({
      weeklyMin: target.weeklyMin === null ? '' : String(target.weeklyMin),
      weeklyTarget: target.weeklyTarget === null ? '' : String(target.weeklyTarget),
      weeklyMax: target.weeklyMax === null ? '' : String(target.weeklyMax),
    });
  };

  const handleEditFieldChange = (field: keyof EditTargetValues, value: string): void => {
    setEditValues((previousValues) => ({
      ...previousValues,
      [field]: value,
    }));
  };

  const handleCancel = (): void => {
    setEditingId(null);
    setEditValues(EMPTY_EDIT_VALUES);
  };

  const handleModalClose = (): void => {
    setConfirmResetAll(false);
    setShowChangedOnly(false);
    handleCancel();
    onClose();
  };

  const handleSave = async (target: UserNutrientTarget): Promise<void> => {
    const parsedResult = parseEditBounds(editValues);
    if (!parsedResult.ok) {
      toast.warn(parsedResult.error);
      return;
    }

    try {
      await updateTarget({
        id: target.id,
        data: {
          nutrient: target.nutrient,
          ...parsedResult.bounds,
        },
      }).unwrap();
      toast.success(`Updated ${target.nutrientDisplayName} target!`);
      handleCancel();
    } catch (error) {
      console.error('Failed to update target:', error);
      toast.error('Failed to update target. Please try again.');
    }
  };

  const handleResetSingle = async (target: UserNutrientTarget): Promise<void> => {
    try {
      await resetTarget(target.id).unwrap();
      if (editingId === target.id) {
        handleCancel();
      }
      toast.success(`Reset ${target.nutrientDisplayName} target to default.`);
    } catch (error) {
      console.error('Failed to reset target:', error);
      toast.error(`No default configured for ${target.nutrientDisplayName}.`);
    }
  };

  const handleResetAll = async (): Promise<void> => {
    try {
      await resetAllTargets().unwrap();
      setConfirmResetAll(false);
      setShowChangedOnly(false);
      handleCancel();
      toast.success('Reset all nutrient targets to defaults.');
    } catch (error) {
      console.error('Failed to reset all targets:', error);
      toast.error('Failed to reset targets. Please try again.');
    }
  };

  let content: ReactNode;

  if (isLoading) {
    content = (
      <div className="text-center py-4">
        <Spinner animation="border" size="sm" className="me-2" />
        <span className="text-muted small">Loading targets...</span>
      </div>
    );
  } else if (targets.length === 0) {
    content = (
      <div className="text-center py-4 text-muted small bg-light rounded border">
        No nutrient targets found.
      </div>
    );
  } else {
    content = (
      <>
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <ButtonGroup size="sm">
            <Button
              variant={showChangedOnly ? 'outline-secondary' : 'primary'}
              onClick={() => {
                setShowChangedOnly(false);
              }}
            >
              All ({targets.length})
            </Button>
            <Button
              variant={showChangedOnly ? 'primary' : 'outline-secondary'}
              onClick={() => {
                setShowChangedOnly(true);
              }}
            >
              Changed ({changedCount})
            </Button>
          </ButtonGroup>
          <span className="small text-muted">{getChangedSummaryText(changedCount)}</span>
        </div>
        {renderTargetsTable(
          visibleTargets,
          editingId,
          editValues,
          isBusy,
          isUpdating,
          handleEditFieldChange,
          handleStartEdit,
          handleSave,
          handleCancel,
          handleResetSingle,
        )}
      </>
    );
  }

  return (
    <Modal show={show} onHide={handleModalClose} size="xl" centered>
      <Modal.Header closeButton>
        <Modal.Title className="h5 d-flex align-items-center gap-2">
          <i className="bi bi-bullseye text-primary"></i>
          <span>Manage Weekly Nutrient Targets</span>
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="p-3">{content}</Modal.Body>
      <Modal.Footer className="d-flex justify-content-between">
        <div>
          {targets.length > 0 &&
            (confirmResetAll ? (
              <div className="d-flex align-items-center gap-2">
                <span className="small text-danger fw-medium">Reset all to defaults?</span>
                <Button
                  variant="danger"
                  size="sm"
                  disabled={isBusy}
                  onClick={() => {
                    void handleResetAll();
                  }}
                >
                  Confirm
                </Button>
                <Button
                  variant="outline-secondary"
                  size="sm"
                  disabled={isBusy}
                  onClick={() => {
                    setConfirmResetAll(false);
                  }}
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <Button
                variant={changedCount > 0 ? 'outline-danger' : 'outline-secondary'}
                size="sm"
                disabled={isBusy || changedCount === 0}
                onClick={() => {
                  setConfirmResetAll(true);
                }}
              >
                <i className="bi bi-arrow-counterclockwise me-1"></i>{' '}
                {changedCount > 0
                  ? `Reset All to Defaults (${String(changedCount)})`
                  : 'Reset All to Defaults'}
              </Button>
            ))}
        </div>
        <Button variant="secondary" disabled={isBusy} onClick={handleModalClose}>
          Done
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default TargetManagerModal;
