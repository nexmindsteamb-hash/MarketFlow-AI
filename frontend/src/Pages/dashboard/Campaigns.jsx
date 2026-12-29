import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  RefreshCw,
  Search,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
  getCampaigns,
  deleteCampaign,
} from "../../services/campaignService";
import { getPosts } from "../../services/postService";

// Extra statuses listed under the progress bar (published is already shown above it).
const OTHER_STATUSES = ["draft", "approved", "scheduled", "publishing", "failed", "cancelled"];

// { campaignId: { total, published, scheduled, ... } }
const countByCampaign = (posts) =>
  posts.reduce((result, post) => {
    // GET /api/posts returns campaign as { _id, name }.
    const id = post.campaign?._id || post.campaign;
    if (!id) return result;
    result[id] ??= { total: 0 };
    result[id].total += 1;
    result[id][post.status] = (result[id][post.status] || 0) + 1;
    return result;
  }, {});

const filters = [
  { label: "All Campaigns", value: "All" },
  { label: "Active", value: "Active" },
  { label: "Draft", value: "Draft" },
  { label: "Completed", value: "Completed" },
];

export default function Campaigns() {
  const navigate = useNavigate();

  // Campaign states
  const [activeFilter, setActiveFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Post counts per campaign (null = not loaded)
  const [postStats, setPostStats] = useState(null);
  const [statsError, setStatsError] = useState("");

  // Delete states
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Fetch campaigns
  const fetchCampaigns = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getCampaigns();
      setCampaigns(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Failed to fetch campaigns.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Loaded separately so campaigns still show if this request fails.
  const fetchPostStats = useCallback(async () => {
    try {
      setStatsError("");
      const response = await getPosts();
      if (!response?.success) {
        throw new Error(response?.message || "Failed to fetch posts.");
      }
      setPostStats(countByCampaign(response.data || []));
    } catch (err) {
      setPostStats(null);
      setStatsError(err.message || "Failed to fetch posts.");
    }
  }, []);

  useEffect(() => {
    fetchCampaigns();
    fetchPostStats();
  }, [fetchCampaigns, fetchPostStats]);

  // Get campaign status
  const getStatus = (campaign) =>
    (campaign.status || "Draft").toLowerCase();

  // Get dynamic filter counts
  const getFilterCount = (filter) => {
    if (filter === "All") {
      return campaigns.length;
    }

    return campaigns.filter(
      (campaign) => getStatus(campaign) === filter.toLowerCase()
    ).length;
  };

  // Filter campaigns by status and search
  const filteredCampaigns = campaigns
    .filter((campaign) => {
      const matchesStatus =
        activeFilter === "All" ||
        getStatus(campaign) === activeFilter.toLowerCase();

      const companyContent =
        campaign.content && typeof campaign.content === "object"
          ? campaign.content
          : null;

      const searchableText = [
        campaign.name,
        campaign.description,
        campaign.offering,
        companyContent?.title,
        companyContent?.text,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchableText.includes(
        searchQuery.trim().toLowerCase()
      );

      return matchesStatus && matchesSearch;
    })
    .sort(
      (a, b) =>
        new Date(b.createdAt || 0) -
        new Date(a.createdAt || 0)
    );

  // Status badge styling
  const getStatusStyle = (status) => {
    switch (status.toLowerCase()) {
      case "active":
        return "border-emerald-500/30 bg-emerald-500/10 text-emerald-400";

      case "completed":
        return "border-blue-500/30 bg-blue-500/10 text-blue-400";

      case "draft":
        return "border-[#3B4254] bg-[#252B3A] text-[#A2AEC2]";

      default:
        return "border-[#3B4254] bg-[#252B3A] text-[#A2AEC2]";
    }
  };

  // Navigate to campaign details
  const openCampaign = (campaignId) => {
    navigate(`/dashboard/campaigns/${campaignId}`);
  };

  // Open delete confirmation
  const openDeleteModal = (campaign) => {
    setDeleteTarget(campaign);
    setDeleteError("");
  };

  // Close delete confirmation
  const closeDeleteModal = () => {
    if (deleting) return;

    setDeleteTarget(null);
    setDeleteError("");
  };

  // Delete campaign
  const handleDeleteCampaign = async () => {
    if (!deleteTarget || deleting) return;

    try {
      setDeleting(true);
      setDeleteError("");

      await deleteCampaign(deleteTarget._id);

      // Remove deleted campaign from frontend state
      setCampaigns((prev) =>
        prev.filter(
          (campaign) => campaign._id !== deleteTarget._id
        )
      );

      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(
        err.message || "Failed to delete campaign."
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="text-white">

      {/* Page Heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">
            Marketing Campaigns
          </h1>

          <p className="mt-1 text-sm text-[#8491A8]">
            Plan, organize, and track multi-post promotional
            activities around Next Minds offerings.
          </p>
        </div>

        <button
          onClick={() => navigate("/dashboard/campaigns/create")}
          className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-[#090A0E] transition-all duration-200 hover:bg-[#D1D5DB] hover:shadow-lg hover:shadow-white/10 active:scale-[0.98]"
        >
          <Plus size={17} />
          Create Campaign
        </button>
      </div>

      {/* Filters and Search */}
      <div className="mt-7 flex flex-col gap-3 rounded-2xl border border-[#252B3A] bg-[#11141D] p-3 sm:flex-row sm:items-center sm:justify-between">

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
            placeholder="Search campaigns..."
            className="w-full rounded-xl border border-[#252B3A] bg-[#191E2B] py-2 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-[#71809A] focus:border-[#47536B]"
          />
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="mt-10 flex items-center justify-center gap-2 py-12 text-sm text-[#8491A8]">
          <RefreshCw size={17} className="animate-spin" />
          Loading campaigns...
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-center">
          <p className="text-sm text-red-400">
            {error}
          </p>

          <button
            onClick={fetchCampaigns}
            className="mt-3 text-sm font-medium text-white hover:underline"
          >
            Try Again
          </button>
        </div>
      )}

      {statsError && (
        <p className="mt-4 text-sm text-amber-400">
          Post statistics could not be loaded: {statsError}{" "}
          <button type="button" onClick={fetchPostStats} className="underline">
            Retry
          </button>
        </p>
      )}

      {/* Campaign Cards */}
      {!loading && !error && (
        <div className="mt-7">

          {filteredCampaigns.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">

              {filteredCampaigns.map((campaign) => {
                const status = campaign.status || "Draft";

                const companyContent =
                  campaign.content &&
                  typeof campaign.content === "object"
                    ? campaign.content
                    : null;

                // const description =
                //   campaign.description ||
                //   campaign.objective ||
                //   companyContent?.description ||
                //   companyContent?.text ||
                //   "No campaign description added yet.";

                const offering =
                  campaign.offering ||
                  campaign.service ||
                  companyContent?.title ||
                  "—";

                const platforms = Array.isArray(campaign.platforms)
                  ? campaign.platforms.join(", ")
                  : campaign.platforms || "Not selected";

                const stats = postStats && (postStats[campaign._id] || { total: 0 });
                const total = stats?.total ?? 0;
                const published = stats?.published ?? 0;
                const progress = total ? (published / total) * 100 : 0;

                return (
                  <article
                    key={campaign._id}
                    className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#252B3A] bg-[#11141D] transition-all duration-200 hover:border-[#47536B]"
                  >

                    {/* Compact Status and Post Count */}
                    <div className="flex items-center justify-between px-5 pt-5">
                      <span
                        className={`rounded-md border px-2.5 py-1 text-xs font-medium capitalize ${getStatusStyle(status)}`}
                      >
                        {status}
                      </span>

                      <span className="text-sm font-medium text-[#A2AEC2]">
                        {stats ? total : "—"} {stats && total === 1 ? "Post" : "Posts"}
                      </span>
                    </div>

                    {/* Card Content */}
                    <button
                      type="button"
                      onClick={() => openCampaign(campaign._id)}
                      className="flex flex-1 flex-col p-5 pt-4 text-left"
                    >
                      {/* Campaign Name */}
                      <h3 className="line-clamp-2 text-base font-bold text-white">
                        {campaign.name}
                      </h3>

                      {/* Description */}
                      {/* <p className="mt-2 line-clamp-2 min-h-[40px] text-sm leading-5 text-[#A2AEC2]">
                        {description}
                      </p> */}

                      <div className="my-4 border-t border-[#252B3A]" />

                      {/* Campaign Information */}
                      <div className="space-y-2.5 text-sm">

                        <div className="flex items-start justify-between gap-3">
                          <span className="shrink-0 text-[#71809A]">
                            Offering:
                          </span>

                          <span className="text-right font-medium text-[#E2E8F0]">
                            {offering}
                          </span>
                        </div>

                        <div className="flex items-start justify-between gap-3">
                          <span className="shrink-0 text-[#71809A]">
                            Platforms:
                          </span>

                          <span className="text-right text-[#E2E8F0]">
                            {platforms}
                          </span>
                        </div>

                      </div>

                      {/* Publishing Progress */}
                      <div className="mt-5">
                        <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                          <span className="text-[#71809A]">
                            Progress
                          </span>

                          <span className="font-medium text-[#E2E8F0]">
                            {stats ? `${published} / ${total} published` : "—"}
                          </span>
                        </div>

                        <div className="h-1.5 overflow-hidden rounded-full bg-[#252B3A]">
                          <div
                            className="h-full rounded-full bg-white transition-all duration-300"
                            style={{ width: `${progress}%` }}
                          />
                        </div>

                        <div className="mt-2 flex min-h-4 flex-wrap gap-x-3 gap-y-1 text-xs text-[#8491A8]">
                          {OTHER_STATUSES.filter((key) => stats?.[key]).map((key) => (
                            <span key={key} className="capitalize">
                              {key}: {stats[key]}
                            </span>
                          ))}
                        </div>
                      </div>
                    </button>

                    {/* Card Footer */}
                    <div className="flex items-center justify-between border-t border-[#252B3A] px-4 py-3">

                      {/* View Details */}
                      <button
                        type="button"
                        onClick={() => openCampaign(campaign._id)}
                        className="text-sm font-semibold text-white transition hover:text-[#A2AEC2]"
                      >
                        View Details
                        <span className="ml-1">→</span>
                      </button>

                      {/* Edit and Delete Actions */}
                      <div className="flex items-center gap-2">

                        {/* Edit Campaign */}
                        <button
                          type="button"
                          title="Edit Campaign"
                          aria-label="Edit Campaign"
                          onClick={() =>
                            navigate(
                              `/dashboard/campaigns/${campaign._id}/edit`
                            )
                          }
                          className="group/edit flex items-center justify-center rounded-lg border border-transparent p-2 text-[#8491A8] transition-all duration-200 hover:border-blue-500/20 hover:bg-blue-500/10 hover:text-blue-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                          <Pencil
                            size={16}
                            strokeWidth={1.8}
                            className="transition-transform duration-200 group-hover/edit:scale-110"
                          />
                        </button>

                        {/* Delete Campaign */}
                        <button
                          type="button"
                          title="Delete Campaign"
                          aria-label="Delete Campaign"
                          onClick={() => openDeleteModal(campaign)}
                          className="group/delete flex items-center justify-center rounded-lg border border-transparent p-2 text-[#8491A8] transition-all duration-200 hover:border-red-500/20 hover:bg-red-500/10 hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                        >
                          <Trash2
                            size={17}
                            strokeWidth={1.8}
                            className="transition-transform duration-200 group-hover/delete:scale-110"
                          />
                        </button>

                      </div>
                    </div>

                  </article>
                );
              })}

            </div>
          ) : (
            /* Empty State */
            <div className="rounded-2xl border border-[#252B3A] bg-[#111722] px-6 py-16 text-center">

              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#1B2332]">
                <Search
                  size={24}
                  className="text-[#8491A8]"
                />
              </div>

              <h3 className="mt-4 font-semibold text-white">
                No campaigns found
              </h3>

              <p className="mt-2 text-sm text-[#8491A8]">
                {searchQuery
                  ? "Try searching with a different campaign name."
                  : `There are no ${activeFilter.toLowerCase()} campaigns yet.`}
              </p>

              {activeFilter === "All" && !searchQuery && (
                <button
                  onClick={() =>
                    navigate("/dashboard/campaigns/create")
                  }
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-[#090A0E] transition hover:bg-[#D1D5DB]"
                >
                  <Plus size={16} />
                  Create Campaign
                </button>
              )}

            </div>
          )}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={closeDeleteModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-campaign-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#252B3A] bg-[#111722] p-6 shadow-2xl"
          >

            {/* Modal Header */}
            <div className="flex items-start justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-500/10">
                <Trash2 size={21} className="text-red-400" />
              </div>

              <button
                type="button"
                disabled={deleting}
                onClick={closeDeleteModal}
                className="rounded-lg p-1 text-[#8491A8] transition hover:bg-[#252B3A] hover:text-white disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            {/* Modal Content */}
            <h2
              id="delete-campaign-title"
              className="mt-5 text-lg font-bold text-white"
            >
              Delete Campaign?
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#A2AEC2]">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-white">
                {deleteTarget.name}
              </span>
              ? This action cannot be undone.
            </p>

            {/* Delete Error */}
            {deleteError && (
              <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-sm text-red-400">
                {deleteError}
              </div>
            )}

            {/* Modal Actions */}
            <div className="mt-7 flex justify-end gap-3">

              <button
                type="button"
                disabled={deleting}
                onClick={closeDeleteModal}
                className="rounded-lg border border-[#252B3A] px-4 py-2.5 text-sm font-medium text-[#A2AEC2] transition hover:bg-[#252B3A] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteCampaign}
                className="flex items-center gap-2 rounded-lg bg-red-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deleting && (
                  <RefreshCw
                    size={15}
                    className="animate-spin"
                  />
                )}

                {deleting ? "Deleting..." : "Delete Campaign"}
              </button>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}