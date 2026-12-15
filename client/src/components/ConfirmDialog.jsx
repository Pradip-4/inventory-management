import Modal from './Modal';

export default function ConfirmDialog({
  open, title, message, confirmLabel = 'Confirm', danger = false, onConfirm, onClose,
}) {
  return (
    <Modal open={open} title={title} onClose={onClose}>
      <p>{message}</p>
      <div className="modal-actions">
        <button type="button" className="secondary" onClick={onClose}>Cancel</button>
        <button type="button" className={danger ? 'danger-solid' : ''} onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}