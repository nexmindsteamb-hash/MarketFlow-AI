import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import {
  Eye,
  FileText,
  Pencil,
  Trash,
  Search,
  RefreshCw,
  CalendarClock,
  CheckCircle,
  AlertCircle,
  X,
} from "lucide-react";

import { getPosts, deletePost } from "../../services/postService";
import PostApprovalActions from "../../components/post/PostApprovalAction";
import GeneratedContentReview from "../../components/GeneratedContent/GeneratedContentReview";

const filters = [
  { label: "All", value: "all" },
  { label: "Drafts", value: "draft" },
  { label: "Approved", value: "approved" },
  { label: "Scheduled", value: "scheduled" },
  { label: "Publishing", value: "publishing" },
  { label: "Published", value: "published" },
  { label: "Failed", value: "failed" },
  { label: "Cancelled", value: "cancelled" },
];

const statusStyles = {
  draft: "bg-amber-500/10 text-amber-400",
  approved: "bg-emerald-500/10 text-emerald-400",
  scheduled: "bg-purple-500/10 text-purple-400",
  publishing: "bg-blue-500/10 text-blue-400",
  published: "bg-blue-500/10 text-blue-400",
  failed: "bg-red-500/10 text-red-400",
  cancelled: "bg-gray-500/10 text-gray-400",
};

// Safely get the campaign name.
const getCampaignName = (campaign) => {
  if (!campaign) return "No campaign";
  if (typeof campaign === "string") return campaign;
  return campaign.name || campaign.title || "Untitled Campaign";
};

// Safely get the social account name.
const getAccountName = (account) => {
  if (!account) return "Not specified";
  if (typeof account === "string") return account;
  return account.accountName || account.username || "Unnamed Account";
};

// Get platform name from the populated account.
const getPlatformName = (post) => {
  const platform =
    typeof post.account === "object" ? post.account?.platform : post.platform;

  if (!platform) return "Unknown Platform";
  return platform.charAt(0).toUpperCase() + platform.slice(1);
};

