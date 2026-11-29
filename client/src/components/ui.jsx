import { useEffect, useRef, useState } from "react";
import { X, ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";

// --- monogram tile (stands in for a company logo) ---------------------------
export function Monogram({ name, size = 40, logo = "" }) {
  const initials = name
    .replace(/[^A-Za-z ]/g, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

  if (logo) {
    return (
      <img
        src={logo}
        alt={name}
        style={{ width: size, height: size }}
        className="rounded-lg object-contain bg-white border border-slate-200"
      />
    );
  }

  return (
    <div
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      className="rounded-lg bg-navy text-teal-300 font-bold grid place-items-center tracking-tight shrink-0"
    >
      {initials}
    </div>
  );
}

// --- status pill ------------------------------------------------------------
const tones = {
  green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
  red: "bg-rose-50 text-rose-700 ring-rose-200",
  slate: "bg-slate-100 text-slate-600 ring-slate-200",
  navy: "bg-navy/5 text-navy ring-navy/15",
};

export function Pill({ tone = "slate", children }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

// --- card -------------------------------------------------------------------
export function Card({ title, desc, action, children, className = "" }) {
  return (
    <section
      className={`bg-white rounded-xl border border-slate-200 ${className}`}
    >
      {(title || action) && (
        <header className="flex items-start justify-between gap-4 px-5 py-4 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-semibold text-navy">{title}</h2>
            {desc && <p className="text-xs text-slate-500 mt-0.5">{desc}</p>}
          </div>
          {action}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

// --- form controls ----------------------------------------------------------
const inputBase =
  "w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-navy focus:ring-2 focus:ring-navy/15 disabled:bg-slate-50 disabled:text-slate-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none";

// --- calendar date picker (Monday-first, works on phones) --------------------
const pad2 = (n) => String(n).padStart(2, "0");
const isoOf = (y, m, d) => `${y}-${pad2(m + 1)}-${pad2(d)}`;
const parseIso = (s) => {
  if (!s) return null;
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const todayIso = () => {
  const t = new Date();
  return isoOf(t.getFullYear(), t.getMonth(), t.getDate());
};
const fmtDate = (s) => {
  const d = parseIso(s);
  return d ? d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "";
};
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function DatePicker({ value, onChange, min, max, disabled = false, placeholder = "Pick a date" }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("days");
  const [view, setView] = useState(() => {
    const d = parseIso(value) || new Date();
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function toggle() {
    if (disabled) return;
    if (!open) {
      const d = parseIso(value) || new Date();
      setView({ y: d.getFullYear(), m: d.getMonth() });
      setMode("days");
    }
    setOpen((o) => !o);
  }

  const shift = (delta) =>
    setView((v) => {
      const d = new Date(v.y, v.m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  // arrows: months in day view, years in month view, 12-year windows in year view
  const step = (dir) => {
    if (mode === "days") return shift(dir);
    const jump = mode === "years" ? 12 * dir : dir;
    setView((v) => ({ ...v, y: v.y + jump }));
  };

  const isOff = (iso) => (min && iso < min) || (max && iso > max);
  const pick = (iso) => {
    if (isOff(iso)) return;
    onChange?.(iso);
    setOpen(false);
  };

  // Monday-first grid
  const firstWeekday = (new Date(view.y, view.m, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const cells = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7) cells.push(null);

  const today = todayIso();

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={toggle}
        disabled={disabled}
        className={`${inputBase} flex items-center justify-between gap-2 text-left disabled:cursor-not-allowed`}
      >
        <span className={value ? "" : "text-slate-400"}>{value ? fmtDate(value) : placeholder}</span>
        <CalendarDays size={16} className="shrink-0 text-slate-400" />
      </button>

      {open && (
        <div className="absolute left-0 z-40 mt-1.5 w-full min-w-[17rem] rounded-xl border border-slate-200 bg-white p-3 shadow-xl sm:w-72">
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous"
              className="grid h-9 w-9 place-items-center rounded-full text-slate-500 hover:bg-slate-100"
            >
              <ChevronLeft size={18} />
            </button>
            {mode === "days" && (
              <button
                type="button"
                onClick={() => setMode("months")}
                className="rounded-md px-3 py-1 text-sm font-semibold text-navy hover:bg-slate-100"
                title="Choose month and year"
              >
                {new Date(view.y, view.m, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
              </button>
            )}
            {mode === "months" && (
              <button
                type="button"
                onClick={() => setMode("years")}
                className="rounded-md px-3 py-1 text-sm font-semibold text-navy hover:bg-slate-100"
                title="Choose year"
              >
                {view.y}
              </button>
            )}
            {mode === "years" && (
              <span className="px-3 py-1 text-sm font-semibold text-navy">
                {view.y - 5} – {view.y + 6}
              </span>
            )}
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next"
              className="grid h-9 w-9 place-items-center rounded-full text-slate-500 hover:bg-slate-100"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          {mode === "years" ? (
            <div className="grid grid-cols-3 gap-2 py-1">
              {Array.from({ length: 12 }, (_, i) => view.y - 5 + i).map((yr) => {
                const active = yr === view.y;
                return (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => {
                      setView((v) => ({ ...v, y: yr }));
                      setMode("months");
                    }}
                    className={`rounded-lg py-2.5 text-sm font-medium tabular-nums transition ${
                      active ? "bg-navy text-white" : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {yr}
                  </button>
                );
              })}
            </div>
          ) : mode === "months" ? (
            <div className="grid grid-cols-3 gap-2 py-1">
              {MONTHS_SHORT.map((name, idx) => {
                const active = idx === view.m;
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => {
                      setView((v) => ({ ...v, m: idx }));
                      setMode("days");
                    }}
                    className={`rounded-lg py-2.5 text-sm font-medium transition ${
                      active ? "bg-navy text-white" : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-7 gap-1 pb-1 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                {WEEKDAYS.map((w) => (
                  <div key={w}>{w.slice(0, 2)}</div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {cells.map((d, i) => {
                  if (!d) return <div key={i} />;
                  const iso = isoOf(view.y, view.m, d);
                  const off = isOff(iso);
                  const selected = iso === value;
                  const isToday = iso === today;
                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={off}
                      onClick={() => pick(iso)}
                      className={`h-10 rounded-lg text-sm tabular-nums transition ${
                        selected
                          ? "bg-navy font-semibold text-white"
                          : isToday
                          ? "font-semibold text-navy ring-1 ring-teal-400"
                          : off
                          ? "cursor-not-allowed text-slate-300"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
            <button
              type="button"
              onClick={() => {
                onChange?.("");
                setOpen(false);
              }}
              className="rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-rose-600"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => pick(today)}
              className="rounded-md px-2 py-1 text-xs font-semibold text-navy hover:bg-slate-100"
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder = "",
  hint = "",
  span = 1,
  required = false,
  maxLength,
  kind,
  expect,
  ...rest
}) {
  const isNum = type === "number";
  // Number fields start blank instead of showing a pre-filled 0.
  const shown = isNum
    ? (value === 0 || value === null || value === undefined ? "" : value)
    : (value ?? "");
  // Text boxes take up to 50 characters unless a field sets its own limit.
  const limit = maxLength ?? (isNum || type === "date" ? undefined : 50);
  // each field only accepts the characters it should hold
  const SANITIZE = {
    digits: (v) => v.replace(/\D/g, ""),
    letters: (v) => v.replace(/[^A-Za-z .'-]/g, ""),
    upper: (v) => v.toUpperCase(),
  };
  const sanitize = (kind && SANITIZE[kind]) || ((v) => v);
  const note = hint || (expect ? `Format: ${expect}` : "");
  if (type === "date") {
    return (
      <div className={span === 2 ? "sm:col-span-2" : ""}>
        <span className="block text-xs font-medium text-slate-600 mb-1.5">
          {label}
          {required && <span className="ml-0.5 text-lg font-bold leading-none text-rose-500">*</span>}
        </span>
        <DatePicker
          value={value || ""}
          onChange={onChange}
          min={rest.min}
          max={rest.max}
          disabled={rest.disabled}
        />
        {note && <span className="block text-xs text-slate-400 mt-1">{note}</span>}
      </div>
    );
  }
  return (
    <label className={span === 2 ? "sm:col-span-2" : ""}>
      <span className="block text-xs font-medium text-slate-600 mb-1.5">
        {label}
        {required && <span className="ml-0.5 text-lg font-bold leading-none text-rose-500">*</span>}
      </span>
      <input
        type={type}
        value={shown}
        placeholder={placeholder}
        onChange={(e) => onChange?.(sanitize(e.target.value))}
        onWheel={isNum ? (e) => e.currentTarget.blur() : undefined}
        className={inputBase}
        maxLength={limit}
        {...rest}
      />
      {note && <span className="block text-xs text-slate-400 mt-1">{note}</span>}
    </label>
  );
}

export function Select({ label, value, onChange, options = [], span = 1, required = false }) {
  return (
    <label className={span === 2 ? "sm:col-span-2" : ""}>
      <span className="block text-xs font-medium text-slate-600 mb-1.5">
        {label}
        {required && <span className="ml-0.5 text-lg font-bold leading-none text-rose-500">*</span>}
      </span>
      <select
        value={value ?? ""}
        onChange={(e) => onChange?.(e.target.value)}
        className={inputBase}
      >
        {options.map((o) => {
          const val = typeof o === "string" ? o : o.value;
          const lbl = typeof o === "string" ? o : o.label;
          return (
            <option key={val} value={val}>
              {lbl}
            </option>
          );
        })}
      </select>
    </label>
  );
}

export function Toggle({ label, hint, checked, onChange }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <div>
        <div className="text-sm font-medium text-slate-700">{label}</div>
        {hint && <div className="text-xs text-slate-500 mt-0.5">{hint}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange?.(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition focus:outline-none focus-visible:ring-2 focus-visible:ring-navy/40 ${
          checked ? "bg-navy" : "bg-slate-300"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
            checked ? "left-[22px]" : "left-0.5"
          }`}
        />
      </button>
    </div>
  );
}

export function Grid({ children, cols = 2 }) {
  return (
    <div
      className={`grid gap-x-5 gap-y-4 ${
        cols === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"
      }`}
    >
      {children}
    </div>
  );
}

// --- buttons ----------------------------------------------------------------
export function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  ...rest
}) {
  const variants = {
    primary: "bg-navy text-white hover:bg-navy/90",
    accent: "bg-gradient-to-r from-teal-500 to-teal-400 text-white font-semibold shadow-md shadow-teal-500/20 hover:brightness-105",
    ghost: "bg-white text-slate-700 border border-slate-300 hover:bg-slate-50",
    subtle: "bg-slate-100 text-slate-700 hover:bg-slate-200",
    danger: "bg-white text-rose-600 border border-rose-200 hover:bg-rose-50",
  };
  const sizes = {
    sm: "px-2.5 py-1.5 text-xs",
    md: "px-4 py-2 text-sm",
  };
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-md font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-navy/40 disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

// --- modal ------------------------------------------------------------------
export function Modal({ open, title, desc, onClose, children, footer }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-navy/50 backdrop-blur-[2px] sm:items-center sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:max-w-lg sm:rounded-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 pb-4 pt-5 sm:px-6">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-navy">{title}</h2>
            {desc && <p className="mt-1 text-sm text-slate-500">{desc}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && (
          <footer className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3 sm:flex-row sm:justify-end sm:px-6">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}

// Shared backdrop + panel for drawers and dialogs. Taps outside or Esc close it.
export function Overlay({ onClose, align = "center", panelClassName = "", children }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const layout =
    align === "right"
      ? "justify-end"
      : "items-end justify-center sm:items-center sm:p-6";
  return (
    <div
      className={`fixed inset-0 z-50 flex bg-navy/50 backdrop-blur-[2px] ${layout}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`flex flex-col overflow-hidden bg-white shadow-2xl ${panelClassName}`}
      >
        {children}
      </div>
    </div>
  );
}

// --- month and year picker (replaces the old ‹ Month Year › strips) ----------
export function MonthPicker({ year, month, onChange, yearOnly = false }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState(yearOnly ? "years" : "months");
  const [viewYear, setViewYear] = useState(year);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function toggle() {
    if (!open) {
      setViewYear(year);
      setMode(yearOnly ? "years" : "months");
    }
    setOpen((o) => !o);
  }

  function shift(dir) {
    if (yearOnly) return onChange?.(year + dir, month);
    let m = month + dir;
    let y = year;
    if (m < 1) { m = 12; y -= 1; }
    if (m > 12) { m = 1; y += 1; }
    onChange?.(y, m);
  }

  const label = yearOnly
    ? String(year)
    : new Date(year, month - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  const years = Array.from({ length: 12 }, (_, i) => viewYear - 5 + i);

  function pickMonth(idx) {
    onChange?.(viewYear, idx + 1);
    setOpen(false);
  }
  function pickYear(yr) {
    if (yearOnly) {
      onChange?.(yr, month);
      setOpen(false);
    } else {
      setViewYear(yr);
      setMode("months");
    }
  }

  return (
    <div ref={rootRef} className="relative inline-block">
      <div className="flex items-center overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm">
        <button
          type="button"
          onClick={() => shift(-1)}
          aria-label="Previous"
          className="px-3 py-2 text-slate-500 transition hover:bg-slate-50 hover:text-navy"
        >
          <ChevronLeft size={16} />
        </button>
        <button
          type="button"
          onClick={toggle}
          title="Choose month and year"
          className="min-w-44 px-3 py-2 text-center text-sm font-semibold text-navy transition hover:bg-slate-50"
        >
          {label}
        </button>
        <button
          type="button"
          onClick={() => shift(1)}
          aria-label="Next"
          className="px-3 py-2 text-slate-500 transition hover:bg-slate-50 hover:text-navy"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {open && (
        <div className="absolute right-0 z-40 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setViewYear((v) => v - (mode === "years" ? 12 : 1))}
              aria-label="Previous"
              className="grid h-9 w-9 place-items-center rounded-full text-slate-500 hover:bg-slate-100"
            >
              <ChevronLeft size={18} />
            </button>
            {mode === "months" ? (
              <button
                type="button"
                onClick={() => setMode("years")}
                className="rounded-md px-3 py-1 text-sm font-semibold text-navy hover:bg-slate-100"
              >
                {viewYear}
              </button>
            ) : (
              <span className="px-3 py-1 text-sm font-semibold text-navy">
                {years[0]} – {years[11]}
              </span>
            )}
            <button
              type="button"
              onClick={() => setViewYear((v) => v + (mode === "years" ? 12 : 1))}
              aria-label="Next"
              className="grid h-9 w-9 place-items-center rounded-full text-slate-500 hover:bg-slate-100"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          {mode === "years" ? (
            <div className="grid grid-cols-3 gap-2">
              {years.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => pickYear(yr)}
                  className={`rounded-lg py-2.5 text-sm font-medium tabular-nums transition ${
                    yr === year ? "bg-navy text-white" : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {yr}
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {MONTHS_SHORT.map((name, idx) => {
                const active = viewYear === year && idx + 1 === month;
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => pickMonth(idx)}
                    className={`rounded-lg py-2.5 text-sm font-medium transition ${
                      active ? "bg-navy text-white" : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// --- readiness meter --------------------------------------------------------
export function ReadinessBar({ value, showLabel = true }) {
  const tone =
    value === 100 ? "bg-emerald-500" : value >= 70 ? "bg-amber" : "bg-rose-500";
  return (
    <div className="flex items-center gap-2.5">
      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-200">
        <div
          className={`h-full rounded-full transition-all ${tone}`}
          style={{ width: `${value}%` }}
        />
      </div>
      {showLabel && (
        <span className="text-xs font-medium tabular-nums text-slate-600">
          {value}%
        </span>
      )}
    </div>
  );
}
