import { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { applicationsApi, getApiErrorMessage } from '../services/api.js';

export const DeleteConfirmModal = ({ application, onClose, onDeleted }) => {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const handleConfirm = async () => {
    setError('');
    setDeleting(true);
    try {
      await applicationsApi.remove(application._id);
      onDeleted(application._id);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete application.'));
      setDeleting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div className="modal-card modal-card-sm">
        <div className="modal-header">
          <div className="delete-heading">
            <div className="danger-icon">
              <Trash2 size={18} />
            </div>
            <h2 id="delete-modal-title" className="modal-title">
              Delete Application
            </h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close delete dialog"
          >
            <X size={18} />
          </button>
        </div>

        <p className="modal-body-text">
          Are you sure you want to delete your application to{' '}
          <strong>{application.company}</strong> for{' '}
          <strong>{application.role}</strong>? This action cannot be undone.
        </p>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={deleting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={handleConfirm}
            disabled={deleting}
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
};
