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

export default function Dashboard() {
  const navigate = useNavigate();

  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch campaigns from backend
  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getCampaigns();
      setCampaigns(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Failed to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Filter and sort active campaigns
  const activeCampaigns = campaigns
    .filter(
      (campaign) =>
        campaign.status?.toLowerCase() === "active"
    )
    .sort(
      (a, b) =>
        new Date(b.createdAt || 0) -
        new Date(a.createdAt || 0)
    );

  // Dashboard statistics
  const statistics = [
    {
      title: "Total Campaigns",
      value: loading ? "..." : campaigns.length,
      change: null,
      description: "All created campaigns",
      icon: Megaphone,
      iconColor: "text-blue-400",
      iconBg: "bg-blue-500/10",
    },
    {
      title: "Generated Content",
      value: "—",
      change: null,
      description: "Awaiting posts API",
      icon: FileText,
      iconColor: "text-purple-400",
      iconBg: "bg-purple-500/10",
    },
    {
      title: "Published Posts",
      value: "—",
      change: null,
      description: "Awaiting posts API",
      icon: Send,
      iconColor: "text-emerald-400",
      iconBg: "bg-emerald-500/10",
    },
    {
      title: "Pending Approvals",
      value: "—",
      change: null,
      description: "Awaiting posts API",
      icon: Clock,
      iconColor: "text-amber-400",
      iconBg: "bg-amber-500/10",
    },
  ];

  // Format campaign creation date
  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    });
  };

  return (
    <div className="text-white">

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
            className="w-fit text-sm font-medium text-blue-400 transition hover:text-blue-300"
          >
            View All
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
                  key={campaign._id}
                  type="button"
                  onClick={() =>
                    navigate(
                      `/dashboard/campaigns/${campaign._id}`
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
