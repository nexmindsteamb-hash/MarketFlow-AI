import { useEffect } from "react";

// Floating notification, fixed to the corner of the screen. Closes itself after a few seconds.
export default function Toast({ message, type = "success", onClose, duration = 4500 }) {
  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [message, duration, onClose]);

  if (!message) return null;

  const color =
    type === "error"
      ? "border-red-500/40 bg-[#2a1216] text-red-300"
      : "border-emerald-500/40 bg-[#10241c] text-emerald-300";

  return (
    <div
      role="status"
      className={`fixed bottom-6 right-6 z-50 flex max-w-sm items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-xl ${color}`}
    >
      <span className="flex-1">{message}</span>
      <button onClick={onClose} aria-label="Close" className="text-lg leading-none opacity-70 hover:opacity-100">
        ×
      </button>
    </div>
  );
}
