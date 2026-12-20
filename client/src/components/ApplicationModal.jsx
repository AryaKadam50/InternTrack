import { useState } from 'react';
import { X } from 'lucide-react';
import {
  APPLICATION_STATUSES,
  toDateInputValue,
} from '../constants/statuses.js';
import { applicationsApi, getApiErrorMessage } from '../services/api.js';

export const ApplicationModal = ({
  application,
  onClose,
  onSaved,
}) => {
  const isEditing = Boolean(application);

  const [company, setCompany] = useState(application?.company || '');
  const [role, setRole] = useState(application?.role || '');
  const [status, setStatus] = useState(application?.status || 'Applied');
  const [applicationDate, setApplicationDate] = useState(
    toDateInputValue(application?.applicationDate || new Date().toISOString())
  );
  const [interviewDate, setInterviewDate] = useState(
    toDateInputValue(application?.interviewDate)
  );
  const [notes, setNotes] = useState(application?.notes || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!company.trim() || !role.trim()) {
      setError('Company and role are required.');
      return;
    }

    const payload = {
      company: company.trim(),
      role: role.trim(),
      status,
      notes: notes.trim(),
    };

    if (applicationDate) {
      payload.applicationDate = applicationDate;
    }

    if (interviewDate) {
      payload.interviewDate = interviewDate;
    } else if (isEditing) {
      payload.interviewDate = null;
    }

    setSubmitting(true);
    try {
      const result = isEditing
        ? await applicationsApi.update(application._id, payload)
        : await applicationsApi.create(payload);

      onSaved(result.application, isEditing);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save application.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="application-modal-title"
    >
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2 id="application-modal-title" className="modal-title">
              {isEditing ? 'Edit Application' : 'New Application'}
            </h2>
            <p className="modal-subtitle">
              {isEditing
                ? 'Update status, interview schedule, or notes.'
                : 'Track a new internship opportunity.'}
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="app-company">
                Company <span className="required-star">*</span>
              </label>
              <input
                id="app-company"
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Stripe"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="app-role">
                Role <span className="required-star">*</span>
              </label>
              <input
                id="app-role"
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Backend Engineering Intern"
                required
              />
            </div>
          </div>

          <div className="form-grid form-grid-3">
            <div className="form-field">
              <label htmlFor="app-status">Status</label>
              <select
                id="app-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                {APPLICATION_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="app-date">Application Date</label>
              <input
                id="app-date"
                type="date"
                value={applicationDate}
                onChange={(e) => setApplicationDate(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="app-interview-date">Interview Date</label>
              <input
                id="app-interview-date"
                type="date"
                value={interviewDate}
                onChange={(e) => setInterviewDate(e.target.value)}
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="app-notes">Notes</label>
            <textarea
              id="app-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Referral details, recruiter contact, prep notes..."
            />
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting
                ? isEditing
                  ? 'Saving...'
                  : 'Creating...'
                : isEditing
                  ? 'Save Changes'
                  : 'Create Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
