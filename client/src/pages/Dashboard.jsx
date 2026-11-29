import { useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
  Users, Check, X, Wallet, CalendarCheck, CalendarOff, UserPlus, AlertTriangle,
  RefreshCw, ArrowRight, FileWarning, CalendarClock, PauseCircle, UserMinus, Clock,
} from "lucide-react";
import { dashboardApi, errorText } from "../lib/api";
import { Button, Pill } from "../components/ui";
import { Donut, BarChart } from "../components/charts";

const money = (n) => `₹ ${Math.round(n || 0).toLocaleString("en-IN")}`;
const lakh = (n) => {
  const v = Math.round(n || 0);
  if (v >= 10000000) return `₹${(v / 10000000).toFixed(2)}Cr`;
  if (v >= 100000) return `₹${(v / 100000).toFixed(2)}L`;
  return money(v);
};
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// colours from the PayNexa design
const NAVY = "#0b2545";
const TEAL = "#14b8a6";
const BLUE = "#1d6fd6";
const ORANGE = "#f59e0b";
const RED = "#e5484d";

export default function Dashboard() {
  const navigate = useNavigate();
  const outlet = useOutletContext() || {};
  const filterId = outlet.companyId ?? null;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      setData(await dashboardApi.overview());
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  // narrow the whole dashboard to the header's company when one is picked
  const view = useMemo(() => {
    if (!data) return null;
    if (!filterId) return data;
    const row = data.companies.find((c) => c.id === filterId);
    if (!row) return data;
    const name = row.name;
    const done = row.payrollStatus === "finalised" || row.payrollStatus === "paid";
    return {
      ...data,
      scopedTo: name,
      totals: {
        companies: 1,
        activeCompanies: row.status === "Active" ? 1 : 0,
        employees: row.headcount,
        payrollCost: row.payrollCost,
        payrollDone: done ? 1 : 0,
        payrollTotal: row.headcount > 0 ? 1 : 0,
      },
      companies: [row],
      todayAttendance: (data.todayAttendance || []).filter((x) => x.company === name),
      attention: {
        payrollPending: data.attention.payrollPending.filter((c) => c.id === filterId),
        joiners: data.attention.joiners.filter((j) => j.company === name),
        exits: data.attention.exits.filter((x) => x.company === name),
        expiringLicences: data.attention.expiringLicences.filter((l) => l.companyId === filterId),
        docAlerts: data.attention.docAlerts.filter((c) => c.id === filterId),
        salaryHold: (data.attention.salaryHold || []).filter((h) => h.company === name),
      },
    };
  }, [data, filterId]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-32 animate-pulse rounded-2xl bg-slate-200/60" />)}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-80 animate-pulse rounded-2xl bg-slate-200/60" />
          <div className="h-80 animate-pulse rounded-2xl bg-slate-200/60" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <AlertTriangle size={26} className="mx-auto mb-3 text-rose-400" />
        <p className="text-sm font-medium text-slate-700">{error}</p>
        <Button variant="ghost" className="mt-4" onClick={load}>
          <RefreshCw size={14} /> Try again
        </Button>
      </div>
    );
  }

  const { totals, companies, attention, period } = view;
  const todayAttendance = view.todayAttendance || [];
  const todayCounts = todayAttendance.reduce(
    (a, e) => {
      if (e.status === "P") a.present += 1;
      else if (e.status === "A") a.absent += 1;
      else if (!e.status) a.unmarked += 1;
      return a;
    },
    { present: 0, absent: 0, unmarked: 0 }
  );
  const monthLabel = `${MONTHS[period.month - 1]} ${period.year}`;

  // sum the per-company figures the server sends (already narrowed to the picked company)
  const attToday = companies.reduce(
    (a, c) => ({
      present: a.present + (c.attendance?.today?.present || 0),
      absent: a.absent + (c.attendance?.today?.absent || 0),
    }),
    { present: 0, absent: 0 }
  );
  const attMonth = companies.reduce(
    (a, c) => ({
      present: a.present + (c.attendance?.month?.present || 0),
      absent: a.absent + (c.attendance?.month?.absent || 0),
      halfDay: a.halfDay + (c.attendance?.month?.halfDay || 0),
      onLeave: a.onLeave + (c.attendance?.month?.onLeave || 0),
    }),
    { present: 0, absent: 0, halfDay: 0, onLeave: 0 }
  );
  const pay = companies.reduce(
    (a, c) => ({
      basic: a.basic + (c.payroll?.basic || 0),
      allowances: a.allowances + (c.payroll?.allowances || 0),
      deductions: a.deductions + (c.payroll?.deductions || 0),
      net: a.net + (c.payroll?.net || 0),
    }),
    { basic: 0, allowances: 0, deductions: 0, net: 0 }
  );
  const grossPay = pay.basic + pay.allowances;

  return (
    <div className="space-y-6">
      {/* stat cards */}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard tone="navy" icon={Users} value={totals.employees} label="Total Employees"
          onClick={() => navigate("/employees")} />
        <StatCard tone="teal" icon={Check} value={attToday.present} label="Present Today" />
        <StatCard tone="red" icon={X} value={attToday.absent} label="Absent Today" />
        <StatCard tone="blue" icon={Wallet} value={money(totals.payrollCost)} label="Payroll This Month"
          onClick={() => navigate("/salary")} />
      </div>

      {/* charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel icon={Wallet} title="Payroll Overview" subtitle={monthLabel}>
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-around">
            <Donut
              segments={[
                { label: "Basic Salary", value: pay.basic, color: NAVY },
                { label: "Allowances", value: pay.allowances, color: TEAL },
                { label: "Deductions", value: pay.deductions, color: ORANGE },
              ]}
              centerTop={lakh(grossPay)}
              centerBottom="Total Payroll"
            />
            <div className="w-full max-w-xs space-y-3 text-sm">
              <LegendRow color={NAVY} label="Basic Salary" value={money(pay.basic)} />
              <LegendRow color={TEAL} label="Allowances" value={money(pay.allowances)} />
              <LegendRow color={ORANGE} label="Deductions" value={money(pay.deductions)} />
              <div className="my-2 border-t border-slate-200" />
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#0b2545]">Net Pay</span>
                <span className="font-bold tabular-nums text-[#1d6fd6]">{money(pay.net)}</span>
              </div>
              {grossPay === 0 && (
                <p className="pt-1 text-xs text-slate-400">Run payroll for this month to see the split.</p>
              )}
            </div>
          </div>
        </Panel>

        <Panel icon={CalendarCheck} title="Attendance Summary" subtitle={monthLabel}>
          <BarChart
            bars={[
              { label: "Absent", value: attMonth.absent, color: NAVY },
              { label: "Present", value: attMonth.present, color: TEAL },
              { label: "Half Day", value: attMonth.halfDay, color: BLUE },
              { label: "On Leave", value: attMonth.onLeave, color: "#2dd4bf" },
            ]}
          />
        </Panel>
      </div>

      {/* today's attendance for every employee */}
      <Panel icon={CalendarCheck} title="Today's Attendance"
        subtitle={`${todayCounts.present} present · ${todayCounts.absent} absent · ${todayCounts.unmarked} not marked`}>
        {todayAttendance.length === 0 ? <Empty text="No active employees" /> : (
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {todayAttendance.map((e) => {
              const st = TODAY_STATUS[e.status] || TODAY_STATUS[""];
              return (
                <div key={e.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 px-3 py-2.5">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[#0b2545]">{e.name}</div>
                    <div className="truncate text-xs text-slate-400">
                      {e.code}{e.company ? ` · ${e.company}` : ""}
                    </div>
                  </div>
                  <Pill tone={st.tone}>{st.label}</Pill>
                </div>
              );
            })}
          </div>
        )}
      </Panel>

      {/* quick actions */}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <QuickAction tone="navy" icon={Users} label={["Manage", "Employees"]} onClick={() => navigate("/employees")} />
        <QuickAction tone="teal" icon={CalendarCheck} label={["Track", "Attendance"]} onClick={() => navigate("/attendance")} />
        <QuickAction tone="navy" icon={Wallet} label={["Process", "Payroll"]} onClick={() => navigate("/salary")} />
        <QuickAction tone="teal" icon={CalendarOff} label={["Manage", "Leaves"]} onClick={() => navigate("/leaves")} />
      </div>

      {/* attention lists */}
      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <Panel icon={Clock} title="Payroll status" subtitle={monthLabel}>
          <div className="divide-y divide-slate-100">
            {companies.map((c) => (
              <button key={c.id} onClick={() => navigate(`/companies/${c.id}`)}
                className="flex w-full items-center justify-between gap-3 py-2.5 text-left first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-[#0b2545]">{c.name}</div>
                  <div className="text-xs text-slate-400">{c.headcount} employees · {money(c.payrollCost)}/mo</div>
                </div>
                <Pill tone={PAY_TONE[c.payrollStatus] || "slate"}>{PAY_LABEL[c.payrollStatus] || "Not run"}</Pill>
              </button>
            ))}
            {companies.length === 0 && <Empty text="No companies yet." />}
          </div>
        </Panel>

        <Panel icon={UserPlus} title="Joining" subtitle={`${attention.joiners.length} in progress`}>
          {attention.joiners.length === 0 ? <Empty text="No joinings in progress" /> :
            attention.joiners.slice(0, 5).map((j) => (
              <Row key={j.id} icon={UserPlus} title={j.name} sub={`${j.company} · ${j.stage}`}
                right={j.daysOpen >= 7 ? <Pill tone="amber">{j.daysOpen}d</Pill> : null}
                onClick={() => navigate(`/joining/${j.id}`)} />
            ))}
        </Panel>

        <Panel icon={UserMinus} title="Exits" subtitle={`${attention.exits.length} in progress`}>
          {attention.exits.length === 0 ? <Empty text="No exits in progress" /> :
            attention.exits.slice(0, 5).map((x) => (
              <Row key={x.id} icon={UserMinus} title={x.name}
                sub={`${x.company}${x.lastWorkingDay ? ` · LWD ${x.lastWorkingDay}` : ""}`}
                right={x.daysLeft !== null && x.daysLeft >= 0 && x.daysLeft <= 14 ? <Pill tone="amber">{x.daysLeft}d</Pill> : null}
                onClick={() => navigate(`/exit/${x.id}`)} />
            ))}
        </Panel>

        {attention.payrollPending.length > 0 && (
          <Panel icon={Clock} title="Payroll pending" subtitle={`${attention.payrollPending.length} to run`}>
            {attention.payrollPending.map((c) => (
              <Row key={c.id} icon={Wallet} title={c.name} sub="Run payroll for this month"
                onClick={() => navigate("/salary")} />
            ))}
          </Panel>
        )}

        {attention.salaryHold?.length > 0 && (
          <Panel icon={PauseCircle} title="Salary on hold" subtitle={`${attention.salaryHold.length} employees`}>
            {attention.salaryHold.slice(0, 6).map((h) => (
              <Row key={h.id} icon={PauseCircle} title={h.name}
                sub={`${h.company}${h.reason ? ` · ${h.reason}` : ""}`} right={<Pill tone="red">Held</Pill>}
                onClick={() => navigate(`/employees/${h.id}`)} />
            ))}
          </Panel>
        )}

        <Panel icon={CalendarClock} title="Licences expiring" subtitle="next 60 days">
          {attention.expiringLicences.length === 0 ? <Empty text="Nothing expiring soon" /> :
            attention.expiringLicences.slice(0, 5).map((l, i) => (
              <Row key={i} icon={CalendarClock} title={l.licence} sub={`${l.company} · ${l.validTill}`}
                right={<Pill tone={l.expired ? "red" : "amber"}>{l.expired ? "expired" : `${l.daysLeft}d`}</Pill>}
                onClick={() => navigate(`/companies/${l.companyId}`)} />
            ))}
        </Panel>

        {attention.docAlerts.length > 0 && (
          <Panel icon={FileWarning} title="Documents pending" subtitle={`${attention.docAlerts.length} companies`}>
            {attention.docAlerts.slice(0, 5).map((c) => (
              <Row key={c.id} icon={FileWarning} title={c.name} sub={`${c.missingDocs} mandatory missing`}
                onClick={() => navigate(`/companies/${c.id}`)} />
            ))}
          </Panel>
        )}
      </div>
    </div>
  );
}

