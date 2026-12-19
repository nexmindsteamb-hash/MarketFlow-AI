
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  RefreshCw,
  Save,
} from "lucide-react";

import {
  getCampaignById,
  updateCampaign,
} from "../../services/campaignService";

import { getCompanyContents } from "../../services/companyContentService";

const platforms = ["instagram", "facebook", "linkedIn"];

const tones = [
  "professional",
  "friendly",
  "casual",
  "promotional",
];

const statuses = [
  { label: "Draft", value: "draft" },
  { label: "Active", value: "active" },
  { label: "Completed", value: "completed" },
  { label: "Archived", value: "archived" },
];

export default function EditCampaign() {
  const { campaignId } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    content: "",
    platforms: [],
    tone: "professional",
    status: "draft",
  });

  const [approvedContents, setApprovedContents] = useState([]);
  const [originalContentId, setOriginalContentId] = useState("");
  const [currentContentTitle, setCurrentContentTitle] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Fetch campaign and approved company content
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [campaign, companyData] = await Promise.all([
        getCampaignById(campaignId),
        getCompanyContents(),
      ]);

      if (!campaign) {
        throw new Error("Campaign not found.");
      }

      const contentReference = campaign.content;

      const contentId =
        contentReference && typeof contentReference === "object"
          ? String(contentReference._id)
          : String(contentReference || "");

      const contentTitle =
        contentReference && typeof contentReference === "object"
          ? contentReference.title || ""
          : "";

      const approved = Array.isArray(companyData)
        ? companyData.filter(
            (item) => item.status?.toLowerCase() === "approved"
          )
        : [];

      setApprovedContents(approved);
      setOriginalContentId(contentId);
      setCurrentContentTitle(contentTitle);

      setFormData({
        name: campaign.name || "",
        content: contentId,
        platforms: Array.isArray(campaign.platforms)
          ? campaign.platforms
          : [],
        tone: campaign.tone || "professional",
        status: campaign.status?.toLowerCase() || "draft",
      });
    } catch (err) {
      setError(err.message || "Failed to load campaign.");
    } finally {
      setLoading(false);
    }
  }, [campaignId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handle text and select changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Handle platform selection
  const handlePlatformChange = (platform) => {
    setFormData((prev) => ({
      ...prev,
      platforms: prev.platforms.includes(platform)
        ? prev.platforms.filter((item) => item !== platform)
        : [...prev.platforms, platform],
    }));
  };

  // Submit updated campaign
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.name.trim()) {
      setError("Please enter a campaign name.");
      return;
    }

    if (!formData.content) {
      setError("Please select company content.");
      return;
    }

    if (formData.platforms.length === 0) {
      setError("Please select at least one platform.");
      return;
    }

    try {
      setSaving(true);

      const campaignData = {
        name: formData.name.trim(),
        platforms: formData.platforms,
        tone: formData.tone,
        status: formData.status,
      };

      // Send content only if the selection has changed.
      // This allows editing other fields even if the original
      // company content is no longer approved.
      if (formData.content !== originalContentId) {
        campaignData.content = formData.content;
      }

      await updateCampaign(campaignId, campaignData);

      // Return to the updated campaign details
      navigate(`/dashboard/campaigns/${campaignId}`);
    } catch (err) {
      setError(err.message || "Failed to update campaign.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-sm text-[#8491A8]">
        <RefreshCw size={17} className="animate-spin" />
        Loading campaign details...
      </div>
    );
  }

  if (error && !formData.name) {
    return (
      <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-center">
        <p className="text-sm text-red-400">{error}</p>

        <button
          onClick={fetchData}
          className="mt-3 text-sm font-medium text-white hover:underline"
        >
          Try Again
        </button>
      </div>
    );
  }

  const currentContentExists = approvedContents.some(
    (item) => String(item._id) === originalContentId
  );

  return (
    <div className="max-w-3xl text-white">

      {/* Page Heading */}
      <button
        type="button"
        onClick={() =>
          navigate(`/dashboard/campaigns/${campaignId}`)
        }
        className="mb-6 flex items-center gap-2 text-sm text-[#8491A8] transition hover:text-white"
      >
        <ArrowLeft size={17} />
        Back to Campaign
      </button>

      <div className="mb-7">
        <h1 className="text-2xl font-bold">
          Edit Campaign
        </h1>

        <p className="mt-2 text-sm text-[#8491A8]">
          Update your campaign information and preferences.
        </p>
      </div>

      {/* Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-7 rounded-2xl border border-[#252B3A] bg-[#111722] p-6 sm:p-8"
      >

        {/* Campaign Name */}
        <div>
          <label
            htmlFor="name"
            className="mb-2 block text-sm font-medium text-[#D1D5DB]"
          >
            Campaign Name
          </label>

          <input
            id="name"
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="Enter campaign name"
            required
            className="w-full rounded-lg border border-[#252B3A] bg-[#090A0E] px-4 py-3 text-sm text-white outline-none transition placeholder:text-[#71809A] focus:border-[#64748B]"
          />
        </div>

        {/* Company Content */}
        <div>
          <label
            htmlFor="content"
            className="mb-2 block text-sm font-medium text-[#D1D5DB]"
          >
            Company Content
          </label>

          <select
            id="content"
            name="content"
            value={formData.content}
            onChange={handleChange}
            required
            className="w-full rounded-lg border border-[#252B3A] bg-[#090A0E] px-4 py-3 text-sm text-white outline-none transition focus:border-[#64748B]"
          >
            <option value="" disabled>
              Select company content
            </option>

            {/* Preserve the existing selection if it is no longer approved */}
            {formData.content &&
              !currentContentExists && (
                <option value={originalContentId} disabled>
                  {currentContentTitle || "Existing company content"} (not currently approved)
                </option>
              )}

            {approvedContents.map((item) => (
              <option key={item._id} value={item._id}>
                {item.title} ({item.type})
              </option>
            ))}
          </select>

          <p className="mt-2 text-xs text-[#71809A]">
            Only approved company content is available for new selections.
          </p>
        </div>

        {/* Platforms */}
        <div>
          <label className="mb-3 block text-sm font-medium text-[#D1D5DB]">
            Select Platforms
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {platforms.map((platform) => (
              <label
                key={platform}
                className={`flex cursor-pointer items-center gap-3 rounded-lg border p-4 text-sm transition ${
                  formData.platforms.includes(platform)
                    ? "border-white/40 bg-white/5 text-white"
                    : "border-[#252B3A] bg-[#090A0E] text-[#8491A8] hover:border-[#47536B]"
                }`}
              >
                <input
                  type="checkbox"
                  checked={formData.platforms.includes(platform)}
                  onChange={() => handlePlatformChange(platform)}
                  className="h-4 w-4 accent-white"
                />

                {platform}
              </label>
            ))}
          </div>
        </div>

        {/* Tone */}
        <div>
          <label
            htmlFor="tone"
            className="mb-2 block text-sm font-medium text-[#D1D5DB]"
          >
            Content Tone
          </label>

          <select
            id="tone"
            name="tone"
            value={formData.tone}
            onChange={handleChange}
            className="w-full rounded-lg border border-[#252B3A] bg-[#090A0E] px-4 py-3 text-sm capitalize text-white outline-none transition focus:border-[#64748B]"
          >
            {tones.map((tone) => (
              <option key={tone} value={tone}>
                {tone}
              </option>
            ))}
          </select>
        </div>

        {/* Campaign Status */}
        <div>
          <label
            htmlFor="status"
            className="mb-2 block text-sm font-medium text-[#D1D5DB]"
          >
            Campaign Status
          </label>

          <select
            id="status"
            name="status"
            value={formData.status}
            onChange={handleChange}
            className="w-full rounded-lg border border-[#252B3A] bg-[#090A0E] px-4 py-3 text-sm capitalize text-white outline-none transition focus:border-[#64748B]"
          >
            {statuses.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
        </div>

        {/* Error Message */}
        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Form Actions */}
        <div className="flex flex-col-reverse justify-end gap-3 border-t border-[#252B3A] pt-6 sm:flex-row">

          <button
            type="button"
            disabled={saving}
            onClick={() =>
              navigate(`/dashboard/campaigns/${campaignId}`)
            }
            className="rounded-lg border border-[#252B3A] px-5 py-2.5 text-sm font-medium text-[#A2AEC2] transition hover:bg-[#252B3A] hover:text-white disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving}
            className="flex items-center justify-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#090A0E] transition hover:bg-[#D1D5DB] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <RefreshCw size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}

            {saving ? "Saving Changes..." : "Save Changes"}
          </button>
        </div>

      </form>
    </div>
  );
}
