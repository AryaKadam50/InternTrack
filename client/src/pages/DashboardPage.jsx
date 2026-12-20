import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Briefcase,
  Calendar,
  Clock,
  Layers,
  Plus,
  RefreshCw,
} from 'lucide-react';
import {
  APPLICATION_STATUSES,
  STATUS_META,
  formatDate,
} from '../constants/statuses.js';
import { applicationsApi, getApiErrorMessage } from '../services/api.js';
import { useAuth } from '../hooks/useAuth.js';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { ApplicationModal } from '../components/ApplicationModal.jsx';

export const DashboardPage = () => {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState(null);

  const reloadApplications = () => {
    setLoading(true);
    setError('');
    setRefreshKey((k) => k + 1);
  };

  useEffect(() => {
    let active = true;
    applicationsApi
      .list()
      .then((data) => {
        if (!active) return;
        setApplications(data.applications || []);
        setError('');
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load dashboard data.'));
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const stats = useMemo(() => {
    const counts = Object.fromEntries(APPLICATION_STATUSES.map((s) => [s, 0]));
    for (const app of applications) {
      if (counts[app.status] !== undefined) {
        counts[app.status] += 1;
      }
    }
    const total = applications.length;
    const active = counts.Applied + counts.Assessment + counts.Interview;
    return {
      total,
      active,
      interviews: counts.Interview,
      selected: counts.Selected,
      counts,
    };
  }, [applications]);

  const upcomingInterviews = useMemo(() => {
    return applications
      .filter((app) => Boolean(app.interviewDate))
      .sort((a, b) => new Date(a.interviewDate) - new Date(b.interviewDate))
      .slice(0, 5);
  }, [applications]);

  const recentApplications = useMemo(() => applications.slice(0, 5), [applications]);

  const handleSaved = () => {
    setModalOpen(false);
    setEditingApp(null);
    reloadApplications();
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            Welcome back{user?.name ? `, ${user.name.split(' ')[0]}` : ''}
          </h1>
          <p className="page-subtitle">
            Live overview of your internship applications and interview schedule.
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
          <span>New Application</span>
        </button>
      </div>

      {loading && (
        <div className="state-card">
          <div className="spinner" aria-hidden="true" />
          <p>Loading your dashboard metrics...</p>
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

      {!loading && !error && (
        <>
          <section className="kpi-grid" aria-label="Application statistics">
            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">Total Applications</span>
                <span className="kpi-icon kpi-icon-indigo">
                  <Briefcase size={18} />
                </span>
              </div>
              <div className="kpi-value">{stats.total}</div>
              <div className="kpi-hint">All tracked roles</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">Active Pipeline</span>
                <span className="kpi-icon kpi-icon-blue">
                  <Layers size={18} />
                </span>
              </div>
              <div className="kpi-value">{stats.active}</div>
              <div className="kpi-hint">Applied, Assessment &amp; Interview</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">In Interview</span>
                <span className="kpi-icon kpi-icon-purple">
                  <Calendar size={18} />
                </span>
              </div>
              <div className="kpi-value">{stats.interviews}</div>
              <div className="kpi-hint">
                {upcomingInterviews.length} scheduled interview date
                {upcomingInterviews.length === 1 ? '' : 's'}
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">Offers Selected</span>
                <span className="kpi-icon kpi-icon-green">
                  <Award size={18} />
                </span>
              </div>
              <div className="kpi-value">{stats.selected}</div>
              <div className="kpi-hint">Accepted / Selected roles</div>
            </div>
          </section>

          {stats.total === 0 ? (
            <div className="state-card empty-state">
              <Briefcase size={32} className="empty-icon" />
              <h2>No applications tracked yet</h2>
              <p>
                Add your first internship application to start monitoring your
                progress and upcoming interviews.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setEditingApp(null);
                  setModalOpen(true);
                }}
              >
                <Plus size={16} />
                <span>Add your first application</span>
              </button>
            </div>
          ) : (
            <div className="dashboard-grid">
              <section className="panel">
                <div className="panel-header">
                  <h2 className="panel-title">Pipeline Breakdown</h2>
                  <Link to="/applications" className="panel-link">
                    View all
                  </Link>
                </div>
                <div className="breakdown-list">
                  {APPLICATION_STATUSES.map((status) => {
                    const count = stats.counts[status];
                    const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                    const meta = STATUS_META[status];

                    return (
                      <Link
                        key={status}
                        to={`/applications?status=${encodeURIComponent(status)}`}
                        className="breakdown-row"
                      >
                        <div className="breakdown-meta">
                          <StatusBadge status={status} />
                          <span className="breakdown-count">
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div className="progress-track">
                          <div
                            className="progress-fill"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: meta.barColor,
                            }}
                          />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>

              <section className="panel">
                <div className="panel-header">
                  <h2 className="panel-title">Interview Schedule</h2>
                  <span className="panel-badge">{upcomingInterviews.length}</span>
                </div>

                {upcomingInterviews.length === 0 ? (
                  <p className="panel-empty">
                    No interview dates scheduled yet. Edit an application to add
                    an interview date.
                  </p>
                ) : (
                  <div className="mini-list">
                    {upcomingInterviews.map((app) => (
                      <div key={app._id} className="mini-item">
                        <div className="mini-item-main">
                          <div className="mini-item-title">
                            <strong>{app.company}</strong> · {app.role}
                          </div>
                          {app.notes && (
                            <p className="mini-item-notes">{app.notes}</p>
                          )}
                        </div>
                        <div className="mini-item-right">
                          <span className="date-chip">
                            <Clock size={13} />
                            {formatDate(app.interviewDate)}
                          </span>
                          <StatusBadge status={app.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="panel panel-wide">
                <div className="panel-header">
                  <h2 className="panel-title">Recent Applications</h2>
                  <Link to="/applications" className="panel-link">
                    Manage applications
                  </Link>
                </div>

                <div className="mini-list">
                  {recentApplications.map((app) => (
                    <div key={app._id} className="mini-item">
                      <div className="mini-item-main">
                        <div className="mini-item-title">
                          <strong>{app.company}</strong> · {app.role}
                        </div>
                        <div className="mini-item-sub">
                          Applied {formatDate(app.applicationDate)}
                          {app.interviewDate
                            ? ` · Interview ${formatDate(app.interviewDate)}`
                            : ''}
                        </div>
                        {app.notes && (
                          <p className="mini-item-notes">{app.notes}</p>
                        )}
                      </div>
                      <div className="mini-item-right">
                        <StatusBadge status={app.status} />
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => {
                            setEditingApp(app);
                            setModalOpen(true);
                          }}
                        >
                          Edit
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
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
    </div>
  );
};
