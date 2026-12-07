
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Sparkles, RefreshCw } from "lucide-react";

import { getCompanyContents } from "../../services/companyContentService";
import { createCampaign } from "../../services/campaignService";
const platforms = ["facebook", "instagram", "linkedin"];

const tones = ["professional", "friendly", "energetic"];

export default function CreateCampaign() {
  const navigate = useNavigate();

  const [companyContents, setCompanyContents] = useState([]);
  const [loadingContents, setLoadingContents] = useState(true);
  const [contentError, setContentError] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    content: "",
    platforms: [],
    tone: "professional",
  });

  // Fetch approved company content
  const fetchCompanyContents = async () => {
    try {
      setLoadingContents(true);
      setContentError("");

      const data = await getCompanyContents();

      const approvedContents = data.filter(
        (item) => item.status?.toLowerCase() === "approved"
      );

      setCompanyContents(approvedContents);
    } catch (error) {
      setContentError(
        error.message || "Failed to fetch company content."
      );
    } finally {
      setLoadingContents(false);
    }
  };

  useEffect(() => {
    fetchCompanyContents();
  }, []);

  // Handle input changes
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

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    setSubmitError("");
    setSubmitSuccess("");

    if (!formData.name.trim()) {
      setSubmitError("Please enter a campaign name.");
      return;
    }

    if (!formData.content) {
      setSubmitError("Please select company content.");
      return;
    }

    if (formData.platforms.length === 0) {
      setSubmitError("Please select at least one platform.");
      return;
    }

    try {
      setSubmitting(true);

      const campaignData = {
        name: formData.name.trim(),
        content: formData.content,
        platforms: formData.platforms,
        tone: formData.tone,
      };

      const response = await createCampaign(campaignData);

      setSubmitSuccess(
        response.message || "Campaign created successfully!"
      );

      // Reset the form after successful creation
      setFormData({
        name: "",
        content: "",
        platforms: [],
        tone: "professional",
      });

      if (response.success) {
        console.log("Campaign created successfully:", response);
        navigate("/dashboard/campaigns");
      }
    } catch (error) {
      setSubmitError(error.message || "Failed to create campaign.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="text-white">

      {/* Page Heading */}
      <div className="mb-8">
        <button
          type="button"
          onClick={() => navigate("/dashboard/campaigns")}
          className="mb-5 flex items-center gap-2 text-sm text-[#8491A8] transition hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to Campaigns
        </button>

        <h1 className="text-2xl font-bold">
          Create Campaign
        </h1>

        <p className="mt-2 text-sm text-[#8491A8]">
          Set up a new marketing campaign for your business.
        </p>
      </div>

      {/* Campaign Form */}
      <form
        onSubmit={handleSubmit}
        className="max-w-3xl rounded-2xl border border-[#252B3A] bg-[#111722] p-6 sm:p-8"
      >
        <div className="space-y-6">

          {/* Campaign Name */}
          <div>
            <label className="mb-2 block text-sm font-medium text-[#D1D5DB]">
              Campaign Name
              <span className="ml-1 text-red-400">*</span>
            </label>

            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter campaign name"
              required
              className="w-full rounded-xl border border-[#252B3A] bg-[#090A0E] px-4 py-3 text-sm text-white outline-none transition placeholder:text-[#71809A] focus:border-blue-500"
            />
          </div>

          {/* Approved Company Content */}
          <div>
            <label className="mb-2 block text-sm font-medium text-[#D1D5DB]">
              Select Approved Company Content
              <span className="ml-1 text-red-400">*</span>
            </label>

            <select
              name="content"
              value={formData.content}
              onChange={handleChange}
              required
              disabled={loadingContents || companyContents.length === 0}
              className="w-full rounded-xl border border-[#252B3A] bg-[#090A0E] px-4 py-3 text-sm text-white outline-none transition focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <option value="" disabled>
                {loadingContents
                  ? "Loading company content..."
                  : companyContents.length === 0
                  ? "No approved content available"
                  : "Select company content"}
              </option>

              {companyContents.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.title} ({item.type})
                </option>
              ))}
            </select>

            {loadingContents && (
              <p className="mt-2 flex items-center gap-2 text-xs text-[#71809A]">
                <RefreshCw size={13} className="animate-spin" />
                Fetching approved company content...
              </p>
            )}

            {!loadingContents && !contentError && (
              <p className="mt-2 text-xs text-[#71809A]">
                {companyContents.length} approved content records available.
              </p>
            )}

            {contentError && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-red-400">
                  {contentError}
                </p>

                <button
                  type="button"
                  onClick={fetchCompanyContents}
                  className="text-xs font-medium text-white underline hover:text-[#D1D5DB]"
                >
                  Try Again
                </button>
              </div>
            )}

            {!loadingContents &&
              !contentError &&
              companyContents.length === 0 && (
                <p className="mt-2 text-xs text-amber-400">
                  No approved company content found. Please approve content before creating a campaign.
                </p>
              )}
          </div>

          {/* Platforms */}
          <div>
            <label className="mb-3 block text-sm font-medium text-[#D1D5DB]">
              Select Platforms
              <span className="ml-1 text-red-400">*</span>
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {platforms.map((platform) => (
                <label
                  key={platform}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${
                    formData.platforms.includes(platform)
                      ? "border-blue-500 bg-blue-500/10"
                      : "border-[#252B3A] bg-[#090A0E] hover:border-[#47536B]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={formData.platforms.includes(platform)}
                    onChange={() => handlePlatformChange(platform)}
                    className="h-4 w-4 accent-blue-500"
                  />

                  <span className="text-sm font-medium text-white">
                    {platform}
                  </span>
                </label>
              ))}
            </div>

            <p className="mt-2 text-xs text-[#71809A]">
              You can select multiple platforms.
            </p>
          </div>

          {/* Campaign Tone */}
          <div>
            <label className="mb-2 block text-sm font-medium text-[#D1D5DB]">
              Campaign Tone
            </label>

            <select
              name="tone"
              value={formData.tone}
              onChange={handleChange}
              className="w-full rounded-xl border border-[#252B3A] bg-[#090A0E] px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
            >
              {tones.map((tone) => (
                <option key={tone} value={tone}>
                  {tone.charAt(0).toUpperCase() + tone.slice(1)}
                </option>
              ))}
            </select>
          </div>

        </div>

        {submitError && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
            {submitError}
          </div>
        )}

        {submitSuccess && (
          <div className="rounded-lg border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-400">
            {submitSuccess}
          </div>
        )}

        {/* Form Actions */}
        <div className="mt-8 flex flex-col-reverse justify-end gap-3 border-t border-[#252B3A] pt-6 sm:flex-row">

          <button
            type="button"
            onClick={() => navigate("/dashboard/campaigns")}
            className="rounded-xl border border-[#252B3A] px-5 py-3 text-sm font-medium text-[#A2AEC2] transition hover:bg-[#1A2332] hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || loadingContents || companyContents.length === 0}
            className="flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#090A0E] transition-all duration-200 ease-in-out hover:bg-[#D1D5DB] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles size={17} />
            {submitting ? "Creating Campaign..." : "Create Campaign"}
          </button>
          {/* <button
            type="submit"
            disabled={
              loadingContents ||
              companyContents.length === 0 ||
              !!contentError
            }
            className="flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#090A0E] transition-all duration-200 ease-in-out hover:bg-[#D1D5DB] hover:shadow-lg hover:shadow-white/10 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles size={17} />
            Create Campaign
          </button> */}

        </div>
      </form>
    </div>
  );
}
