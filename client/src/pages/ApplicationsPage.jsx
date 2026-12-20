import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Briefcase,
  Calendar,
  FileText,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { APPLICATION_STATUSES, formatDate } from '../constants/statuses.js';
import { applicationsApi, getApiErrorMessage } from '../services/api.js';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { ApplicationModal } from '../components/ApplicationModal.jsx';
import { DeleteConfirmModal } from '../components/DeleteConfirmModal.jsx';

export const ApplicationsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus = searchParams.get('status') || '';

  const [statusFilter, setStatusFilter] = useState(
    APPLICATION_STATUSES.includes(initialStatus) ? initialStatus : ''
  );
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState(null);
  const [deletingApp, setDeletingApp] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      const next = searchInput.trim();
      if (next !== debouncedSearch) {
        setLoading(true);
        setDebouncedSearch(next);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput, debouncedSearch]);

  const reloadApplications = () => {
    setLoading(true);
    setError('');
    setRefreshKey((k) => k + 1);
  };

  const handleStatusChange = (nextStatus) => {
    setLoading(true);
    setStatusFilter(nextStatus);
    if (nextStatus) {
      setSearchParams({ status: nextStatus });
    } else {
      setSearchParams({});
    }
  };

  useEffect(() => {
    let active = true;
    applicationsApi
      .list({
        status: statusFilter,
        search: debouncedSearch,
      })
      .then((data) => {
        if (!active) return;
        setApplications(data.applications || []);
        setError('');
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load applications.'));
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [statusFilter, debouncedSearch, refreshKey]);

  const handleSaved = () => {
    setModalOpen(false);
    setEditingApp(null);
    reloadApplications();
  };

  const handleDeleted = () => {
    setDeletingApp(null);
    reloadApplications();
  };

  const hasActiveFilters = Boolean(statusFilter || debouncedSearch);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Applications</h1>
          <p className="page-subtitle">
            Search, filter, and manage all your internship applications.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setEditingApp(null);
            setModalOpen(true);
          }}
        >
          <Plus size={16} />
          <span>Add Application</span>
        </button>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={16} className="search-icon" />
          <input
            type="search"
            aria-label="Search applications by company or role"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by company or role..."
          />
          {searchInput && (
            <button
              type="button"
              className="clear-search-btn"
              aria-label="Clear search"
              onClick={() => {
                setSearchInput('');
                if (debouncedSearch) {
                  setLoading(true);
                  setDebouncedSearch('');
                }
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="filter-pills" role="group" aria-label="Filter by status">
          <button
            type="button"
            className={`filter-pill ${statusFilter === '' ? 'filter-pill-active' : ''}`}
            onClick={() => handleStatusChange('')}
          >
            All
          </button>
          {APPLICATION_STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              className={`filter-pill ${
                statusFilter === status ? 'filter-pill-active' : ''
              }`}
              onClick={() => handleStatusChange(status)}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="state-card">
          <div className="spinner" aria-hidden="true" />
          <p>Loading applications...</p>
        </div>
      )}

      {!loading && error && (
        <div className="state-card state-error" role="alert">
          <p>{error}</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={reloadApplications}
          >
            <RefreshCw size={15} />
            <span>Retry</span>
          </button>
        </div>
      )}

      {!loading && !error && applications.length === 0 && (
        <div className="state-card empty-state">
          <Briefcase size={32} className="empty-icon" />
          <h2>
            {hasActiveFilters
              ? 'No matching applications'
              : 'No applications yet'}
          </h2>
          <p>
            {hasActiveFilters
              ? 'Try clearing your search term or status filter.'
              : 'Create your first application to start tracking your progress.'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setSearchInput('');
                setDebouncedSearch('');
                handleStatusChange('');
              }}
            >
              Clear filters
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditingApp(null);
                setModalOpen(true);
              }}
            >
              <Plus size={16} />
              <span>Add Application</span>
            </button>
          )}
        </div>
      )}

      {!loading && !error && applications.length > 0 && (
        <>
          <div className="results-bar">
            <span>
              Showing <strong>{applications.length}</strong> application
              {applications.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="table-card desktop-table">
            <table className="applications-table">
              <thead>
                <tr>
                  <th>Company &amp; Role</th>
                  <th>Status</th>
                  <th>Applied</th>
                  <th>Interview Date</th>
                  <th>Notes</th>
                  <th className="actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app._id}>
                    <td>
                      <div className="cell-company">{app.company}</div>
                      <div className="cell-role">{app.role}</div>
                    </td>
                    <td>
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="cell-date">
                      {formatDate(app.applicationDate)}
                    </td>
                    <td className="cell-date">
                      {app.interviewDate ? (
                        <span className="date-chip">
                          <Calendar size={13} />
                          {formatDate(app.interviewDate)}
                        </span>
                      ) : (
                        <span className="muted-dash">—</span>
                      )}
                    </td>
                    <td className="cell-notes">
                      {app.notes ? (
                        <span title={app.notes}>{app.notes}</span>
                      ) : (
                        <span className="muted-dash">No notes</span>
                      )}
                    </td>
                    <td className="actions-col">
                      <div className="row-actions">
                        <button
                          type="button"
                          className="icon-action-btn"
                          aria-label={`Edit ${app.company}`}
                          title="Edit application"
                          onClick={() => {
                            setEditingApp(app);
                            setModalOpen(true);
                          }}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-action-btn icon-action-danger"
                          aria-label={`Delete ${app.company}`}
                          title="Delete application"
                          onClick={() => setDeletingApp(app)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mobile-cards">
            {applications.map((app) => (
              <article key={app._id} className="app-mobile-card">
                <div className="app-mobile-top">
                  <div>
                    <h3 className="cell-company">{app.company}</h3>
                    <p className="cell-role">{app.role}</p>
                  </div>
                  <StatusBadge status={app.status} />
                </div>

                <div className="app-mobile-dates">
                  <span>Applied: {formatDate(app.applicationDate)}</span>
                  <span>
                    Interview:{' '}
                    {app.interviewDate ? formatDate(app.interviewDate) : '—'}
                  </span>
                </div>

                {app.notes && (
                  <div className="app-mobile-notes">
                    <FileText size={14} />
                    <span>{app.notes}</span>
                  </div>
                )}

                <div className="app-mobile-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setEditingApp(app);
                      setModalOpen(true);
                    }}
                  >
                    <Pencil size={14} />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger-outline btn-sm"
                    onClick={() => setDeletingApp(app)}
                  >
                    <Trash2 size={14} />
                    <span>Delete</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {modalOpen && (
        <ApplicationModal
          application={editingApp}
          onClose={() => {
            setModalOpen(false);
            setEditingApp(null);
          }}
          onSaved={handleSaved}
        />
      )}

      {deletingApp && (
        <DeleteConfirmModal
          application={deletingApp}
          onClose={() => setDeletingApp(null)}
          onDeleted={handleDeleted}
        />
      )}
    </div>
  );
};