const TODAY_STATUS = {
  P: { label: "Present", tone: "green" },
  A: { label: "Absent", tone: "red" },
  PL: { label: "On leave", tone: "navy" },
  HD: { label: "Half day", tone: "amber" },
  WO: { label: "Weekly off", tone: "slate" },
  H: { label: "Holiday", tone: "navy" },
  "": { label: "Not marked", tone: "slate" },
};

const PAY_TONE = { none: "slate", draft: "amber", finalised: "navy", paid: "green" };
const PAY_LABEL = { none: "Not run", draft: "Draft", finalised: "Finalised", paid: "Paid" };

/* -------------------------------------------------------------- pieces */

const CARD_TONES = {
  navy: { card: "bg-gradient-to-br from-[#14375f] to-[#0b2545] text-white", icon: "text-white", label: "text-white/75", value: "text-white" },
  teal: { card: "bg-gradient-to-br from-[#d2f7f0] to-[#b6efe4] text-[#0b2545]", icon: "bg-teal-500 text-white", label: "text-slate-600", value: "text-[#0b2545]" },
  red: { card: "bg-gradient-to-br from-[#fde3e3] to-[#fbd0d0] text-[#0b2545]", icon: "bg-red-500 text-white", label: "text-slate-600", value: "text-[#0b2545]" },
  blue: { card: "bg-gradient-to-br from-[#dcebfc] to-[#c4dcf8] text-[#0b2545]", icon: "bg-blue-600 text-white", label: "text-slate-600", value: "text-[#0b2545]" },
};

