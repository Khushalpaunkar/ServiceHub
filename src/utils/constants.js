const ROLES = Object.freeze({
  CUSTOMER: 'customer',
  PROVIDER: 'provider',
  ADMIN: 'admin',
});

const ROLE_VALUES = Object.values(ROLES);

const BOOKING_STATUS = Object.freeze({
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
});

const BOOKING_STATUS_VALUES = Object.values(BOOKING_STATUS);

const BOOKING_STATUS_LABELS = Object.freeze({
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Rejected',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
});

// Statuses that reserve a provider's time slot for overlap protection.
const BLOCKING_STATUSES = Object.freeze([
  BOOKING_STATUS.PENDING,
  BOOKING_STATUS.ACCEPTED,
  BOOKING_STATUS.IN_PROGRESS,
]);

const APPROVAL_STATUS = Object.freeze({
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
});

const APPROVAL_STATUS_VALUES = Object.values(APPROVAL_STATUS);

const PRICE_UNITS = Object.freeze(['per visit', 'per hour', 'per service', 'per unit']);

const NAGPUR_LOCALITIES = Object.freeze([
  'Dharampeth',
  'Sadar',
  'Civil Lines',
  'Sitabuldi',
  'Ramdaspeth',
  'Manish Nagar',
  'Hudkeshwar',
  'Wardha Road',
  'Dharampeth Extension',
  'Pratap Nagar',
  'Gokulpeth',
  'Bajaj Nagar',
  'Trimurti Nagar',
  'Khamla',
  'Nandanvan',
]);

module.exports = {
  ROLES,
  ROLE_VALUES,
  BOOKING_STATUS,
  BOOKING_STATUS_VALUES,
  BOOKING_STATUS_LABELS,
  BLOCKING_STATUSES,
  APPROVAL_STATUS,
  APPROVAL_STATUS_VALUES,
  PRICE_UNITS,
  NAGPUR_LOCALITIES,
};
