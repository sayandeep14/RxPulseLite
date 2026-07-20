"use client";

import { useEffect, useState } from "react";
import {
  getContacts,
  sendEmailVerificationLink,
  sendPhoneOtp,
  updateContacts,
  verifyPhoneOtp,
  type Contacts,
} from "@/lib/api-client";

function VerifiedBadge({ verified }: { verified: boolean }) {
  return verified ? (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 rounded-full px-2 py-0.5">
      ✓ Verified
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-50 rounded-full px-2 py-0.5">
      Not verified
    </span>
  );
}

export function ContactVerificationPanel() {
  const [contacts, setContacts] = useState<Contacts | null>(null);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");

  const [savingPhone, setSavingPhone] = useState(false);
  const [savingEmail, setSavingEmail] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [addressSaved, setAddressSaved] = useState(false);

  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  const [linkSent, setLinkSent] = useState(false);
  const [sendingLink, setSendingLink] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function load() {
    getContacts().then((d) => {
      setContacts(d.contacts);
      setPhone(d.contacts.phone ?? "");
      setEmail(d.contacts.contact_email ?? "");
      setAddress(d.contacts.clinic_address ?? "");
    });
  }

  useEffect(load, []);

  if (!contacts) return <p className="text-sm text-slate-400">Loading…</p>;

  async function savePhone() {
    setSavingPhone(true);
    setError(null);
    setOtpSent(false);
    try {
      const d = await updateContacts({ phone });
      setContacts(d.contacts);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingPhone(false);
    }
  }

  async function saveEmail() {
    setSavingEmail(true);
    setError(null);
    setLinkSent(false);
    try {
      const d = await updateContacts({ contact_email: email });
      setContacts(d.contacts);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingEmail(false);
    }
  }

  async function saveAddress() {
    setSavingAddress(true);
    setError(null);
    try {
      const d = await updateContacts({ clinic_address: address });
      setContacts(d.contacts);
      setAddressSaved(true);
      setTimeout(() => setAddressSaved(false), 2000);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingAddress(false);
    }
  }

  async function requestOtp() {
    setSendingOtp(true);
    setError(null);
    setNotice(null);
    try {
      await sendPhoneOtp();
      setOtpSent(true);
      setNotice("Code sent. It expires in 10 minutes.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSendingOtp(false);
    }
  }

  async function confirmOtp() {
    setVerifyingOtp(true);
    setError(null);
    try {
      await verifyPhoneOtp(otpCode);
      setOtpCode("");
      setOtpSent(false);
      setNotice("Phone number verified.");
      load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setVerifyingOtp(false);
    }
  }

  async function requestEmailLink() {
    setSendingLink(true);
    setError(null);
    setNotice(null);
    try {
      await sendEmailVerificationLink();
      setLinkSent(true);
      setNotice("Verification link sent — check your inbox.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSendingLink(false);
    }
  }

  return (
    <div className="space-y-6">
      {error && <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">{error}</p>}
      {notice && (
        <p className="text-xs text-teal-700 bg-teal-50 border border-teal-200 rounded-lg px-3 py-2">{notice}</p>
      )}

      {/* Phone */}
      <div>
        <div className="flex items-center gap-2 mb-1.5">
          <label className="text-xs font-semibold text-slate-500">Phone number</label>
          <VerifiedBadge verified={contacts.phone_verified} />
        </div>
        <div className="flex gap-2">
          <input
            className="input flex-1"
            placeholder="+14155551234"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <button
            disabled={savingPhone || phone === (contacts.phone ?? "")}
            onClick={savePhone}
            className="text-sm font-medium bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 rounded-lg px-4"
          >
            {savingPhone ? "…" : "Save"}
          </button>
        </div>
        {contacts.phone && !contacts.phone_verified && (
          <div className="mt-2">
            {!otpSent ? (
              <button
                disabled={sendingOtp}
                onClick={requestOtp}
                className="text-xs font-medium text-teal-700 hover:text-teal-800"
              >
                {sendingOtp ? "Sending…" : "Send verification code"}
              </button>
            ) : (
              <div className="flex gap-2 items-center">
                <input
                  className="input w-32 tracking-[0.3em]"
                  placeholder="••••••"
                  maxLength={6}
                  inputMode="numeric"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                />
                <button
                  disabled={verifyingOtp || otpCode.length !== 6}
                  onClick={confirmOtp}
                  className="text-sm font-medium bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white rounded-lg px-3 py-1.5"
                >
                  {verifyingOtp ? "Verifying…" : "Verify"}
                </button>
                <button onClick={requestOtp} disabled={sendingOtp} className="text-xs text-slate-400 hover:text-teal-700">
                  Resend
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Secondary email */}
      <div>
        <div className="flex items-center gap-2 mb-1.5">
          <label className="text-xs font-semibold text-slate-500">Public contact email</label>
          <VerifiedBadge verified={contacts.contact_email_verified} />
        </div>
        <p className="text-xs text-slate-400 mb-1.5">Separate from your login email — shown to patients if you choose.</p>
        <div className="flex gap-2">
          <input
            className="input flex-1"
            placeholder="clinic@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button
            disabled={savingEmail || email === (contacts.contact_email ?? "")}
            onClick={saveEmail}
            className="text-sm font-medium bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 rounded-lg px-4"
          >
            {savingEmail ? "…" : "Save"}
          </button>
        </div>
        {contacts.contact_email && !contacts.contact_email_verified && (
          <div className="mt-2">
            <button
              disabled={sendingLink}
              onClick={requestEmailLink}
              className="text-xs font-medium text-teal-700 hover:text-teal-800"
            >
              {sendingLink ? "Sending…" : linkSent ? "Resend verification link" : "Send verification link"}
            </button>
          </div>
        )}
      </div>

      {/* Clinic address */}
      <div>
        <label className="text-xs font-semibold text-slate-500 mb-1.5 block">Clinic / practice address</label>
        <div className="flex gap-2">
          <textarea
            className="input flex-1"
            rows={2}
            placeholder="123 Health St, Springfield"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
          <button
            disabled={savingAddress || address === (contacts.clinic_address ?? "")}
            onClick={saveAddress}
            className="self-start text-sm font-medium bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 rounded-lg px-4 py-2"
          >
            {savingAddress ? "…" : "Save"}
          </button>
        </div>
        {addressSaved && <p className="text-xs text-emerald-600 mt-1">Saved.</p>}
      </div>
    </div>
  );
}
