export const APPLICATION_STATUSES = [
  'Applied',
  'Assessment',
  'Interview',
  'Rejected',
  'Selected',
];

export const STATUS_META = {
  Applied: {
    label: 'Applied',
    className: 'status-badge status-applied',
    barColor: '#3b82f6',
  },
  Assessment: {
    label: 'Assessment',
    className: 'status-badge status-assessment',
    barColor: '#f59e0b',
  },
  Interview: {
    label: 'Interview',
    className: 'status-badge status-interview',
    barColor: '#8b5cf6',
  },
  Selected: {
    label: 'Selected',
    className: 'status-badge status-selected',
    barColor: '#10b981',
  },
  Rejected: {
    label: 'Rejected',
    className: 'status-badge status-rejected',
    barColor: '#f43f5e',
  },
};

export const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const toDateInputValue = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
};