// Format date.
const formatDate = (date) => {
  if (!date) return "Not available";

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "Not available";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

// Format hashtags if provided by the backend.
const getHashtags = (hashtags) => {
  if (Array.isArray(hashtags)) return hashtags.join(" ");
  if (typeof hashtags === "string") return hashtags;
  return "";
};

export default function Approvals() {
  const navigate = useNavigate();
  const [posts, setPosts] = useState([]);
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab") === "content" ? "content" : "posts";

  const [activeFilter, setActiveFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Fetch real posts from backend.
  const fetchPosts = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");
      setMessage("");

      const response = await getPosts();

      if (response?.success) {
        setPosts(response.data || []);
      } else {
        throw new Error(response?.message || "Unable to fetch posts.");
      }
    } catch (err) {
      setError(err.message || "Something went wrong while fetching posts.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  // Navigate to Review Details page to edit draft text & images.
  const handleEditPost = (e, post) => {
    e.stopPropagation();
    navigate(`/dashboard/approvals/${post._id}`);
  };

  // Delete a draft post (DELETE /api/posts/:id).
  const handleDeletePost = async (e, post) => {
    e.stopPropagation();

    const confirmed = window.confirm(
      `Delete this draft post for "${getCampaignName(post.campaign)}"? This cannot be undone.`,
    );
    if (!confirmed) return;

    try {
      setDeletingId(post._id);
      setError("");
      setMessage("");

      const res = await deletePost(post._id);
      if (!res?.success) {
        throw new Error(res?.message || "Failed to delete draft post.");
      }

      setPosts((prev) => prev.filter((p) => p._id !== post._id));
      setMessage("Draft post deleted successfully.");
    } catch (err) {
      setError(err.message || "Failed to delete draft post.");
    } finally {
      setDeletingId(null);
    }
  };

  // Update a single post after approve/reject inside PostApprovalActions.
  const handlePostUpdated = (updatedPost) => {
    setPosts((prev) =>
      prev.map((p) => (p._id === updatedPost._id ? updatedPost : p)),
    );
  };

  // Count posts by status.
  const getFilterCount = (filterValue) => {
    if (filterValue === "all") return posts.length;
    return posts.filter((post) => post.status === filterValue).length;
  };

  // Filter and search posts.
  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      const matchesStatus =
        activeFilter === "all" || post.status === activeFilter;

      const searchableText = [
        getCampaignName(post.campaign),
        post.text,
        getPlatformName(post),
        getAccountName(post.account),
        post.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchableText.includes(
        searchQuery.trim().toLowerCase(),
      );

      return matchesStatus && matchesSearch;
    });
  }, [posts, activeFilter, searchQuery]);

  // Statistics based on actual backend data.
  const statistics = [
    {
      title: "Total Posts",
      value: posts.length,
      description: "All posts",
      icon: FileText,
      color: "text-blue-400",
    },
    {
      title: "Drafts",
      value: getFilterCount("draft"),
      description: "Saved draft posts",
      icon: RefreshCw,
      color: "text-amber-400",
    },
    {
      title: "Approved",
      value: getFilterCount("approved"),
      description: "Approved posts",
      icon: CheckCircle,
      color: "text-emerald-400",
    },
    {
      title: "Scheduled",
      value: getFilterCount("scheduled"),
      description: "Upcoming publications",
      icon: CalendarClock,
      color: "text-purple-400",
    },
  ];

  // Post Card.
  const ApprovalCard = ({ post }) => {
    const hashtags = getHashtags(post.hashtags);
    const isDeleting = deletingId === post._id;

    return (
      <div className="rounded-xl border border-[#252B3A] bg-[#111722] p-5 transition hover:border-white/30">
        {/* Card Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-white">
              {getCampaignName(post.campaign)}
            </h3>

            <span className="mt-2 inline-block rounded-md bg-[#1B2637] px-2.5 py-1 text-xs capitalize text-[#A2AEC2]">
              {getPlatformName(post)}
            </span>
          </div>

          {/* Status */}
          <span
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium capitalize ${
              statusStyles[post.status] || "bg-[#1B2637] text-[#A2AEC2]"
            }`}
          >
            {post.status || "Unknown"}
          </span>
        </div>

        {/* Post Caption */}
        <p className="mt-4 line-clamp-3 text-sm leading-6 text-[#A2AEC2]">
          {post.text || "No caption available."}
        </p>

        {/* Hashtags */}
        {hashtags && (
          <p className="mt-3 line-clamp-1 text-xs text-blue-400">{hashtags}</p>
        )}

        {/* Card Footer */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#252B3A] pt-4">
          {/* Social Account */}
          <div>
            <p className="text-xs text-[#71809A]">Social Account</p>
            <p className="mt-1 text-sm text-[#A2AEC2]">
              {getAccountName(post.account)}
            </p>
          </div>

          {/* Created Date */}
          <div>
            <p className="text-xs text-[#71809A]">Created</p>
            <p className="mt-1 text-sm text-[#A2AEC2]">
              {formatDate(post.createdAt)}
            </p>
          </div>
        </div>

        {/* Card Actions */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          {/* Review Details */}
          {post.status !== "draft" && (
            <button
              type="button"
              onClick={() => navigate(`/dashboard/approvals/${post._id}`)}
              className="flex items-center gap-1.5 text-sm font-semibold text-white transition hover:text-[#A2AEC2]"
            >
              <Eye size={15} />
              Review Details
            </button>
          )}

          {/* Draft-only actions: Edit, Delete, Reject, Approve */}
          {post.status === "draft" && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                title="Edit Post"
                aria-label="Edit Post"
                onClick={(e) => handleEditPost(e, post)}
                className="group/edit flex items-center justify-center rounded-lg border border-transparent p-2 text-[#8491A8] transition-all duration-200 hover:border-blue-500/20 hover:bg-blue-500/10 hover:text-blue-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <Pencil
                  size={16}
                  strokeWidth={1.8}
                  className="transition-transform duration-200 group-hover/edit:scale-110"
                />
              </button>
              {/* Delete Post  */}
              <button
                type="button"
                title="Delete Post"
                aria-label="Delete Post"
                onClick={(e) => handleDeletePost(e, post)}
                className="flex items-center gap-1.5 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-400 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isDeleting ? (
                  <RefreshCw size={14} className="animate-spin" />
                ) : (
                  <Trash size={14} />
                )}
                {isDeleting ? "Deleting..." : "Delete"}
              </button>

              <PostApprovalActions
                post={post}
                disabled={isDeleting}
                onUpdated={handlePostUpdated}
                onSuccess={(msg) => setMessage(msg)}
                onError={(msg) => setError(msg)}
              />
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div>
      {/* Page Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold">Content Approval Pipeline</h1>
          <p className="mt-2 text-sm text-[#8491A8]">
            Review and manage social media content before publishing.
          </p>
        </div>

        {/* Refresh */}
        {tab === "posts" && (
          <button
            type="button"
            onClick={() => fetchPosts(true)}
            disabled={refreshing || loading}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#252B3A] bg-[#111722] px-4 py-2.5 text-sm font-medium text-[#A2AEC2] transition hover:border-white/30 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        )}
      </div>

      {/* Pipeline stage tabs */}
      <div className="mb-6 flex gap-2">
        {[
          ["content", "1. Generated Content"],
          ["posts", "2. Posts"],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setSearchParams({ tab: value })}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              tab === value
                ? "bg-white text-[#090A0E]"
                : "bg-[#191E2B] text-[#A2AEC2]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "content" ? (
        <GeneratedContentReview />
      ) : (
        <>
          {/* Statistics */}
          <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {statistics.map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.title}
                  className="rounded-xl border border-[#252B3A] bg-[#111722] p-5"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-[#8491A8]">{stat.title}</p>
                    <Icon size={19} className={stat.color} />
                  </div>

                  <h3 className={`mt-2 text-2xl font-bold ${stat.color}`}>
                    {loading ? "—" : stat.value.toString().padStart(2, "0")}
                  </h3>

                  <p className="mt-1 text-xs text-[#8491A8]">
                    {stat.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Filters and Search */}
          <div className="mb-7 flex flex-col gap-3 rounded-2xl border border-[#252B3A] bg-[#11141D] p-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center gap-2">
              {filters.map((filter) => (
                <button
                  key={filter.value}
                  onClick={() => setActiveFilter(filter.value)}
                  className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200 ${
                    activeFilter === filter.value
                      ? "bg-white text-[#090A0E]"
                      : "bg-[#191E2B] text-[#A2AEC2] hover:bg-[#252B3A] hover:text-white"
                  }`}
                >
                  {filter.label}
                  <span
                    className={`text-xs ${
                      activeFilter === filter.value
                        ? "text-[#475569]"
                        : "text-[#71809A]"
                    }`}
                  >
                    ({getFilterCount(filter.value)})
                  </span>
                </button>
              ))}
            </div>

            {/* Search */}
            <div className="relative w-full sm:w-64">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#71809A]"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search posts..."
                className="w-full rounded-xl border border-[#252B3A] bg-[#191E2B] py-2 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-[#71809A] focus:border-[#47536B]"
              />
            </div>
          </div>

          {/* Posts Heading */}
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">
              {filters.find((filter) => filter.value === activeFilter)?.label}{" "}
              Posts
            </h2>

            <p className="text-xs text-[#8491A8]">
              {loading ? "Loading..." : `${filteredPosts.length} posts found`}
            </p>
          </div>

          {/* Success Banner */}
          {message && (
            <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4">
              <div className="flex items-center gap-2 text-sm text-emerald-400">
                <CheckCircle size={17} />
                {message}
              </div>

              <button
                type="button"
                onClick={() => setMessage("")}
                className="shrink-0 text-emerald-400/80 transition hover:text-emerald-300"
                title="Dismiss"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4">
              <div className="flex items-center gap-2 text-sm text-red-400">
                <AlertCircle size={17} />
                {error}
              </div>

              <button
                type="button"
                onClick={() => fetchPosts()}
                className="shrink-0 text-sm font-medium text-white underline"
              >
                Try again
              </button>
            </div>
          )}

          {/* Loading State */}
          {loading ? (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-56 animate-pulse rounded-xl border border-[#252B3A] bg-[#111722]"
                />
              ))}
            </div>
          ) : filteredPosts.length > 0 ? (
            /* Approval Cards */
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {filteredPosts.map((post) => (
                <ApprovalCard key={post._id} post={post} />
              ))}
            </div>
          ) : (
            /* Empty State */
            <div className="rounded-xl border border-[#252B3A] bg-[#111722] p-10 text-center">
              <FileText size={32} className="mx-auto text-[#71809A]" />

              <h3 className="mt-4 font-semibold text-white">No posts found</h3>

              <p className="mt-2 text-sm text-[#8491A8]">
                {searchQuery
                  ? "Try searching with a different keyword."
                  : "There are no posts available in this category yet."}
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}