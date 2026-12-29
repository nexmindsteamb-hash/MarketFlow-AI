import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle, XCircle, RefreshCw } from "lucide-react";
import { approvePost, cancelPost } from "../../services/postService";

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

export default function PostApprovalActions({
  post,
  onUpdated,
  onSuccess,
  onError,
  disabled = false,
  disabledApprove = false,
  size = "sm",
  approveLabel = "Approve",
  rejectLabel = "Reject",
}) {
  const navigate = useNavigate();
  const [acting, setActing] = useState(null); // "approve" | "cancel" | null

  if (!post || post.status !== "draft") return null;

  const isBusy = acting !== null;
  const paddingCls = size === "md" ? "px-4 py-2.5 text-sm" : "px-3 py-2 text-xs";
  const iconSize = size === "md" ? 16 : 15;

  const handleApprove = async (e) => {
    e.stopPropagation();
    if (disabled || disabledApprove || isBusy) return;

    try {
      setActing("approve");
      onError?.("");

      const res = await approvePost(post._id);
      if (!res?.success) {
        throw new Error(res?.message || "Failed to approve post.");
      }

      const merged = mergeUpdatedPost(post, res.data);
      onUpdated?.(merged);
      onSuccess?.("Post approved and ready for scheduling or publishing.");
      navigate("/dashboard/calendar");
    } catch (err) {
      onError?.(err.message || "Failed to approve post.");
    } finally {
      setActing(null);
    }
  };

  const handleReject = async (e) => {
    e.stopPropagation();
    if (disabled || isBusy) return;

    const confirmed = window.confirm(
      "Reject (cancel) this draft post? It will be marked as cancelled."
    );
    if (!confirmed) return;

    try {
      setActing("cancel");
      onError?.("");

      const res = await cancelPost(post._id);
      if (!res?.success) {
        throw new Error(res?.message || "Failed to reject post.");
      }

      const merged = mergeUpdatedPost(post, res.data);
      onUpdated?.(merged);
      onSuccess?.("Draft post rejected (cancelled).");
    } catch (err) {
      onError?.(err.message || "Failed to reject post.");
    } finally {
      setActing(null);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleReject}
        disabled={disabled || isBusy}
        className={`flex items-center gap-1.5 rounded-lg border border-red-500/20 bg-red-500/10 font-semibold text-red-400 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50 ${paddingCls}`}
      >
        {acting === "cancel" ? (
          <RefreshCw size={iconSize} className="animate-spin" />
        ) : (
          <XCircle size={iconSize} />
        )}
        {acting === "cancel" ? "Rejecting..." : rejectLabel}
      </button>

      <button
        type="button"
        onClick={handleApprove}
        disabled={disabled || disabledApprove || isBusy}
        title={
          disabledApprove
            ? "Save your changes before approving this post."
            : undefined
        }
        className={`flex items-center gap-1.5 rounded-xl bg-white font-semibold text-[#090A0E] transition-all duration-200 ease-in-out hover:bg-[#D1D5DB] hover:shadow-lg hover:shadow-white/5 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${paddingCls}`}
      >
        {acting === "approve" ? (
          <RefreshCw size={iconSize} className="animate-spin" />
        ) : (
          <CheckCircle size={iconSize} />
        )}
        {acting === "approve" ? "Approving..." : approveLabel}
      </button>
    </div>
  );
}