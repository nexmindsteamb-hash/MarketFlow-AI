import { useState } from "react";
import {
  Send,
  CalendarClock,
  Ban,
  RefreshCw,
  RotateCcw,
  X,
} from "lucide-react";
import {
  publishPostNow,
  schedulePost,
  reschedulePost,
  cancelPost,
} from "../../services/postService";

const mergeUpdatedPost = (currentPost, updatedPost) => ({
  ...currentPost,
  ...updatedPost,
  campaign:
    typeof updatedPost?.campaign === "object" && updatedPost?.campaign !== null
      ? updatedPost.campaign
      : currentPost.campaign,
  account:
    typeof updatedPost?.account === "object" && updatedPost?.account !== null
      ? updatedPost.account
      : currentPost.account,
});

// Format Date to local YYYY-MM-DDTHH:mm for <input type="datetime-local">
const toDateTimeLocalValue = (dateInput) => {
  const date = dateInput ? new Date(dateInput) : new Date(Date.now() + 60 * 60 * 1000);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const getMinDateTimeLocal = () =>
  toDateTimeLocalValue(new Date(Date.now() + 2 * 60 * 1000));

export default function PostLifecycleActions({
  post,
  onUpdated,
  onSuccess,
  onError,
  disabled = false,
  size = "sm",
  scheduleLabel = "Schedule",
}) {
  const [acting, setActing] = useState(null); // "publish" | "schedule" | "reschedule" | "cancel" | null
  const [modalMode, setModalMode] = useState(null); // "schedule" | "reschedule" | null
  const [dateTimeValue, setDateTimeValue] = useState("");
  const [localError, setLocalError] = useState("");

  if (!post || !["approved", "scheduled", "failed"].includes(post.status)) {
    return null;
  }

  const isBusy = acting !== null;
  const btnCls =
    size === "md" ? "px-3.5 py-2.5 text-sm" : "px-3 py-1.5 text-xs";
  const iconSize = size === "md" ? 15 : 14;

  const canPublish = ["approved", "failed"].includes(post.status);
  const canSchedule = ["approved", "failed"].includes(post.status);
  const canReschedule = post.status === "scheduled";
  const canCancel = ["approved", "scheduled"].includes(post.status);

  const openScheduleModal = (e, mode) => {
    e.stopPropagation();
    if (disabled || isBusy) return;
    setLocalError("");
    const defaultDate =
      mode === "reschedule" && post.scheduledFor
        ? new Date(post.scheduledFor)
        : new Date(Date.now() + 60 * 60 * 1000);
    // Ensure prefilled time is always in the future
    const safeDate =
      defaultDate.getTime() > Date.now() + 60 * 1000
        ? defaultDate
        : new Date(Date.now() + 60 * 60 * 1000);
    setDateTimeValue(toDateTimeLocalValue(safeDate));
    setModalMode(mode);
  };

  const closeModal = (e) => {
    e?.stopPropagation();
    if (isBusy) return;
    setModalMode(null);
    setLocalError("");
  };

  const handlePublish = async (e) => {
    e.stopPropagation();
    if (disabled || isBusy) return;

    const confirmText =
      post.status === "failed"
        ? "Retry publishing this post now?"
        : "Publish this post immediately?";
    if (!window.confirm(confirmText)) return;

    try {
      setActing("publish");
      onError?.("");

      const res = await publishPostNow(post._id);
      if (!res?.success) {
        throw new Error(res?.message || "Failed to publish post.");
      }

      onUpdated?.(mergeUpdatedPost(post, res.data));
      onSuccess?.(
        res.simulated
          ? `${res.message || "Post published."} (Simulated/Test Mode)`
          : res.message || "Post published successfully!"
      );
    } catch (err) {
      // Backend returns 502 with updated post (status: "failed", retryCount++)
      if (err.data?.data) {
        onUpdated?.(mergeUpdatedPost(post, err.data.data));
      }
      onError?.(err.message || "Publishing failed.");
    } finally {
      setActing(null);
    }
  };

  const handleScheduleSubmit = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setLocalError("");

    if (!dateTimeValue) {
      setLocalError("Please choose a date and time.");
      return;
    }

    const parsed = new Date(dateTimeValue);
    if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
      setLocalError("Please choose a valid future date and time.");
      return;
    }

    try {
      setActing(modalMode);
      onError?.("");

      const isoDate = parsed.toISOString();
      const res =
        modalMode === "reschedule"
          ? await reschedulePost(post._id, isoDate)
          : await schedulePost(post._id, isoDate);

      if (!res?.success) {
        throw new Error(res?.message || "Failed to save schedule.");
      }

      onUpdated?.(mergeUpdatedPost(post, res.data));
      onSuccess?.(
        modalMode === "reschedule"
          ? "Post rescheduled successfully."
          : "Post scheduled successfully."
      );
      setModalMode(null);
    } catch (err) {
      setLocalError(err.message || "Failed to save schedule.");
      onError?.(err.message || "Failed to save schedule.");
    } finally {
      setActing(null);
    }
  };

  const handleCancel = async (e) => {
    e.stopPropagation();
    if (disabled || isBusy) return;

    if (
      !window.confirm(
        "Cancel this post? It will be removed from scheduling and cannot be edited again."
      )
    ) {
      return;
    }

    try {
      setActing("cancel");
      onError?.("");

      const res = await cancelPost(post._id);
      if (!res?.success) {
        throw new Error(res?.message || "Failed to cancel post.");
      }

      onUpdated?.(mergeUpdatedPost(post, res.data));
      onSuccess?.("Post cancelled successfully.");
    } catch (err) {
      onError?.(err.message || "Failed to cancel post.");
    } finally {
      setActing(null);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {canPublish && (
          <button
            type="button"
            onClick={handlePublish}
            disabled={disabled || isBusy}
            className={`inline-flex items-center gap-1.5 rounded-xl bg-white font-semibold text-[#090A0E] transition hover:bg-[#D1D5DB] disabled:cursor-not-allowed disabled:opacity-50 ${btnCls}`}
          >
            {acting === "publish" ? (
              <RefreshCw size={iconSize} className="animate-spin" />
            ) : post.status === "failed" ? (
              <RotateCcw size={iconSize} />
            ) : (
              <Send size={iconSize} />
            )}
            {acting === "publish"
              ? "Publishing..."
              : post.status === "failed"
                ? "Retry Publish"
                : "Publish Now"}
          </button>
        )}

        {canSchedule && (
          <button
            type="button"
            onClick={(e) => openScheduleModal(e, "schedule")}
            disabled={disabled || isBusy}
            className={`inline-flex items-center gap-1.5 rounded-lg border border-purple-500/30 bg-purple-500/10 font-semibold text-purple-300 transition hover:bg-purple-500/20 disabled:cursor-not-allowed disabled:opacity-50 ${btnCls}`}
          >
            <CalendarClock size={iconSize} />
            {scheduleLabel}
          </button>
        )}

        {canReschedule && (
          <button
            type="button"
            onClick={(e) => openScheduleModal(e, "reschedule")}
            disabled={disabled || isBusy}
            className={`inline-flex items-center gap-1.5 rounded-lg border border-purple-500/30 bg-purple-500/10 font-semibold text-purple-300 transition hover:bg-purple-500/20 disabled:cursor-not-allowed disabled:opacity-50 ${btnCls}`}
          >
            <CalendarClock size={iconSize} />
            Reschedule
          </button>
        )}

        {canCancel && (
          <button
            type="button"
            onClick={handleCancel}
            disabled={disabled || isBusy}
            className={`inline-flex items-center gap-1.5 rounded-lg border border-red-500/20 bg-red-500/10 font-semibold text-red-400 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50 ${btnCls}`}
          >
            {acting === "cancel" ? (
              <RefreshCw size={iconSize} className="animate-spin" />
            ) : (
              <Ban size={iconSize} />
            )}
            {acting === "cancel" ? "Cancelling..." : "Cancel"}
          </button>
        )}
      </div>

      {/* Schedule / Reschedule Modal */}
      {modalMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-md rounded-xl border border-[#252B3A] bg-[#111722] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {modalMode === "reschedule"
                    ? "Reschedule Post"
                    : "Schedule Post"}
                </h3>
                <p className="mt-0.5 text-xs text-[#8491A8]">
                  Choose a future date and time for publishing.
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={isBusy}
                className="rounded-lg p-1.5 text-[#8491A8] transition hover:bg-[#252B3A] hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleScheduleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-white">
                  Date & Time <span className="text-red-400">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={dateTimeValue}
                  min={getMinDateTimeLocal()}
                  onChange={(e) => setDateTimeValue(e.target.value)}
                  className="w-full rounded-lg border border-[#252B3A] bg-[#0B0F17] px-3.5 py-2.5 text-sm text-white [color-scheme:dark] focus:border-purple-500/60 focus:outline-none"
                  required
                />
              </div>

              {localError && (
                <p className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-400">
                  {localError}
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-[#252B3A] pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={isBusy}
                  className="rounded-lg border border-[#252B3A] bg-[#0B0F17] px-4 py-2 text-sm font-medium text-[#A2AEC2] transition hover:text-white disabled:opacity-50"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={isBusy || !dateTimeValue}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#090A0E] transition hover:bg-[#D1D5DB] disabled:opacity-50"
                >
                  {isBusy && <RefreshCw size={14} className="animate-spin" />}
                  {isBusy
                    ? "Saving..."
                    : modalMode === "reschedule"
                      ? "Save New Time"
                      : "Schedule Post"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}