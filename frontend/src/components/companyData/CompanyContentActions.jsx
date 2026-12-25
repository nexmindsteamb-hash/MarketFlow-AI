import { useState } from "react";
import { CheckCircle, XCircle } from "lucide-react";

import {
  approveCompanyContent,
  rejectCompanyContent,
} from "../../services/companyContentService";

export default function CompanyContentActions({
  contentId,
  status,
  onStatusChange,
  variant = "default",
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleAction = async (action) => {
    try {
      setLoading(true);
      setError("");
      setMessage("");

      const response =
        action === "approve"
          ? await approveCompanyContent(contentId)
          : await rejectCompanyContent(contentId);

      if (!response?.success) {
        throw new Error(
          response?.message || `Failed to ${action} content.`
        );
      }

      const newStatus = action === "approve" ? "approved" : "rejected";

      // Notify parent component about status change
      onStatusChange?.(newStatus);

      setMessage(
        action === "approve"
          ? "Content approved successfully."
          : "Content rejected successfully."
      );
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  // Show actions only for pending content
  if (status !== "pending") return null;

  const isCompact = variant === "compact";

  return (
    <div className="space-y-2">

      <div className={`flex flex-wrap gap-2 ${isCompact ? "" : "sm:justify-end"}`}>

        {/* Approve Button */}
        <button
          type="button"
          onClick={() => handleAction("approve")}
          disabled={loading}
          className={`flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#090A0E] transition-all duration-200 ease-in-out hover:bg-[#D1D5DB] hover:shadow-sm hover:shadow-white/10 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${
            isCompact ? "px-3 py-2 text-xs" : "px-4 py-2.5 text-sm"
          }`}
        >
          <CheckCircle size={isCompact ? 14 : 16} />
          {loading ? "Processing..." : "Approve & Save"}
        </button>

        {/* Reject Button */}
        <button
          type="button"
          onClick={() => handleAction("reject")}
          disabled={loading}
          className={`flex items-center justify-center gap-2 rounded-lg bg-red-500/10 font-medium text-red-400 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50 ${
            isCompact ? "px-3 py-2 text-xs" : "px-4 py-2.5 text-sm"
          }`}
        >
          <XCircle size={isCompact ? 14 : 16} />
          {loading ? "Processing..." : "Reject"}
        </button>

      </div>

      {/* Feedback */}
      {error && (
        <p className="text-xs text-red-400">
          {error}
        </p>
      )}

      {message && (
        <p className="text-xs text-emerald-400">
          {message}
        </p>
      )}

    </div>
  );
}
