import React, { useEffect, useRef, useState } from "react";
import { LogOut, LoaderCircle } from "lucide-react";

export default function SignOutModal({ isDark, onClose, onConfirm }) {
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Native modal provides focus trapping and makes background inert.
  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    cancelRef.current?.focus();
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);

  function dismiss() {
    if (!pending.current) onClose();
  }

  async function confirm() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      await onConfirm();
      onClose();
    } catch {
      setError("Unable to sign out. Please try again.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="signout-title"
      aria-describedby="signout-description"
      aria-busy={busy}
      onCancel={(event) => { event.preventDefault(); dismiss(); }}
      onClick={(event) => { if (event.target === event.currentTarget) dismiss(); }}
      className="m-auto w-[calc(100%-2rem)] max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-transparent p-0 backdrop:bg-black/65 backdrop:backdrop-blur-sm"
    >
      <style>{`
        @keyframes gatepass-signout-enter {
          from { opacity: 0; transform: translateY(10px) scale(.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @media (prefers-reduced-motion: no-preference) {
          .gatepass-signout-panel { animation: gatepass-signout-enter 180ms ease-out; }
        }
      `}</style>
      <section className={`gatepass-signout-panel rounded-2xl border border-[#8C7130]/50 p-6 sm:p-8 shadow-2xl ${isDark ? "bg-[#101010] text-[#F5F1E8]" : "bg-[#FAF6EE] text-[#14110E]"}`}>
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-red-500/10 text-red-500">
          <LogOut size={25} aria-hidden="true" />
        </div>
        <h2 id="signout-title" className="text-center text-2xl font-semibold">
          Are you sure you want to sign out?
        </h2>
        <p id="signout-description" className="mt-3 text-center text-sm opacity-75">
          You can sign back in at any time to access your GatePass account.
        </p>
        {error && <p role="alert" className={`mt-4 text-center text-sm ${isDark ? "text-red-300" : "text-red-700"}`}>{error}</p>}
        <div className="mt-7 flex flex-col gap-3">
          <button type="button" onClick={confirm} disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 disabled:opacity-60">
            {busy ? <><LoaderCircle size={17} className="animate-spin motion-reduce:animate-none" /> Signing out...</> : "Yes, I want to sign out"}
          </button>
          <button ref={cancelRef} type="button" onClick={dismiss} disabled={busy}
            className="w-full rounded-xl border border-[#8C7130]/60 px-4 py-3 text-sm font-semibold transition hover:bg-[#D4AF37]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] disabled:opacity-60">
            No, I want to stay
          </button>
        </div>
      </section>
    </dialog>
  );
}
