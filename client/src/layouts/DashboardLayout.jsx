import { Fragment, useEffect, useState } from "react";
import { Outlet, NavLink, useNavigate, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import {
  LayoutDashboard, Building2, Users, CalendarOff, Clock,
  Wallet, FileText, UserPlus, UserMinus, BarChart3, LogOut, KeyRound, X,
  Menu, ChevronsUpDown, Calendar,
} from "lucide-react";
import { companyApi, authApi, errorText } from "../lib/api";
import { useAuth } from "../lib/auth";
import { Overlay } from "../components/ui";

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/companies", label: "Companies", icon: Building2 },
  {
    to: "/employees", label: "Employee Management", icon: Users,
    children: [
      { to: "/joining", label: "Joining", icon: UserPlus },
      { to: "/exit", label: "Exit", icon: UserMinus },
    ],
  },
  { to: "/attendance", label: "Attendance Management", icon: Clock },
  { to: "/salary", label: "Payroll Management", icon: Wallet },
  { to: "/leaves", label: "Leave Management", icon: CalendarOff },
  { to: "/payslips", label: "Payslips", icon: FileText },
  { to: "/reports", label: "Reports", icon: BarChart3 },
];

// header title and subtitle for each section
const PAGE_TITLES = [
  ["/companies", "Companies", "Client firms whose payroll runs through PayNexa"],
  ["/employees", "Employee Management", "Everyone on payroll across client companies"],
  ["/joining", "Joining", "New joiners and their documents"],
  ["/exit", "Exit", "Clearance and full & final settlement"],
  ["/attendance", "Attendance Management", "Mark and review monthly attendance"],
  ["/salary", "Payroll Management", "Run, finalise and mark salary paid"],
  ["/leaves", "Leave Management", "Leave applications and balances"],
  ["/payslips", "Payslips", "Download and send monthly payslips"],
  ["/reports", "Reports", "Statutory and management reports"],
  ["/settings", "Settings", "Company profile and system preferences"],
];

// one letter only, so "Ashwija Admin" shows "A"
const initials = (s) => (s || "?").trim().charAt(0).toUpperCase();

