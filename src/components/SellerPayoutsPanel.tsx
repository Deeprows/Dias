import React, { useCallback, useEffect, useState } from "react";
import { Banknote, Building2, CheckCircle2, Clock3, RefreshCw, ShieldCheck, Wallet } from "lucide-react";
import {
  getSellerPayoutBanks,
  getSellerSettlements,
  requestSellerPayout,
  resolveSellerPayoutBankAccount,
  saveSellerPayoutBankAccount,
  type SellerPayoutBank,
  type SellerPayoutAccount,
  type SellerSettlementSummary,
} from "../lib/marketplace";

const money = (minor: number) => "₦" + (Number(minor || 0) / 100).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const inputClass = "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100";

export const SellerPayoutsPanel: React.FC = () => {
  const [banks, setBanks] = useState<SellerPayoutBank[]>([]);
  const [summary, setSummary] = useState<SellerSettlementSummary | null>(null);
  const [account, setAccount] = useState<SellerPayoutAccount | null>(null);
  const [bankCode, setBankCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [resolvedName, setResolvedName] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [bankResult, payoutResult] = await Promise.all([getSellerPayoutBanks(), getSellerSettlements()]);
      setBanks(bankResult.banks || []);
      setSummary(payoutResult);
      setAccount(payoutResult.account);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Seller settlement information could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const resolveAccount = async () => {
    setBusy(true); setError(""); setMessage(""); setResolvedName(""); setConfirmed(false);
    try {
      const result = await resolveSellerPayoutBankAccount(accountNumber, bankCode);
      setResolvedName(result.accountName);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Bank account could not be verified.");
    } finally { setBusy(false); }
  };

  const saveAccount = async () => {
    if (!confirmed) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await saveSellerPayoutBankAccount(accountNumber, bankCode);
      setAccount(result.account);
      setResolvedName("");
      setAccountNumber("");
      setConfirmed(false);
      setMessage("Your verified payout bank account has been saved.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Payout account could not be saved.");
    } finally { setBusy(false); }
  };

  const createPayout = async () => {
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await requestSellerPayout();
      setMessage("Payout request " + result.reference + " has been submitted for Dias admin approval.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Payout request could not be submitted.");
    } finally { setBusy(false); }
  };

  const totals = summary?.totals || { availableMinor: 0, pendingMinor: 0, paidMinor: 0 };
  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm" id="seller-payouts">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-slate-900"><Wallet className="h-5 w-5 text-orange-600" /><h3 className="text-sm font-extrabold">Seller earnings & payouts</h3></div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-500">View earnings from Dias Deals, add your verified bank account and request a settlement.</p>
        </div>
        <button type="button" onClick={() => void load()} disabled={loading} aria-label="Refresh settlements" className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /></button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-emerald-50 p-3"><p className="text-[9px] font-bold uppercase text-emerald-700">Available</p><p className="mt-1 text-sm font-black text-emerald-900">{money(totals.availableMinor)}</p></div>
        <div className="rounded-xl bg-amber-50 p-3"><p className="text-[9px] font-bold uppercase text-amber-700">In payout</p><p className="mt-1 text-sm font-black text-amber-900">{money(totals.pendingMinor)}</p></div>
        <div className="rounded-xl bg-slate-100 p-3"><p className="text-[9px] font-bold uppercase text-slate-500">Paid</p><p className="mt-1 text-sm font-black text-slate-900">{money(totals.paidMinor)}</p></div>
      </div>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">{error}</p>}
      {message && <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">{message}</p>}
      {loading && <p className="text-xs text-slate-500">Loading seller settlement details…</p>}

      {!loading && account && (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-700"><Building2 className="h-5 w-5" /></div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold text-slate-900">{account.bankName}</p>
            <p className="text-[11px] text-slate-600">{account.accountName} · {account.maskedAccountNumber}</p>
            <p className="mt-0.5 flex items-center gap-1 text-[10px] font-bold text-emerald-700"><ShieldCheck className="h-3 w-3" /> Bank account verified</p>
          </div>
        </div>
      )}

      {!loading && (
        <div className="space-y-3 rounded-xl border border-slate-200 p-3">
          <div>
            <h4 className="text-xs font-extrabold text-slate-900">{account ? "Change payout bank account" : "Add payout bank account"}</h4>
            <p className="mt-0.5 text-[10px] text-slate-500">Your account number is sent securely to Paystack for verification and is not displayed in your Dias profile.</p>
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold text-slate-600">Bank</label>
            <select value={bankCode} onChange={e => { setBankCode(e.target.value); setResolvedName(""); setConfirmed(false); }} className={inputClass}>
              <option value="">Select your bank</option>
              {banks.map(bank => <option key={bank.code} value={bank.code}>{bank.name}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold text-slate-600">10-digit account number</label>
            <input value={accountNumber} onChange={e => { setAccountNumber(e.target.value.replace(/\D/g, "").slice(0, 10)); setResolvedName(""); setConfirmed(false); }} inputMode="numeric" autoComplete="off" placeholder="Enter account number" className={inputClass} />
          </div>
          {!resolvedName ? (
            <button type="button" disabled={busy || !bankCode || accountNumber.length !== 10} onClick={() => void resolveAccount()} className="w-full rounded-xl bg-slate-900 px-4 py-3 text-xs font-extrabold text-white disabled:opacity-40">{busy ? "Verifying…" : "Verify bank account"}</button>
          ) : (
            <div className="space-y-3 rounded-xl bg-orange-50 p-3">
              <div><p className="text-[10px] font-bold uppercase text-orange-700">Paystack verified account name</p><p className="mt-1 text-sm font-extrabold text-slate-900">{resolvedName}</p></div>
              <label className="flex items-start gap-2 text-[11px] text-slate-700"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} className="mt-0.5" /><span>I confirm this is the correct bank account where Dias should send my seller payouts.</span></label>
              <button type="button" disabled={busy || !confirmed} onClick={() => void saveAccount()} className="w-full rounded-xl bg-orange-600 px-4 py-3 text-xs font-extrabold text-white disabled:opacity-40">{busy ? "Saving…" : "Save verified bank account"}</button>
            </div>
          )}
        </div>
      )}

      <button type="button" disabled={busy || loading || !account || totals.availableMinor < 10000 || totals.pendingMinor > 0} onClick={() => void createPayout()} className="w-full rounded-xl bg-emerald-700 px-4 py-3 text-xs font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-40">
        <Banknote className="mr-1.5 inline h-4 w-4" /> Request payout · {money(totals.availableMinor)}
      </button>
      <p className="text-[10px] leading-relaxed text-slate-500">Minimum payout: ₦100. Only paid Dias Deals become eligible after delivery and the 24-hour inspection period, with no unresolved dispute or refund. Payout requests require Dias administrator approval and successful Paystack transfer processing.</p>

      <div className="space-y-2">
        <h4 className="text-xs font-extrabold text-slate-900">Payout history</h4>
        {(summary?.payoutRequests || []).length === 0 ? <p className="rounded-xl bg-slate-50 p-3 text-[11px] text-slate-500">No payout requests yet.</p> : summary!.payoutRequests.map(item => (
          <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3">
            <div className="min-w-0"><p className="text-xs font-bold text-slate-800">{money(item.amount_minor)}</p><p className="truncate text-[10px] text-slate-500">{item.reference} · {new Date(item.requested_at).toLocaleDateString()}</p>{item.failure_message && <p className="mt-1 text-[10px] text-red-600">{item.failure_message}</p>}</div>
            <span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold capitalize ${item.status === "success" ? "bg-emerald-100 text-emerald-800" : item.status === "failed" || item.status === "rejected" || item.status === "reversed" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"}`}>{item.status}</span>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <h4 className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900"><Clock3 className="h-3.5 w-3.5 text-slate-500" /> Settlement ledger</h4>
        {(summary?.settlements || []).length === 0 ? <p className="rounded-xl bg-slate-50 p-3 text-[11px] text-slate-500">Eligible Dias Deal settlements will appear here after successful delivery and inspection.</p> : summary!.settlements.map(item => (
          <div key={item.id} className="flex items-center justify-between gap-3 border-b border-slate-100 py-2">
            <div className="min-w-0"><p className="text-[11px] font-bold text-slate-800">Order #{item.order_id.slice(-8).toUpperCase()}</p><p className="text-[10px] text-slate-500">{new Date(item.available_at).toLocaleDateString()} · {item.status.replace("_", " ")}</p></div>
            <strong className="shrink-0 text-xs text-slate-900">{money(item.net_amount_minor)}</strong>
          </div>
        ))}
      </div>
    </section>
  );
};
