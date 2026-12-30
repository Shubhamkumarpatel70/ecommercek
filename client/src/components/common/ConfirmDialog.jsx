import { Modal } from './Modal';
import { Spinner } from './Spinner';

export const ConfirmDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm action',
  message,
  confirmLabel = 'Confirm',
  variant = 'danger',
  isLoading = false,
}) => {
  const btnClass =
    variant === 'danger'
      ? 'inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60'
      : 'btn-primary py-2';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-md">
      <p className="text-sm text-slate-600">{message}</p>
      <div className="mt-6 flex justify-end gap-3">
        <button type="button" onClick={onClose} disabled={isLoading} className="btn-secondary py-2">
          Cancel
        </button>
        <button type="button" onClick={onConfirm} disabled={isLoading} className={btnClass}>
          {isLoading ? <Spinner size="sm" /> : confirmLabel}
        </button>
      </div>
    </Modal>
  );
};
