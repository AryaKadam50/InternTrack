import { STATUS_META } from '../constants/statuses.js';

export const StatusBadge = ({ status }) => {
  const meta = STATUS_META[status] || STATUS_META.Applied;
  return <span className={meta.className}>{meta.label}</span>;
};
