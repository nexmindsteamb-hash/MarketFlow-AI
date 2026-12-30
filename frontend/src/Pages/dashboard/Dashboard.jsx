import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Megaphone,
  FileText,
  Send,
  Clock,
  RefreshCw,
} from "lucide-react";

import StatCard from "../../components/dashboard/StatCard";
import { getCampaigns } from "../../services/campaignService";
import { getPosts } from "../../services/postService";
import { getGeneratedContent } from "../../services/generatedContentService";

// Handles both direct arrays and common API response structures.
const extractList = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.posts)) return response.data.posts;
  if (Array.isArray(response?.posts)) return response.posts;
  if (Array.isArray(response?.items)) return response.items;

  return [];
};

// Normalize status values before comparing them.
const normalizeStatus = (status) =>
  String(status || "").trim().toLowerCase().replace(/[\s-]+/g, "_");

export default function Dashboard() {
  const navigate = useNavigate();

  const [campaigns, setCampaigns] = useState([]);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [approvedCount, setApprovedCount] = useState(null); // null = not available

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [campaignsData, postsData] = await Promise.all([
        getCampaigns(),
        getPosts(),
      ]);

      setCampaigns(extractList(campaignsData));
      setPosts(extractList(postsData));
    } catch (err) {
      setError(err.message || "Failed to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Loaded separately, so the rest of the dashboard still works if this fails.
  useEffect(() => {
    getGeneratedContent("approved")
      .then((list) => setApprovedCount(Array.isArray(list) ? list.length : 0))
      .catch((err) => {
        console.error("Approved content count failed:", err.message);
        setApprovedCount(null);
      });
  }, []);

  // Active campaigns
  const activeCampaigns = campaigns
    .filter(
      (campaign) => normalizeStatus(campaign.status) === "active"
    )
    .sort(
      (a, b) =>
        new Date(b.createdAt || 0) -
        new Date(a.createdAt || 0)
    );

  // Post statistics
  const draftPosts = posts.filter(
    (post) => normalizeStatus(post.status) === "draft"
  );

  const publishedPosts = posts.filter(
    (post) => normalizeStatus(post.status) === "published"
  );

  const statistics = [
    {
      title: "Total Campaigns",
      value: loading ? "..." : campaigns.length,
      change: null,
      // description: "All created campaigns",
      icon: Megaphone,
      iconColor: "text-blue-400",
      iconBg: "bg-blue-500/10",
    },
    {
      title: "Approved AI Content",
      value: loading ? "..." : (approvedCount ?? "—"),
      change: null,
      // description: "Approved AI content",
      icon: FileText,
      iconColor: "text-purple-400",
      iconBg: "bg-purple-500/10",
    },
    {
      title: "Published Posts",
      value: loading ? "..." : publishedPosts.length,
      change: null,
      // description: "Successfully published posts",
      icon: Send,
      iconColor: "text-emerald-400",
      iconBg: "bg-emerald-500/10",
    },
    {
      title: "Draft Posts",
      value: loading ? "..." : draftPosts.length,
      change: null,
      // description: "Posts saved as drafts",
      icon: Clock,
      iconColor: "text-amber-400",
      iconBg: "bg-amber-500/10",
    },
  ];

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    });
  };

  return (
    <div>
      {/* Performance Overview */}
      <section className="mb-8">
        <div className="mb-5">
          <h2 className="text-2xl font-bold">
            Performance Overview
          </h2>

          <p className="mt-2 text-sm text-[#8491A8]">
            A snapshot of your marketing activities
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statistics.map((stat) => (
            <StatCard key={stat.title} {...stat} />
          ))}
        </div>
      </section>

      {/* Active Campaigns */}
      <section>
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold">
              Active Campaigns
            </h2>

            <p className="mt-1 text-sm text-[#8491A8]">
              Track and manage your currently active campaigns.
            </p>
          </div>

          <button
            onClick={() => navigate("/dashboard/campaigns")}
            className="w-fit text-sm font-medium text-white/70 transition hover:text-white"
          >
            View All {campaigns.length > 0 && `(${campaigns.length})`}
          </button>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-[#252B3A] bg-[#111722] py-12 text-sm text-[#8491A8]">
            <RefreshCw size={17} className="animate-spin" />
            Loading active campaigns...
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-center">
            <p className="text-sm text-red-400">
              {error}
            </p>

            <button
              onClick={fetchDashboardData}
              className="mt-3 text-sm font-medium text-white hover:underline"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Active Campaign List */}
        {!loading && !error && (
          <div className="space-y-3">
            {activeCampaigns.length > 0 ? (
              activeCampaigns.map((campaign) => (
                <button
                  key={campaign._id || campaign.id}
                  type="button"
                  onClick={() =>
                    navigate(
                      `/dashboard/campaigns/${campaign._id || campaign.id}`
                    )
                  }
                  className="flex w-full flex-col gap-3 rounded-xl border border-[#252B3A] bg-[#111722] p-5 text-left transition hover:border-[#3B82F6]/50 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <h3 className="font-semibold text-white">
                      {campaign.name}
                    </h3>

                    <p className="mt-1 text-sm text-[#8491A8]">
                      {Array.isArray(campaign.platforms)
                        ? campaign.platforms.join(", ")
                        : "No platforms selected"}
                      {" · "}
                      {formatDate(campaign.createdAt)}
                    </p>
                  </div>

                  <span className="w-fit rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
                    Active
                  </span>
                </button>
              ))
            ) : (
              <div className="rounded-xl border border-[#252B3A] bg-[#111722] py-12 text-center">
                <Megaphone
                  size={30}
                  className="mx-auto text-[#8491A8]"
                />

                <p className="mt-3 font-medium">
                  No active campaigns
                </p>

                <p className="mt-1 text-sm text-[#8491A8]">
                  Your active campaigns will appear here.
                </p>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}