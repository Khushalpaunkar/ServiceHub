const Booking = require('../models/Booking');
const {
  BOOKING_STATUS,
  BLOCKING_STATUSES,
  ROLES,
} = require('../utils/constants');

// Returns [startOfDay, endOfDay] Date range for a given date.
function dayRange(dateValue) {
  const d = new Date(dateValue);
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
  const end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
  return [start, end];
}

// Converts "HH:MM" to minutes since midnight.
function toMinutes(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + m;
}

function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  const s1 = toMinutes(aStart);
  const e1 = toMinutes(aEnd);
  const s2 = toMinutes(bStart);
  const e2 = toMinutes(bEnd);
  return s1 < e2 && e1 > s2;
}

// Checks whether a provider already has a blocking booking overlapping the slot.
async function hasOverlap(providerId, scheduledDate, start, end, excludeId) {
  const [dayStart, dayEnd] = dayRange(scheduledDate);
  const query = {
    provider: providerId,
    scheduledDate: { $gte: dayStart, $lte: dayEnd },
    status: { $in: BLOCKING_STATUSES },
  };
  if (excludeId) query._id = { $ne: excludeId };

  const existing = await Booking.find(query).select('timeSlot').lean();
  return existing.some((b) =>
    rangesOverlap(start, end, b.timeSlot.start, b.timeSlot.end)
  );
}

// Allowed status transitions per role, keyed by current status.
const TRANSITIONS = {
  [ROLES.PROVIDER]: {
    [BOOKING_STATUS.PENDING]: [BOOKING_STATUS.ACCEPTED, BOOKING_STATUS.REJECTED],
    [BOOKING_STATUS.ACCEPTED]: [BOOKING_STATUS.IN_PROGRESS],
    [BOOKING_STATUS.IN_PROGRESS]: [BOOKING_STATUS.COMPLETED],
  },
  [ROLES.CUSTOMER]: {
    [BOOKING_STATUS.PENDING]: [BOOKING_STATUS.CANCELLED],
    [BOOKING_STATUS.ACCEPTED]: [BOOKING_STATUS.CANCELLED],
  },
};

function canTransition(role, currentStatus, nextStatus) {
  const map = TRANSITIONS[role];
  if (!map) return false;
  const allowed = map[currentStatus];
  if (!allowed) return false;
  return allowed.includes(nextStatus);
}

module.exports = {
  dayRange,
  toMinutes,
  rangesOverlap,
  hasOverlap,
  canTransition,
  TRANSITIONS,
};