export default function DashboardLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const [companies, setCompanies] = useState([]);
  const [companyId, setCompanyId] = useState(null);
  const [pwOpen, setPwOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false); // mobile sidebar

  // close the mobile sidebar whenever the route changes
  useEffect(() => {
    setNavOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let alive = true;
    companyApi
      .list()
      .then((rows) => {
        if (!alive) return;
        setCompanies(rows);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  function doLogout() {
    logout();
    navigate("/login");
  }

  const selected = companies.find((c) => c.id === companyId) || null;
  const isHome = location.pathname === "/";
  const page = PAGE_TITLES.find(([p]) => location.pathname.startsWith(p));
  const firstName = (user?.name || "Admin").split(" ")[0];

  const today = new Date();
  const dateLabel = today.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  const weekday = today.toLocaleDateString("en-GB", { weekday: "short" });

  return (
    <div className="min-h-screen bg-[#f3f6fb]">
      {/* ------------------------------------------- mobile backdrop */}
      {navOpen && (
        <div className="fixed inset-0 z-30 bg-[#0b2545]/50 backdrop-blur-[2px] lg:hidden" onClick={() => setNavOpen(false)} />
      )}

      {/* ---------------------------------------------------------- sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col overflow-hidden bg-gradient-to-b from-[#0b2545] via-[#0a1f3d] to-[#061a33] text-white shadow-2xl shadow-[#0b2545]/40 transition-transform duration-200 lg:z-30 lg:translate-x-0 ${
          navOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* soft glow */}
        <div className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-teal-400/15 blur-3xl" />

        {/* brand */}
        <div className="relative flex items-center gap-3 border-b border-white/10 px-5 py-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-white/95 p-1.5 ring-1 ring-white/20">
            <img
              src="/logo.png"
              alt=""
              onError={(e) => { e.currentTarget.style.display = "none"; }}
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0 leading-none">
            <div className="text-xs font-bold tracking-[0.22em] text-white/90">ASHWIJA</div>
            <div className="mt-1 bg-gradient-to-r from-teal-300 to-teal-400 bg-clip-text text-xl font-black text-transparent">
              PayNexa
            </div>
          </div>
          <button
            onClick={() => setNavOpen(false)}
            className="ml-auto rounded-lg p-1.5 text-white/70 hover:bg-white/10 lg:hidden"
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        {/* nav */}
        <nav className="relative min-h-0 flex-1 overflow-y-auto px-3 py-3">
          <div className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">Menu</div>
          <div className="space-y-1">
            {navItems.map(({ to, label, icon: Icon, end, children }) => (
              <Fragment key={to}>
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] leading-snug transition ${
                      isActive
                        ? "bg-gradient-to-r from-teal-500 to-teal-400 font-semibold text-white shadow-lg shadow-teal-500/25"
                        : "text-white/75 hover:bg-white/[0.06] hover:text-white"
                    }`
                  }
                >
                  <Icon size={17} className="shrink-0" />
                  <span className="min-w-0 break-words">{label}</span>
                </NavLink>
                {children && (
                  <div className="ml-6 space-y-1 border-l border-white/10 pl-2">
                    {children.map((c) => (
                      <NavLink
                        key={c.to}
                        to={c.to}
                        className={({ isActive }) =>
                          `flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-[13px] leading-snug transition ${
                            isActive
                              ? "bg-white/10 font-semibold text-teal-300"
                              : "text-white/60 hover:bg-white/[0.06] hover:text-white"
                          }`
                        }
                      >
                        <c.icon size={15} className="shrink-0" />
                        <span className="min-w-0 break-words">{c.label}</span>
                      </NavLink>
                    ))}
                  </div>
                )}
              </Fragment>
            ))}
          </div>
        </nav>

        {/* account */}
        <div className="relative border-t border-white/10 px-3 pb-3 pt-10">
          <div className="flex items-center gap-3 rounded-xl bg-white/[0.05] p-3 ring-1 ring-inset ring-white/10">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-teal-300 to-teal-500 text-xs font-bold text-[#0b2545]">
              {initials(user?.name || user?.email)}
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate text-sm font-semibold">{user?.name || "Admin"}</div>
              <div className="truncate text-[11px] text-white/55">{user?.email || ""}</div>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              onClick={() => setPwOpen(true)}
              className="flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium text-white/75 transition hover:bg-white/10 hover:text-white"
            >
              <KeyRound size={14} /> Password
            </button>
            <button
              onClick={doLogout}
              className="flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium text-white/75 transition hover:bg-rose-500/20 hover:text-rose-200"
            >
              <LogOut size={14} /> Logout
            </button>
          </div>
        </div>

        {/* tagline on teal wave */}
        <div className="relative h-12 shrink-0">
          <svg viewBox="0 0 240 110" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-full w-full">
            <path d="M0 60 C 60 20, 150 100, 240 50 L240 110 L0 110 Z" fill="#14b8a6" opacity="0.3" />
            <path d="M0 80 C 80 50, 160 100, 240 75 L240 110 L0 110 Z" fill="#14b8a6" opacity="0.6" />
          </svg>
        </div>
      </aside>

      {/* ---------------------------------------------------- main column */}
      <div className="flex min-h-screen min-w-0 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex min-h-[68px] flex-wrap items-center gap-3 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
          {/* hamburger, mobile only */}
          <button
            onClick={() => setNavOpen(true)}
            className="-ml-1 rounded-lg p-2 text-[#0b2545] transition hover:bg-slate-100 lg:hidden"
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>

          <div className="min-w-0 pr-2">
            <h1 className="truncate text-lg font-bold tracking-tight text-[#0b2545] sm:text-xl">
              {isHome ? `Welcome, ${firstName}!` : page?.[1] || "ASHWIJA PayNexa"}
            </h1>
            <p className="truncate text-sm text-slate-500">
              {isHome ? "Here's what's happening today" : page?.[2] || ""}
            </p>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2.5 sm:gap-3">
            {/* company selector */}
            {companies.length > 0 && (
              <div className="relative">
                <Building2 size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#1d4ed8]" />
                <select
                  value={companyId ?? "all"}
                  onChange={(e) => setCompanyId(e.target.value === "all" ? null : Number(e.target.value))}
                  className="appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-8 text-sm font-semibold text-[#0b2545] shadow-sm outline-none transition hover:border-teal-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/15"
                >
                  <option value="all">All companies</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <ChevronsUpDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              </div>
            )}

            <div className="hidden items-center gap-2 rounded-xl bg-[#eef4fc] px-3 py-2 text-sm font-medium text-[#0b2545] ring-1 ring-inset ring-[#1d4ed8]/10 md:flex">
              <Calendar size={15} className="text-[#1d4ed8]" />
              {dateLabel} <span className="text-slate-400">({weekday})</span>
            </div>

          </div>
        </header>

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet context={{ companyId, company: selected, companies, allCompanies: companyId === null }} />
        </main>
      </div>

      {pwOpen && <ChangePassword onClose={() => setPwOpen(false)} />}
    </div>
  );
}

function ChangePassword({ onClose }) {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (next.length < 8) return toast.error("New password must be at least 8 characters");
    if (next !== confirm) return toast.error("New passwords do not match");
    setBusy(true);
    try {
      await authApi.changePassword(cur, next);
      toast.success("Password changed");
      onClose();
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Overlay onClose={onClose} panelClassName="w-full rounded-t-2xl sm:max-w-sm sm:rounded-2xl">
      <header className="flex items-center justify-between border-b border-slate-100 px-5 pb-4 pt-5">
        <h2 className="text-lg font-semibold text-[#0b2545]">Change password</h2>
        <button onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700">
          <X size={18} />
        </button>
      </header>
      <div className="space-y-4 px-5 py-5">
        {[
          ["Current password", cur, setCur],
          ["New password", next, setNext],
          ["Confirm new password", confirm, setConfirm],
        ].map(([label, val, set]) => (
          <div key={label}>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
            <input
              type="password"
              value={val}
              onChange={(e) => set(e.target.value)}
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/15"
            />
          </div>
        ))}
        <button
          onClick={submit}
          disabled={busy}
          className="mt-2 h-11 w-full rounded-xl bg-gradient-to-r from-teal-500 to-teal-600 font-semibold text-white shadow-lg shadow-teal-600/25 transition hover:brightness-105 disabled:opacity-60"
        >
          {busy ? "Saving…" : "Update password"}
        </button>
      </div>
    </Overlay>
  );
}