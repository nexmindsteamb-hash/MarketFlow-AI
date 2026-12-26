import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Save,
  RotateCcw,
  Trash,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  ImagePlus,
  X,
  Clock,
  History,
  Image as ImageIcon,
  CalendarClock,
} from "lucide-react";

import {
  getPostById,
  updatePost,
  deletePost,
  uploadImage,
  getPostHistory,
} from "../../services/postService";

import PostApprovalActions from "../../components/post/PostApprovalAction";
import PostLifecycleActions from "../../components/post/PostLifecycleActions";

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB (matches backend Multer limit)

const statusStyles = {
  draft: "bg-amber-500/10 text-amber-400",
  approved: "bg-emerald-500/10 text-emerald-400",
  scheduled: "bg-purple-500/10 text-purple-400",
  publishing: "bg-blue-500/10 text-blue-400",
  published: "bg-blue-500/10 text-blue-400",
  failed: "bg-red-500/10 text-red-400",
  cancelled: "bg-gray-500/10 text-gray-400",
};

const inputCls =
  "w-full rounded-lg border border-[#252B3A] bg-[#0B0F17] px-3.5 py-2.5 text-sm text-white placeholder:text-[#8491A8]/60 focus:border-[#3B82F6]/60 focus:outline-none";

const getCampaignName = (campaign) => {
  if (!campaign) return "No campaign";
  if (typeof campaign === "string") return campaign;
  return campaign.name || campaign.title || "Untitled Campaign";
};

const getAccountName = (account) => {
  if (!account) return "Not specified";
  if (typeof account === "string") return account;
  return account.accountName || account.username || "Unnamed Account";
};

const getPlatformName = (post) => {
  const platform =
    typeof post?.account === "object" ? post.account?.platform : post?.platform;
  if (!platform) return "Unknown Platform";
  return platform.charAt(0).toUpperCase() + platform.slice(1);
};

const getCleanImageRefs = (refs) =>
  Array.isArray(refs)
    ? refs.filter((ref) => typeof ref === "string" && ref.trim())
    : [];