function StatCard({ tone, icon: Icon, value, label, onClick }) {
  const t = CARD_TONES[tone];
  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      className={`flex items-center gap-4 rounded-2xl px-5 py-6 text-left shadow-sm transition ${t.card} ${
        onClick ? "hover:-translate-y-0.5 hover:shadow-md" : "cursor-default"
      }`}
    >
      <div className={`grid h-14 w-14 shrink-0 place-items-center rounded-full ${t.icon}`}>
        <Icon size={tone === "navy" ? 40 : 26} strokeWidth={tone === "navy" ? 1.6 : 2.4} />
      </div>
      <div className="min-w-0">
        <div className={`truncate text-2xl font-bold tabular-nums ${t.value}`}>{value}</div>
        <div className={`truncate text-sm ${t.label}`}>{label}</div>
      </div>
    </button>
  );
}

function QuickAction({ tone, icon: Icon, label, onClick }) {
  const cls = tone === "navy"
    ? "bg-gradient-to-r from-[#0f2f55] to-[#0b2545]"
    : "bg-gradient-to-r from-[#0fa897] to-[#14b8a6]";
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-4 rounded-2xl px-6 py-5 text-left text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg ${cls}`}
    >
      <Icon size={34} strokeWidth={1.6} className="shrink-0" />
      <span className="flex-1 text-base font-semibold leading-tight">
        {label[0]}<br />{label[1]}
      </span>
      <ArrowRight size={20} />
    </button>
  );
}

function Panel({ icon: Icon, title, subtitle, children }) {
  return (
    <section className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm">
      <header className="mb-4 flex items-center gap-3">
        {Icon && <Icon size={20} className="text-[#1d6fd6]" />}
        <div>
          <h2 className="text-base font-semibold text-[#0b2545]">{title}</h2>
          {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
        </div>
      </header>
      <div>{children}</div>
    </section>
  );
}

function LegendRow({ color, label, value }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="flex items-center gap-2.5 text-slate-600">
        <span className="h-3 w-3 rounded-full" style={{ background: color }} />
        {label}
      </span>
      <span className="font-semibold tabular-nums text-[#0b2545]">{value}</span>
    </div>
  );
}

function Row({ icon: Icon, title, sub, right, onClick }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-slate-50">
      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-teal-50 text-teal-600">
        <Icon size={15} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-slate-700">{title}</div>
        <div className="truncate text-xs text-slate-400">{sub}</div>
      </div>
      {right}
    </button>
  );
}

function Empty({ text }) {
  return <div className="py-8 text-center text-xs text-slate-400">{text}</div>;
}