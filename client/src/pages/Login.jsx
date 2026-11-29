import { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Loader2, Lock, Eye, EyeOff, User, Users, ShieldCheck } from "lucide-react";
import { useAuth } from "../lib/auth";
import { errorText, setRememberSession } from "../lib/api";
import ForgotPassword from "../components/ForgotPassword";

const REMEMBER_KEY = "ahrms_remember_user";

// read/write the remembered user name; storage can be blocked, so every access is guarded
const readRemembered = () => {
  try {
    return localStorage.getItem(REMEMBER_KEY) || "";
  } catch {
    return "";
  }
};
const writeRemembered = (value) => {
  try {
    if (value) localStorage.setItem(REMEMBER_KEY, value);
    else localStorage.removeItem(REMEMBER_KEY);
  } catch {
    /* storage unavailable: nothing to remember */
  }
};

// Logo on top, then the name. The left panel uses bigger names.
function Brand({ tone = "dark" }) {
  const [broken, setBroken] = useState(false);
  const dark = tone === "dark";
  const nameColour = dark ? "text-white" : "text-[#0b2545]";
  return (
    <div className="flex flex-col items-center text-center">
      {!broken && (
        <img
          src="/logo.png"
          alt=""
          onError={() => setBroken(true)}
          className="mb-4 h-20 w-auto max-w-[200px] object-contain"
        />
      )}
      {broken && (
        <div className="mb-4 grid h-20 w-20 place-items-center rounded-2xl bg-teal-400 text-[#0b2545]">
          <Lock size={34} />
        </div>
      )}
      <div className={`${dark ? "text-5xl" : "text-4xl"} font-bold tracking-[0.2em] ${nameColour}`}>ASHWIJA</div>
      <div className={`${dark ? "text-7xl" : "text-6xl"} font-black leading-none text-teal-400`}>PayNexa</div>
    </div>
  );
}

const fieldCls =
  "h-12 w-full rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/15";

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState(readRemembered);
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(() => !!readRemembered());
  const [busy, setBusy] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function submit() {
    if (!email.trim() || !password) {
      toast.error("Enter your user name and password");
      return;
    }
    setBusy(true);
    try {
      // unchecked: the login ends when the browser is closed
      setRememberSession(remember);
      await login(email.trim(), password);
      writeRemembered(remember ? email.trim() : "");
      navigate("/");
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen w-full bg-white">
      {/* -------------------------------------------------- brand panel */}
      <div className="relative hidden w-1/2 min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#0b2545] to-[#061a33] px-10 py-14 text-center text-white md:flex">
        <Brand tone="dark" />
        <p className="mt-8 text-lg font-semibold leading-snug text-white">
          Payroll &amp; HR Management<br />Software
        </p>
        <p className="mt-6 text-base text-white/85">Smart Payroll. Simplified Compliance.</p>

        {/* wave + team icon */}
        <svg viewBox="0 0 400 120" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-40 w-full">
          <path d="M0 70 C 90 20, 170 110, 260 60 S 370 20, 400 40 L400 120 L0 120 Z" fill="#14b8a6" opacity="0.35" />
          <path d="M0 90 C 100 50, 200 115, 300 80 S 380 60, 400 70 L400 120 L0 120 Z" fill="#14b8a6" opacity="0.6" />
        </svg>
        <div className="absolute bottom-6 grid h-14 w-14 place-items-center rounded-full bg-white/10 text-teal-300">
          <Users size={28} />
        </div>
      </div>

      {/* -------------------------------------------------- form panel */}
      <div className="relative flex flex-1 flex-col justify-center overflow-hidden bg-white px-6 py-12 sm:px-14">
        {/* blue blend along the edges and bottom, as in the design */}
        <div className="pointer-events-none absolute inset-y-0 -left-24 hidden w-48 bg-gradient-to-r from-transparent via-[#1d4ed8]/15 to-transparent blur-xl md:block" />
        <div className="pointer-events-none absolute inset-x-0 -top-24 hidden h-48 bg-gradient-to-b from-[#1d4ed8]/15 to-transparent blur-xl md:block" />
        <div className="pointer-events-none absolute inset-y-0 -right-24 hidden w-48 bg-gradient-to-l from-[#1d4ed8]/15 to-transparent blur-xl md:block" />
        <svg viewBox="0 0 400 120" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-32 w-full md:block">
          <path d="M0 80 C 100 40, 200 110, 300 70 S 380 50, 400 60 L400 120 L0 120 Z" fill="#3b82f6" opacity="0.12" />
          <path d="M0 100 C 110 70, 220 115, 320 90 S 390 80, 400 85 L400 120 L0 120 Z" fill="#1d4ed8" opacity="0.18" />
        </svg>

        <div className="mb-8 md:hidden">
          <Brand tone="light" />
          <p className="mt-3 text-center text-base font-medium text-slate-600">
            Payroll &amp; HR Management Software
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-md">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700 ring-1 ring-inset ring-teal-200">
            <ShieldCheck size={13} /> Secure sign-in
          </span>
          <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#0b2545]">Welcome back</h1>
          <p className="mb-8 mt-2 text-sm text-slate-500">
            Sign in to manage payroll, attendance and compliance.
          </p>

          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <div>
              <label htmlFor="login-user" className="mb-1.5 block text-sm font-medium text-slate-700">
                User Name
              </label>
              <div className="relative">
                <User size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-user"
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your user name"
                  autoComplete="username"
                  className={`${fieldCls} pl-11 pr-4`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-pass" className="mb-1.5 block text-sm font-medium text-slate-700">
                Password
              </label>
              <div className="relative">
                <Lock size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-pass"
                  type={show ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className={`${fieldCls} pl-11 pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-[#0b2545]"
                  title={show ? "Hide password" : "Show password"}
                >
                  {show ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex cursor-pointer items-center gap-2 text-slate-600">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-teal-500"
                />
                Remember me
              </label>
              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className="font-medium text-teal-600 transition hover:text-teal-700 hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-500 to-teal-600 text-sm font-semibold text-white shadow-lg shadow-teal-600/25 transition hover:shadow-teal-600/35 hover:brightness-105 active:scale-[0.99] disabled:opacity-60"
            >
              {busy && <Loader2 size={16} className="animate-spin" />}
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>

          
          <p className="mt-4 text-center text-xs text-slate-400">
            © {new Date().getFullYear()} Ashwija PayNexa. All rights reserved.
          </p>
        </div>
      </div>

      <ForgotPassword
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        initialUser={email}
      />
    </div>
  );
}