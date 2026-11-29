import { useState } from "react";
import toast from "react-hot-toast";
import { Modal, Button } from "./ui";
import { authApi, errorText } from "../lib/api";

const inputCls =
  "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20";

// Two steps: send a 6-digit OTP to the account's email, then set a new password with it.
export default function ForgotPassword({ open, onClose, initialUser = "" }) {
  const [step, setStep] = useState("ask");
  const [user, setUser] = useState(initialUser);
  const [otp, setOtp] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [show, setShow] = useState(false); // show the typed passwords

  const reset = () => {
    setStep("ask");
    setOtp("");
    setPw("");
    setPw2("");
    setNote("");
  };

  const close = () => {
    reset();
    onClose();
  };

  async function sendOtp() {
    if (!user.trim()) {
      toast.error("Enter your user name");
      return;
    }
    setBusy(true);
    try {
      const r = await authApi.sendPasswordOtp(user.trim());
      setNote(r.message);
      setStep("reset");
      toast.success("OTP sent. Check your email.");
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    if (!/^\d{6}$/.test(otp.trim())) {
      toast.error("Enter the 6-digit OTP");
      return;
    }
    if (pw.length < 8) {
      toast.error("New password must be at least 8 characters");
      return;
    }
    if (pw !== pw2) {
      toast.error("The two passwords do not match");
      return;
    }
    setBusy(true);
    try {
      await authApi.resetPasswordWithOtp(user.trim(), otp.trim(), pw);
      toast.success("Password changed. Please login with the new password.");
      close();
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      title="Forgot password?"
      desc={
        step === "ask"
          ? "We will send a 6-digit OTP to your account's email."
          : note
      }
      onClose={close}
      footer={
        step === "ask" ? (
          <Button variant="accent" disabled={busy} onClick={sendOtp}>
            {busy ? "Sending…" : "Send OTP"}
          </Button>
        ) : (
          <>
            <Button variant="ghost" onClick={() => setStep("ask")}>Back</Button>
            <Button variant="accent" disabled={busy} onClick={resetPassword}>
              {busy ? "Resetting…" : "Reset password"}
            </Button>
          </>
        )
      }
    >
      {step === "ask" ? (
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">User Name</label>
          <input
            className={inputCls}
            value={user}
            onChange={(e) => setUser(e.target.value)}
            autoComplete="username"
          />
        </div>
      ) : (
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">OTP</label>
            <input
              className={`${inputCls} text-center font-mono text-lg tracking-[0.4em]`}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              placeholder="000000"
            />
            <button
              type="button"
              onClick={sendOtp}
              disabled={busy}
              className="mt-1.5 text-xs font-medium text-teal-600 hover:underline disabled:opacity-50"
            >
              Resend OTP
            </button>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">New password</label>
            <input type={show ? "text" : "password"} className={inputCls} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Confirm new password</label>
            <input type={show ? "text" : "password"} className={inputCls} value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
            Show passwords
          </label>
        </div>
      )}
    </Modal>
  );
}