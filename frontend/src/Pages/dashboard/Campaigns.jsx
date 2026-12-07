import { useEffect, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getCampaigns } from "../../services/campaignService";

const filters = ["All", "Active", "Completed", "Draft"];

export default function Campaigns() {
  const [activeFilter, setActiveFilter] = useState("All");
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const fetchCampaigns = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getCampaigns();
      setCampaigns(data);
    } catch (err) {
      setError(err.message || "Failed to fetch campaigns.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const filteredCampaigns =
    activeFilter === "All"
      ? campaigns
      : campaigns.filter(
          (campaign) =>
            (campaign.status || "Draft").toLowerCase() ===
            activeFilter.toLowerCase()
        );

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
      {/* Page Heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Campaigns</h1>
          <p className="mt-2 text-sm text-[#8491A8]">
            Manage and track all your marketing campaigns.
          </p>
        </div>

        <button
          onClick={() => navigate("/dashboard/campaigns/create")}
          className="flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#090A0E] transition-all duration-200 hover:bg-[#D1D5DB] hover:shadow-lg hover:shadow-white/10 active:scale-[0.98]"
        >
          <Plus size={18} />
          Create Campaign
        </button>
      </div>

      {/* Campaign Filters */}
      <div className="mt-8 mb-6 flex flex-wrap gap-2">
        {filters.map((filter) => (
          <button
            key={filter}
            onClick={() => setActiveFilter(filter)}
            className={`flex items-center justify-between gap-2 rounded-lg px-4 py-2 text-sm font-medium transitionn ${
              activeFilter === filter
                ? "bg-white text-[#0C0F17]"
                : "border border-[#252B3A] bg-[#111722] text-[#8491A8] hover:border-[#47536B] hover:text-white"
            }`}
          >
            {filter}
          </button>
        ))}
      </div>

      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-semibold text-white">
          {filters.find(
            (filter) => filter === activeFilter
          )} Campaigns
        </h2>

        <p className="text-xs text-[#8491A8]">
          {filteredCampaigns.length} records found
        </p>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="mt-10 flex items-center justify-center gap-2 text-sm text-[#8491A8]">
          <RefreshCw size={16} className="animate-spin" />
          Loading campaigns...
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-center">
          <p className="text-sm text-red-400">{error}</p>

          <button
            onClick={fetchCampaigns}
            className="mt-3 text-sm font-medium text-white hover:underline"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Campaign List */}
      {!loading && !error && (
        <div className="mt-6 space-y-3">
          {filteredCampaigns.length > 0 ? (
            filteredCampaigns.map((campaign) => {
              const status = campaign.status || "Draft";

              const platforms = Array.isArray(campaign.platforms)
                ? campaign.platforms.join(", ")
                : campaign.platforms || "No platform";

              return (
                <button
                  key={campaign._id}
                  type="button"
                  onClick={() =>
                    navigate(`/dashboard/campaigns/${campaign._id}`)
  }
                  className="flex flex-col gap-3 rounded-xl border border-[#252B3A] bg-[#111722] p-5 px-10 transition hover:border-white/30 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <h3 className="font-semibold text-white">
                      {campaign.name}
                    </h3>

                    <p className="mt-1 text-sm text-[#8491A8]">
                      {platforms} · {formatDate(campaign.createdAt)}
                    </p>
                  </div>

                  <span
                    className={`w-fit rounded-full px-3 py-1 text-xs font-medium ${
                      status.toLowerCase() === "active"
                        ? "bg-emerald-500/10 text-emerald-400"
                        : status.toLowerCase() === "completed"
                        ? "bg-blue-500/10 text-blue-400"
                        : "bg-amber-500/10 text-amber-400"
                    }`}
                  >
                    {status}
                  </span>
                </button>
              );
            })
          ) : (
            <div className="rounded-xl border border-[#252B3A] bg-[#111722] py-12 text-center">
              <p className="text-sm text-[#8491A8]">
                No {activeFilter.toLowerCase()} campaigns found.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
