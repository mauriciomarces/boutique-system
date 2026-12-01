import type { ReactNode } from "react";

type FormActionsProps = {
  onCancel?: () => void;
  cancelLabel?: string;
  submitLabel: string;
  submittingLabel?: string;
  submitting?: boolean;
  disabled?: boolean;
  secondaryActions?: ReactNode;
};

export default function FormActions({
  onCancel,
  cancelLabel = "Cancelar",
  submitLabel,
  submittingLabel = "Guardando...",
  submitting,
  disabled,
  secondaryActions,
}: FormActionsProps) {
  return (
    <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
      {secondaryActions}
      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="min-h-11 rounded-xl border theme-border px-4 py-2.5 text-sm font-medium theme-text disabled:opacity-40"
        >
          {cancelLabel}
        </button>
      )}
      <button
        type="submit"
        disabled={submitting || disabled}
        className="min-h-11 theme-button-dark rounded-xl px-5 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? submittingLabel : submitLabel}
      </button>
    </div>
  );
}
