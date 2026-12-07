
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  RefreshCw,
  Sparkles,
  CalendarDays,
  FileText,
} from "lucide-react";

import { getCampaignById } from "../../services/campaignService";

export default function CampaignDetails() {
  const { campaignId } = useParams();
  const navigate = useNavigate();

  const [campaign, setCampaign] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchCampaign = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getCampaignById(campaignId);
      setCampaign(data);
    } catch (err) {
      setError(err.message || "Failed to load campaign.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaign();
  }, [campaignId]);

  const formatDate = (date) => {
    if (!date) return "Unavailable";

    return new Date(date).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-sm text-[#8491A8]">
        <RefreshCw size={17} className="animate-spin" />
        Loading campaign...
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-center">
        <p className="text-sm text-red-400">
          {error || "Campaign not found."}
        </p>

        <button
          onClick={fetchCampaign}
          className="mt-4 text-sm font-medium text-white hover:underline"
        >
          Try Again
        </button>
      </div>
    );
  }

  const companyContent =
    campaign.content && typeof campaign.content === "object"
      ? campaign.content
      : null;

  return (
    <div className="text-white">
      {/* Back Button */}
      <button
        onClick={() => navigate("/dashboard/campaigns")}
        className="mb-6 flex items-center gap-2 text-sm text-[#8491A8] transition hover:text-white"
      >
        <ArrowLeft size={17} />
        Back to Campaigns
      </button>

      {/* Campaign Heading */}
      <div>
        <h1 className="text-2xl font-bold">{campaign.name}</h1>
        <p className="mt-2 text-sm text-[#8491A8]">
          View and manage this campaign and its posts.
        </p>
      </div>

      {/* Campaign Overview */}
      <div className="mt-8 rounded-xl border border-[#252B3A] bg-[#111722] p-6">
        <h2 className="text-lg font-semibold">Campaign Overview</h2>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <p className="text-xs text-[#8491A8]">Platforms</p>
            <p className="mt-2 text-sm">
              {Array.isArray(campaign.platforms)
                ? campaign.platforms.join(", ")
                : "Not specified"}
            </p>
          </div>

          <div>
            <p className="text-xs text-[#8491A8]">Content Tone</p>
            <p className="mt-2 text-sm capitalize">
              {campaign.tone || "Professional"}
            </p>
          </div>

          <div>
            <p className="text-xs text-[#8491A8]">Company Content</p>
            <p className="mt-2 text-sm">
              {companyContent?.title || "Content information unavailable"}
            </p>
          </div>

          <div>
            <p className="text-xs text-[#8491A8]">Created On</p>
            <p className="mt-2 flex items-center gap-2 text-sm">
              <CalendarDays size={15} className="text-[#8491A8]" />
              {formatDate(campaign.createdAt)}
            </p>
          </div>
        </div>
      </div>

      {/* Campaign Posts */}
      <div className="mt-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-semibold">Campaign Posts</h2>
            <p className="mt-1 text-sm text-[#8491A8]">
              Manage all posts associated with this campaign.
            </p>
          </div>

          <button
            onClick={() =>
              navigate(
                `/dashboard/campaigns/${campaignId}/generate`
              )
            }
            className="flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-[#090A0E] transition hover:bg-[#D1D5DB]"
          >
            <Sparkles size={17} />
            Generate Posts
          </button>
        </div>

        {/* Empty State - Until Post API Is Integrated */}
        <div className="mt-6 rounded-xl border border-[#252B3A] bg-[#111722] px-6 py-14 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#1B2332]">
            <FileText size={25} className="text-[#8491A8]" />
          </div>

          <h3 className="mt-4 font-semibold">
            No posts generated yet
          </h3>

          <p className="mx-auto mt-2 max-w-md text-sm text-[#8491A8]">
            Generate AI-powered posts for the platforms selected
            in this campaign. Your generated posts will appear here.
          </p>
        </div>
      </div>
    </div>
  );
}
