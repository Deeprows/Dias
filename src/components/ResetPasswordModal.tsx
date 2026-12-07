import React, { useState } from "react";
import { Lock, X, CheckCircle2 } from "lucide-react";
import { resetDiasPassword } from "../lib/auth";

interface ResetPasswordModalProps {
  token: string;
  onClose: () => void;
  onComplete: () => void;
}

export const ResetPasswordModal: React.FC<ResetPasswordModalProps> = ({ token, onClose, onComplete }) => {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (password.length < 10) { setError("Use at least 10 characters for your new password."); return; }
    if (password !== confirm) { setError("The passwords do not match."); return; }
    setBusy(true);
    try {
      await resetDiasPassword(token, password);
      setDone(true);
      onComplete();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Your password could not be reset.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-[#FF6600]" />
            <h2 className="text-lg font-extrabold text-slate-900">Reset your Dias password</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>
        {done ? (
          <div className="space-y-3 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <p className="font-bold text-slate-900">Password updated successfully.</p>
            <p className="text-sm text-slate-500">Sign in again using your new password.</p>
            <button type="button" onClick={onClose} className="w-full rounded-xl bg-[#FF6600] px-4 py-3 text-sm font-bold text-white">Continue</button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <p className="text-sm text-slate-500">Choose a new password with at least 10 characters.</p>
            <input type="password" autoComplete="new-password" minLength={10} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="New password" className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900" />
            <input type="password" autoComplete="new-password" minLength={10} required value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="Confirm new password" className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900" />
            {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-xs font-semibold text-red-700">{error}</p>}
            <button disabled={busy} type="submit" className="w-full rounded-xl bg-[#FF6600] px-4 py-3 text-sm font-bold text-white disabled:opacity-60">{busy ? "Updating…" : "Update password"}</button>
          </form>
        )}
      </div>
    </div>
  );
};
