
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  RefreshCw,
  Sparkles,
  CalendarDays,
  FileText,
  Clock,
  Image as ImageIcon,
} from "lucide-react";

import { getCampaignById } from "../../services/campaignService";
import { getPosts } from "../../services/postService";

export default function CampaignDetails() {
  const { campaignId } = useParams();
  const navigate = useNavigate();

  const [campaign, setCampaign] = useState(null);
  const [posts, setPosts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [postsLoading, setPostsLoading] = useState(true);
  const [error, setError] = useState("");
  const [postsError, setPostsError] = useState("");

  // Fetch campaign details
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

  // Fetch and filter campaign posts
  const fetchCampaignPosts = async () => {
    try {
      setPostsLoading(true);
      setPostsError("");

      const response = await getPosts();

      // API response: { success, count, data }
      const allPosts = Array.isArray(response)
        ? response
        : response?.data || [];

      // Only keep posts belonging to this campaign
      const campaignPosts = allPosts.filter((post) => {
        const postCampaignId =
          post.campaign?._id || post.campaign;

        return String(postCampaignId) === String(campaignId);
      });

      setPosts(campaignPosts);
    } catch (err) {
      setPostsError(err.message || "Failed to load campaign posts.");
    } finally {
      setPostsLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaign();
    fetchCampaignPosts();
  }, [campaignId]);

  const formatDate = (date) => {
    if (!date) return "Unavailable";

    return new Date(date).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatDateTime = (date) => {
    if (!date) return "Not scheduled";

    return new Date(date).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const getStatusStyle = (status) => {
    const styles = {
      draft: "bg-gray-500/10 text-gray-400 border-gray-500/20",
      approved: "bg-green-500/10 text-green-400 border-green-500/20",
      scheduled: "bg-blue-500/10 text-blue-400 border-blue-500/20",
      publishing: "bg-purple-500/10 text-purple-400 border-purple-500/20",
      published: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
      failed: "bg-red-500/10 text-red-400 border-red-500/20",
      cancelled: "bg-orange-500/10 text-orange-400 border-orange-500/20",
    };

    return styles[status] || "bg-gray-500/10 text-gray-400 border-gray-500/20";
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
        {/* <p className="mt-2 text-sm text-[#8491A8]">
          Associated content: {campaign.content?.title || "Not available"}
        </p> */}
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
            onClick={() => navigate("/dashboard/content-studio")}
            className="flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-[#090A0E] transition hover:bg-[#D1D5DB]"
          >
            <Sparkles size={17} />
            Generate Posts
          </button>
        </div>

        {/* Posts Loading */}
        {postsLoading && (
          <div className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-[#252B3A] bg-[#111722] py-14 text-sm text-[#8491A8]">
            <RefreshCw size={17} className="animate-spin" />
            Loading campaign posts...
          </div>
        )}

        {/* Posts Error */}
        {!postsLoading && postsError && (
          <div className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-center">
            <p className="text-sm text-red-400">{postsError}</p>

            <button
              onClick={fetchCampaignPosts}
              className="mt-4 text-sm font-medium text-white hover:underline"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty State */}
        {!postsLoading && !postsError && posts.length === 0 && (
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
        )}

        {/* Posts List */}
        {!postsLoading && !postsError && posts.length > 0 && (
          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            {posts.map((post) => (
              <div
                key={post._id}
                className="rounded-xl border border-[#252B3A] bg-[#111722] p-5 transition hover:border-white/20"
              >
                {/* Post Header */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold capitalize">
                      {post.platform || post.account?.platform || "Social Post"}
                    </p>

                    <p className="mt-1 text-xs text-[#8491A8]">
                      {post.account?.accountName || "Connected account"}
                    </p>
                  </div>

                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${getStatusStyle(
                      post.status
                    )}`}
                  >
                    {post.status}
                  </span>
                </div>

                {/* Post Text */}
                <p className="mt-5 whitespace-pre-wrap text-sm leading-6 text-[#C4CAD5]">
                  {post.text || "No post text available."}
                </p>

                {/* Post Images */}
                {Array.isArray(post.imageRefs) && post.imageRefs.length > 0 && (
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    {post.imageRefs.map((imageRef, index) => (
                      <div
                        key={`${post._id}-${index}`}
                        className="overflow-hidden rounded-lg border border-[#252B3A]"
                      >
                        <img
                          src={imageRef}
                          alt={`Post image ${index + 1}`}
                          className="h-36 w-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {/* Post Footer */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#252B3A] pt-4">
                  <div className="flex items-center gap-2 text-xs text-[#8491A8]">
                    <Clock size={14} />

                    {post.status === "scheduled"
                      ? formatDateTime(post.scheduledFor)
                      : `Created ${formatDate(post.createdAt)}`}
                  </div>

                  {/* <button
                    onClick={() =>
                      navigate(`/dashboard/posts/${post._id}`)
                    }
                    className="text-xs font-medium text-white transition hover:underline"
                  >
                    View Details
                  </button> */}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
