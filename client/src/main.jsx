import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster, toast, useToaster } from "react-hot-toast";
import { CheckCircle2, XCircle } from "lucide-react";
import { AuthProvider } from "./lib/auth";
import App from "./App.jsx";
import "./index.css";

// All toast.success / toast.error calls appear as one centred dialog box.
// The first (oldest) message is shown; closing it reveals the next one.
function CenterNotice() {
  const { toasts } = useToaster();
  const t = toasts.find((x) => x.visible);
  if (!t) return null;

  const isError = t.type === "error";
  const title = isError ? "Not allowed" : "Saved";

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-navy/40 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) toast.dismiss(t.id);
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl"
      >
        <div
          className={`mx-auto grid h-12 w-12 place-items-center rounded-full ${
            isError ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-emerald-600"
          }`}
        >
          {isError ? <XCircle size={24} /> : <CheckCircle2 size={24} />}
        </div>
        <h2 className="mt-4 text-base font-semibold text-navy">{title}</h2>
        <p className="mt-1.5 text-sm text-slate-600">{t.message}</p>
        <button
          onClick={() => toast.dismiss(t.id)}
          autoFocus
          className="mt-5 w-full rounded-lg bg-navy py-2.5 text-sm font-semibold text-white transition hover:bg-navy/90"
        >
          OK
        </button>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        {/* the toast store still runs; its own bars are hidden and CenterNotice shows them */}
        <Toaster
          containerStyle={{ display: "none" }}
          toastOptions={{
            duration: Infinity,
            success: { duration: 2500 },
          }}
        />
        <CenterNotice />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);