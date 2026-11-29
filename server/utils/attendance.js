// ---------------------------------------------------------------------------
// Attendance status codes and the monthly summary payroll consumes.
//
// A payslip prorates gross by payableDays / totalDays, so getting this
// summary right is what makes salary correct. Same logic used by the
// register UI and the payroll run.
// ---------------------------------------------------------------------------

// weight = how much of a day counts as PAID for salary
const STATUS = {
  P:  { label: "Present",     weight: 1,   paid: true },
  WO: { label: "Weekly off",  weight: 1,   paid: true },
  H:  { label: "Holiday",     weight: 1,   paid: true },
  PL: { label: "Paid leave",  weight: 1,   paid: true },
  HD: { label: "Half day",    weight: 0.5, paid: true },  // other half is LOP
  CO: { label: "Comp-off",    weight: 1,   paid: true },  // worked an off-day → +1 extra day
  A:  { label: "Absent (LOP)",weight: 0,   paid: false },
};

const STATUS_CODES = Object.keys(STATUS);
const isValidStatus = (s) => STATUS_CODES.includes(s);

const daysInMonth = (year, month) => new Date(year, month, 0).getDate();

const isoOf = (d) => (d ? new Date(d).toISOString().slice(0, 10) : null);

/**
 * The days that can count for this employee in the month: from the joining
 * date (or the 1st) up to today (or the month end). Days before joining and
 * days still to come are neither paid nor "unmarked".
 */
function workingWindow(year, month, doj, today) {
  const total = daysInMonth(year, month);
  const ym = `${year}-${String(month).padStart(2, "0")}`;
  const todayStr = today || new Date().toISOString().slice(0, 10);
  const dojStr = doj ? isoOf(doj) : null;

  let first = 1;
  if (dojStr) {
    const dojYm = dojStr.slice(0, 7);
    if (dojYm > ym) first = total + 1;                     // joins after this month
    else if (dojYm === ym) first = Number(dojStr.slice(8, 10));
  }

  let last = total;
  const todayYm = todayStr.slice(0, 7);
  if (todayYm < ym) last = 0;                              // month not started yet
  else if (todayYm === ym) last = Number(todayStr.slice(8, 10));

  return { first, last };
}

/**
 * @param marks   array of { date: 'YYYY-MM-DD', status }
 * @param year, month
 * @param otHours monthly overtime total
 * @param doj     joining date; days before it are ignored
 * @param today   'YYYY-MM-DD' override (defaults to today)
 */
function summarize(marks, { year, month, otHours = 0, doj = null, today = null }) {
  const total = daysInMonth(year, month);
  const { first, last } = workingWindow(year, month, doj, today);

  // only marks inside the working window count toward pay
  const inWindow = marks.filter((m) => {
    if (!m.date) return true;
    const d = Number(String(m.date).slice(8, 10));
    return d >= first && d <= last;
  });

  const count = { P: 0, A: 0, WO: 0, H: 0, PL: 0, HD: 0, CO: 0 };
  inWindow.forEach((m) => {
    if (count[m.status] !== undefined) count[m.status] += 1;
  });

  const marked =
    count.P + count.A + count.WO + count.H + count.PL + count.HD + count.CO;
  const eligible = Math.max(0, last - first + 1);
  const unmarked = Math.max(0, eligible - marked);

  // paid portion of the month (CO keeps the day whole, like a worked WO)
  const payableDays =
    count.P + count.WO + count.H + count.PL + count.CO + count.HD * 0.5;
  const lopDays = count.A + count.HD * 0.5;

  return {
    totalDays: total,
    presentDays: count.P,
    absentDays: count.A,
    weeklyOffDays: count.WO,
    holidayDays: count.H,
    paidLeaveDays: count.PL,
    halfDays: count.HD,
    compOffDays: count.CO,
    payableDays: Math.round(payableDays * 100) / 100,
    lopDays: Math.round(lopDays * 100) / 100,
    otHours: Math.round((otHours || 0) * 100) / 100,
    unmarked,
    complete: unmarked === 0,
  };
}

/** JS getDay() values that are weekly offs, from the employee's setting. */
function weeklyOffDays(weeklyOff) {
  switch (weeklyOff) {
    case "Sunday":
      return [0];
    case "Saturday and Sunday":
      return [0, 6];
    default:
      return []; // rotational / alternate handled manually
  }
}

module.exports = {
  STATUS,
  STATUS_CODES,
  isValidStatus,
  daysInMonth,
  summarize,
  weeklyOffDays,
  workingWindow,
};