const formatDateTime = (date) => {
  if (!date) return "Not available";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "Not available";
  return parsed.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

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

export default function PostDetails() {
  const { postId } = useParams();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Editable draft fields (only active when post.status === "draft")
  const [editText, setEditText] = useState("");
  const [editImageRefs, setEditImageRefs] = useState([]);

  const [refreshingHistory, setRefreshingHistory] = useState(false);

const handleRefreshHistory = async () => {
  if (!post) return;
  try {
    setRefreshingHistory(true);
    setError("");
    const res = await getPostHistory(post._id);
    if (!res?.success || !res?.data) {
      throw new Error(res?.message || "Failed to refresh history.");
    }
    const h = res.data;
    setPost((prev) => ({
      ...prev,
      status: h.status,
      scheduledFor: h.scheduledFor,
      publishedAt: h.publishedAt,
      externalPostId: h.externalPostId,
      errorMessage: h.errorMessage,
      retryCount: h.retryCount,
      history: h.history,
    }));
  } catch (err) {
    setError(err.message || "Failed to refresh post history.");
  } finally {
    setRefreshingHistory(false);
  }
};

  const syncFormFromPost = (doc) => {
    setEditText(doc?.text || "");
    setEditImageRefs(getCleanImageRefs(doc?.imageRefs));
  };

  const fetchPost = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const res = await getPostById(postId);
      if (!res?.success || !res?.data) {
        throw new Error(res?.message || "Failed to load post details.");
      }

      setPost(res.data);
      syncFormFromPost(res.data);
    } catch (err) {
      setError(err.message || "Unable to load post details.");
    } finally {
      setLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    fetchPost();
  }, [fetchPost]);

  const isDraft = post?.status === "draft";
  const isBusy = saving || deleting || uploadingImages;
  const savedText = post?.text || "";
  const savedImageRefs = getCleanImageRefs(post?.imageRefs);

  const hasUnsavedChanges =
    isDraft &&
    (editText.trim() !== savedText.trim() ||
      JSON.stringify(editImageRefs) !== JSON.stringify(savedImageRefs));

  // Upload images directly to POST /api/upload and store returned GridFS URLs
  const handleImageSelect = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length || !isDraft) return;

    const validationErrors = [];
    const validFiles = files.filter((file) => {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        validationErrors.push(
          `"${file.name}" is not supported. Allowed: JPEG, PNG, WEBP, GIF.`
        );
        return false;
      }
      if (file.size > MAX_FILE_SIZE) {
        validationErrors.push(`"${file.name}" exceeds the 5 MB limit.`);
        return false;
      }
      return true;
    });

    if (!validFiles.length) {
      setError(validationErrors.join(" "));
      return;
    }

    try {
      setUploadingImages(true);
      setError("");
      setMessage("");

      const results = await Promise.allSettled(
        validFiles.map((file) => uploadImage(file))
      );

      const uploadedUrls = [];
      results.forEach((result, idx) => {
        if (result.status === "fulfilled") {
          const url = result.value?.data?.url;
          if (result.value?.success && typeof url === "string" && url.trim()) {
            uploadedUrls.push(url.trim());
          } else {
            validationErrors.push(
              result.value?.message ||
                `Failed to upload "${validFiles[idx].name}".`
            );
          }
        } else {
          validationErrors.push(
            result.reason?.message ||
              `Failed to upload "${validFiles[idx].name}".`
          );
        }
      });

      if (uploadedUrls.length > 0) {
        setEditImageRefs((prev) => [...prev, ...uploadedUrls]);
        setMessage(
          `${uploadedUrls.length} image${
            uploadedUrls.length > 1 ? "s" : ""
          } uploaded. Click "Save Changes" to apply.`
        );
      }

      if (validationErrors.length > 0) {
        setError(validationErrors.join(" "));
      }
    } finally {
      setUploadingImages(false);
    }
  };

  const handleRemoveImage = (index) => {
    setEditImageRefs((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDiscardChanges = () => {
    if (!post) return;
    setError("");
    setMessage("");
    syncFormFromPost(post);
  };

  // PUT /api/posts/:id
  const handleSaveChanges = async () => {
    if (!post || !isDraft) return;

    const trimmedText = editText.trim();
    if (!trimmedText) {
      return setError("Post text cannot be empty.");
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const res = await updatePost(post._id, {
        text: trimmedText,
        imageRefs: editImageRefs.filter(
          (ref) => typeof ref === "string" && ref.trim()
        ),
      });

      if (!res?.success) {
        throw new Error(res?.message || "Failed to update draft post.");
      }

      const merged = mergeUpdatedPost(post, res.data);
      setPost(merged);
      syncFormFromPost(merged);
      setMessage("Draft post updated successfully.");
    } catch (err) {
      if (err.status === 409 || /duplicate/i.test(err.message || "")) {
        setError(
          "This update would create a duplicate live post for this account."
        );
      } else {
        setError(err.message || "Failed to save changes.");
      }
    } finally {
      setSaving(false);
    }
  };

  // DELETE /api/posts/:id
  const handleDelete = async () => {
    if (!post || !isDraft) return;

    const confirmed = window.confirm(
      `Delete this draft post for "${getCampaignName(post.campaign)}"? This cannot be undone.`
    );
    if (!confirmed) return;

    try {
      setDeleting(true);
      setError("");
      setMessage("");

      const res = await deletePost(post._id);
      if (!res?.success) {
        throw new Error(res?.message || "Failed to delete draft post.");
      }

      navigate("/dashboard/approvals");
    } catch (err) {
      setError(err.message || "Failed to delete draft post.");
      setDeleting(false);
    }
  };

  // Called by <PostApprovalActions /> after approve or cancel succeeds
  const handlePostUpdated = (updatedPost) => {
    setPost(updatedPost);
    syncFormFromPost(updatedPost);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-40 animate-pulse rounded-lg bg-[#111722]" />
        <div className="h-96 animate-pulse rounded-xl border border-[#252B3A] bg-[#111722]" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate("/dashboard/approvals")}
          className="inline-flex items-center gap-2 text-sm text-[#8491A8] transition hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to Approvals
        </button>

        <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-6 text-sm text-red-400">
          {error || "Post not found."}
        </div>
      </div>
    );
  }

  const displayedImages = isDraft ? editImageRefs : savedImageRefs;
  const historyList = Array.isArray(post.history)
    ? [...post.history].reverse()
    : [];

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <button
            type="button"
            onClick={() => navigate("/dashboard/approvals")}
            className="mb-3 inline-flex items-center gap-2 text-sm text-[#8491A8] transition hover:text-white"
          >
            <ArrowLeft size={16} />
            Back to Approvals
          </button>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-white">
              {isDraft ? "Edit & Review Draft Post" : "Post Review Details"}
            </h1>
            <span
              className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                statusStyles[post.status] || "bg-[#1B2637] text-[#A2AEC2]"
              }`}
            >
              {post.status}
            </span>
          </div>

          <p className="mt-1 text-sm text-[#8491A8]">
            {isDraft
              ? "Only text and images can be edited while this post is in draft."
              : "This post is read-only because it is no longer a draft."}
          </p>
        </div>

        {/* Reusable Approve / Reject actions (renders only for draft) */}
        {isDraft && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDelete}
              disabled={isBusy}
              className="flex items-center gap-1.5 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-sm font-semibold text-red-400 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {deleting ? (
                <RefreshCw size={15} className="animate-spin" />
              ) : (
                <Trash size={15} />
              )}
              {deleting ? "Deleting..." : "Delete"}
            </button>

            <PostApprovalActions
              post={post}
              size="md"
              disabled={isBusy}
              disabledApprove={hasUnsavedChanges}
              onUpdated={handlePostUpdated}
              onSuccess={(msg) => setMessage(msg)}
              onError={(msg) => setError(msg)}
            />
          </div>
        )}

        {!isDraft && (
          <PostLifecycleActions
            post={post}
            size="md"
            onUpdated={handlePostUpdated}
            onSuccess={(msg) => setMessage(msg)}
            onError={(msg) => setError(msg)}
          />
        )}
      </div>

      {/* Feedback Banners */}
      {message && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4">
          <div className="flex items-center gap-2 text-sm text-emerald-400">
            <CheckCircle size={17} />
            {message}
          </div>
          <button
            type="button"
            onClick={() => setMessage("")}
            className="text-emerald-400/80 transition hover:text-emerald-300"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          <AlertCircle size={17} />
          {error}
        </div>
      )}

      {hasUnsavedChanges && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-xs text-amber-300">
          <AlertCircle size={15} />
          You have unsaved changes. Save changes before approving this post.
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Post Content & Images */}
        <div className="space-y-6 lg:col-span-8">
          {/* Post Text Card */}
          <section className="rounded-xl border border-[#252B3A] bg-[#111722] p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">
                Post Content
              </h2>
              {isDraft && (
                <span className="text-xs text-[#8491A8]">
                  {editText.trim().length} characters
                </span>
              )}
            </div>

            {isDraft ? (
              <textarea
                rows={8}
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                disabled={isBusy}
                placeholder="Write your post content..."
                className={`${inputCls} resize-y leading-relaxed disabled:opacity-60`}
              />
            ) : (
              <div className="whitespace-pre-wrap rounded-lg border border-[#252B3A] bg-[#0B0F17] p-4 text-sm leading-7 text-[#E2E8F0]">
                {savedText || "No content text available."}
              </div>
            )}
          </section>

          {/* Post Images Card */}
          <section className="space-y-4 rounded-xl border border-[#252B3A] bg-[#111722] p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-semibold text-white">
                <ImageIcon size={17} className="text-[#8491A8]" />
                Post Images ({displayedImages.length})
              </h2>
            </div>

            {isDraft && (
              <label
                className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-[#3B465A] bg-[#0B0F17] px-5 py-7 text-center transition ${
                  isBusy
                    ? "cursor-wait opacity-70"
                    : "cursor-pointer hover:border-blue-500/60"
                }`}
              >
                {uploadingImages ? (
                  <RefreshCw
                    size={26}
                    className="mb-2 animate-spin text-blue-400"
                  />
                ) : (
                  <ImagePlus size={26} className="mb-2 text-[#8491A8]" />
                )}
                <span className="text-sm font-medium text-white">
                  {uploadingImages
                    ? "Uploading image(s)..."
                    : "Click to upload images"}
                </span>
                <span className="mt-1 text-xs text-[#8491A8]">
                  JPEG, PNG, WEBP or GIF (max 5 MB each)
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  multiple
                  disabled={isBusy}
                  onChange={handleImageSelect}
                  className="hidden"
                />
              </label>
            )}

            {displayedImages.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                {displayedImages.map((src, index) => (
                  <div
                    key={`${index}-${src}`}
                    className="group relative overflow-hidden rounded-lg border border-[#252B3A] bg-[#0B0F17]"
                  >
                    <img
                      src={src}
                      alt={`Post attachment ${index + 1}`}
                      className="h-40 w-full object-cover"
                    />

                    {isDraft && (
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(index)}
                        disabled={isBusy}
                        title="Remove image"
                        className="absolute right-2 top-2 rounded-full bg-black/75 p-1.5 text-white transition hover:bg-red-500 disabled:opacity-50"
                      >
                        <X size={14} />
                      </button>
                    )}

                    <p className="truncate px-2.5 py-2 text-xs text-[#A2AEC2]">
                      Image {index + 1}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-[#252B3A] bg-[#0B0F17] py-8 text-center text-sm text-[#8491A8]">
                No images attached to this post.
              </div>
            )}
          </section>

          {/* Draft Save / Discard Bar */}
          {isDraft && (
            <div className="flex flex-wrap items-center justify-end gap-3 rounded-xl border border-[#252B3A] bg-[#111722] p-4">
              <button
                type="button"
                onClick={handleDiscardChanges}
                disabled={!hasUnsavedChanges || isBusy}
                className="flex items-center gap-1.5 rounded-lg border border-[#252B3A] bg-[#0B0F17] px-4 py-2.5 text-sm font-medium text-[#A2AEC2] transition hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RotateCcw size={15} />
                Discard Changes
              </button>

              <button
                type="button"
                onClick={handleSaveChanges}
                disabled={!hasUnsavedChanges || !editText.trim() || isBusy}
                className="flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-[#090A0E] transition hover:bg-[#D1D5DB] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? (
                  <RefreshCw size={15} className="animate-spin" />
                ) : (
                  <Save size={15} />
                )}
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          )}
        </div>

        {/* Right: Metadata & Publishing History */}
        <div className="space-y-6 lg:col-span-4">
          {/* Post Metadata */}
          <section className="space-y-4 rounded-xl border border-[#252B3A] bg-[#111722] p-5">
            <h2 className="text-base font-semibold text-white">Post Details</h2>

            <div className="space-y-3 text-sm">
              <div>
                <p className="text-xs text-[#71809A]">Campaign</p>
                <p className="mt-1 font-medium text-white">
                  {getCampaignName(post.campaign)}
                </p>
              </div>

              <div>
                <p className="text-xs text-[#71809A]">Platform</p>
                <span className="mt-1 inline-block rounded-md bg-[#1B2637] px-2.5 py-1 text-xs capitalize text-[#A2AEC2]">
                  {getPlatformName(post)}
                </span>
              </div>

              <div>
                <p className="text-xs text-[#71809A]">Social Account</p>
                <p className="mt-1 text-[#A2AEC2]">
                  {getAccountName(post.account)}
                </p>
              </div>

              <div>
                <p className="text-xs text-[#71809A]">Created At</p>
                <p className="mt-1 text-[#A2AEC2]">
                  {formatDateTime(post.createdAt)}
                </p>
              </div>

              {post.scheduledFor && (
                <div>
                  <p className="flex items-center gap-1.5 text-xs text-[#71809A]">
                    <CalendarClock size={13} />
                    Scheduled For
                  </p>
                  <p className="mt-1 text-purple-300">
                    {formatDateTime(post.scheduledFor)}
                  </p>
                </div>
              )}

              {post.publishedAt && (
                <div>
                  <p className="flex items-center gap-1.5 text-xs text-[#71809A]">
                    <Clock size={13} />
                    Published At
                  </p>
                  <p className="mt-1 text-emerald-300">
                    {formatDateTime(post.publishedAt)}
                  </p>
                </div>
              )}

              {post.errorMessage && (
                <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3">
                  <p className="text-xs font-medium text-red-400">
                    Last Publish Error (Retries: {post.retryCount || 0})
                  </p>
                  <p className="mt-1 text-xs text-red-300">
                    {post.errorMessage}
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* Activity History */}
          {historyList.length > 0 && (
            <section className="space-y-3 rounded-xl border border-[#252B3A] bg-[#111722] p-5">
              <h2 className="flex items-center gap-2 text-base font-semibold text-white">
                <History size={16} className="text-[#8491A8]" />
                History
              </h2>

              <div className="space-y-3">
                {historyList.map((entry, idx) => (
                  <div
                    key={`${entry.status}-${entry.at || idx}`}
                    className="rounded-lg border border-[#252B3A] bg-[#0B0F17] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${
                          statusStyles[entry.status] ||
                          "bg-[#1B2637] text-[#A2AEC2]"
                        }`}
                      >
                        {entry.status}
                      </span>
                      <span className="text-[11px] text-[#71809A]">
                        {formatDateTime(entry.at)}
                      </span>
                    </div>
                    {entry.message && (
                      <p className="mt-1.5 text-xs text-[#A2AEC2]">
                        {entry.message}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}