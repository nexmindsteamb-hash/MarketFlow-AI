import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Sparkles,
  RefreshCw,
  Copy,
  Check,
  BookmarkPlus,
  FileText,
  AlertCircle,
} from "lucide-react";

import { getCompanyContents } from "../../services/companyContentService";
import { saveDraft } from "../../services/generatedContentService";
import {
  generateAIContent,
  regenerateAIContent,
} from "../../services/aiService";
import { getCampaigns } from "../../services/campaignService";

const PLATFORMS = ["instagram", "facebook", "linkedin"];
const TONES = ["friendly", "professional", "energetic"];
const GOALS = ["leads", "awareness", "engagement", "promotion"];
const inputCls =
  "w-full rounded-lg border border-[#252B3A] bg-[#0B0F17] px-3.5 py-2.5 text-sm text-white placeholder:text-[#8491A8]/60 focus:border-[#3B82F6]/60 focus:outline-none";

const extractList = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.items)) return res.items;
  if (Array.isArray(res?.data)) return res.data;
  return [];
};

const normalizeItem = (item) => ({
  _id: item._id || item.id || null,
  caption: item.caption || "",
  cta: item.cta || "",
  description: item.description || "",
  hashtags: Array.isArray(item.hashtags)
    ? item.hashtags.join(" ")
    : item.hashtags || "",
  warnings: Array.isArray(item.warnings)
    ? item.warnings
    : Array.isArray(item.unsupportedClaims)
      ? item.unsupportedClaims
      : [],
  model: item.model || "gemini",
});

const resolveCampaignContent = (campaign, allContents) => {
  if (!campaign?.content) return null;

  const linkedId =
    typeof campaign.content === "object"
      ? campaign.content._id || campaign.content.id
      : campaign.content;

  const fullContent = allContents.find(
    (c) => String(c._id || c.id) === String(linkedId)
  );

  if (typeof campaign.content === "object") {
    return fullContent
      ? { ...campaign.content, ...fullContent }
      : campaign.content;
  }

  return fullContent || null;
};

export default function ContentStudio() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedCampaignId = searchParams.get("campaignId") || "";

  // Reference data
  const [contents, setContents] = useState([]);
  const [campaigns, setCampaigns] = useState([]);

  // Step 1: Campaign & AI Generation inputs
  const [campaignId, setCampaignId] = useState("");
  const [platform, setPlatform] = useState("instagram");
  const [tone, setTone] = useState("friendly");
  const [goal, setGoal] = useState("leads");
  const [item, setItem] = useState(null);
  const [instruction, setInstruction] = useState("");
  const [savedGeneratedContent, setSavedGeneratedContent] = useState(null);

  // UI state
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);

  const applyCampaignDefaults = (campaign) => {
    if (!campaign) {
      setCampaignId("");
      setSavedGeneratedContent(null);
      setItem(null);
      setInstruction("");
      return;
    }

    const nextId = campaign._id || campaign.id || "";
    const allowedPlatforms = Array.isArray(campaign.platforms)
      ? campaign.platforms
      : [];

    setCampaignId(nextId);
    if (allowedPlatforms.length > 0) {
      setPlatform(allowedPlatforms[0]);
    }
    if (campaign.tone && TONES.includes(campaign.tone)) {
      setTone(campaign.tone);
    }
    setSavedGeneratedContent(null);
    setItem(null);
    setInstruction("");
  };

  useEffect(() => {
    Promise.all([getCompanyContents(), getCampaigns().catch(() => [])])
      .then(([contentRes, campaignRes]) => {
        const allContents = extractList(contentRes);
        const campList = extractList(campaignRes);

        setContents(allContents);
        setCampaigns(campList);

        const initialCampaign =
          (preselectedCampaignId &&
            campList.find(
              (c) => (c._id || c.id) === preselectedCampaignId
            )) ||
          campList[0] ||
          null;

        if (initialCampaign) {
          applyCampaignDefaults(initialCampaign);
        }
      })
      .catch((err) => setError(err.message || "Failed to load studio data."));
  }, [preselectedCampaignId]);

  const selectedCampaign =
    campaigns.find((c) => (c._id || c.id) === campaignId) || null;
  const campaignPlatforms = Array.isArray(selectedCampaign?.platforms)
    ? selectedCampaign.platforms
    : [];
  const selectedContent = resolveCampaignContent(selectedCampaign, contents);
  const contentId = selectedContent?._id || selectedContent?.id || "";
  const isContentApproved =
    selectedContent?.status?.toLowerCase() === "approved";

  const combinedText = item
    ? [item.caption.trim(), item.cta.trim(), item.hashtags.trim()]
        .filter(Boolean)
        .join("\n\n")
    : "";

  const handleCampaignChange = (nextCampaignId) => {
    setError("");
    setMessage("");
    const nextCampaign =
      campaigns.find((c) => (c._id || c.id) === nextCampaignId) || null;
    applyCampaignDefaults(nextCampaign);
  };

  const handlePlatformChange = (nextPlatform) => {
    if (!campaignPlatforms.includes(nextPlatform)) return;
    setPlatform(nextPlatform);
  };

  const handleGenerate = async () => {
    if (!selectedCampaign) {
      return setError("Please select a campaign first.");
    }
    if (!contentId) {
      return setError("No company content is linked to this campaign.");
    }
    if (!isContentApproved) {
      return setError(
        "This campaign's linked content is not approved yet. Approve it before generating."
      );
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const res = await generateAIContent({
        companyItem: { id: contentId },
        platform,
        tone,
        goal,
        variations: 1,
      });
      const first = res?.data?.items?.[0];
      if (!first) return setError("No content was generated. Try again.");
      setSavedGeneratedContent(null);
      setItem(normalizeItem(first));
    } catch (err) {
      console.error("Generate AI error:", err);
      setError(err.message || "Failed to generate content.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerate = async () => {
    if (!item || !instruction.trim()) {
      return setError("Please enter a regeneration instruction.");
    }
    if (!contentId || !isContentApproved) {
      return setError("Campaign content must be approved to regenerate.");
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const res = await regenerateAIContent({
        companyItem: { id: contentId },
        platform,
        tone,
        goal,
        variations: 1,
        instruction: instruction.trim(),
        previousContent: {
          caption: item.caption,
          hashtags: item.hashtags.split(/\s+/).filter(Boolean),
        },
      });
      const first = res?.data?.items?.[0];
      if (first) {
        setSavedGeneratedContent(null);
        setItem(normalizeItem(first));
        setInstruction("");
        setMessage("Content regenerated.");
      }
    } catch (err) {
      setError(err.message || "Failed to regenerate content.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(combinedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleSaveGeneratedContent = async () => {
  setError("");
  setMessage("");

  if (!selectedCampaign || !campaignId) {
    return setError("Please select a campaign.");
  }

  if (!contentId || !isContentApproved) {
    return setError(
      "The campaign's linked company content must be approved."
    );
  }

  if (!campaignPlatforms.includes(platform)) {
    return setError("Selected platform is not enabled for this campaign.");
  }

  if (!combinedText.trim() || !item?.caption.trim()) {
    return setError("Please generate content with a valid caption.");
  }

  const hashtags = item.hashtags
    .split(/\s+/)
    .map((tag) => tag.trim())
    .filter(Boolean);

  const payload = {
    campaignId,
    platform,
    caption: item.caption.trim(),
    hashtags,
    description: item.description || "",
    cta: item.cta.trim(),
    model: item.model || "gemini",
    warnings: item.warnings || [],
  };

  try {
    setSaving(true);

    const response = await saveDraft(payload);

    if (!response?.success || !response?.data?._id) {
      throw new Error(
        response?.message || "Failed to save generated content."
      );
    }

    setSavedGeneratedContent(response.data);

    setMessage(
      `Generated content saved successfully as version ${response.data.version}. It is awaiting admin approval.`
    );

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  } catch (err) {
    console.error("Save generated content error:", err);

    setError(err.message || "Failed to save generated content.");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  } finally {
    setSaving(false);
  }
};

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-2xl font-bold">AI Content Studio</h2>
        </div>
      </div>

      {/* Feedback */}
      {error && (
        <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
          {error}
        </div>
      )}
      {message && (
        <div className="mb-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-400">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* STEP 1: Select Campaign -> Auto-load Content -> Generate */}
        <section className="space-y-4 rounded-xl border border-[#252B3A] bg-[#111722] p-5 lg:col-span-5">
          <h3 className="text-sm font-semibold text-[#8491A8]">
            Generate Content
          </h3>

          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Campaign <span className="text-red-400">*</span>
            </label>
            <select
              className={inputCls}
              value={campaignId}
              onChange={(e) => handleCampaignChange(e.target.value)}
            >
              <option value="">Select campaign</option>
              {campaigns.map((c) => (
                <option key={c._id || c.id} value={c._id || c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Auto-loaded CompanyContent linked to the selected campaign */}
          {selectedCampaign && (
            <div className="rounded-lg border border-[#252B3A] bg-[#0B0F17] p-3.5">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8491A8]">
                  <FileText size={13} />
                  Linked Company Content
                </span>
                {selectedContent && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${
                      isContentApproved
                        ? "bg-emerald-500/15 text-emerald-400"
                        : "bg-amber-500/15 text-amber-400"
                    }`}
                  >
                    {selectedContent.status || "unknown"}
                  </span>
                )}
              </div>

              {selectedContent ? (
                <>
                  <p className="text-sm font-semibold text-white">
                    {selectedContent.title || "Untitled content"}
                  </p>
                  {selectedContent.text && (
                    <p className="mt-1 line-clamp-3 text-sm text-white">
                      {selectedContent.text}
                    </p>
                  )}
                  {!isContentApproved && (
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-amber-400">
                      <AlertCircle size={13} />
                      Approve this content before generating AI posts.
                    </p>
                  )}
                </>
              ) : (
                <p className="flex items-center gap-1.5 text-xs text-red-400">
                  <AlertCircle size={13} />
                  Could not find the company content linked to this campaign.
                </p>
              )}
            </div>
          )}

          <div>
            <span className="mb-1.5 block text-sm font-medium">
              Platform{" "}
              {selectedCampaign && (
                <span className="text-xs font-normal text-[#8491A8]">
                  (from campaign)
                </span>
              )}
            </span>
            <div className="grid grid-cols-3 gap-2">
              {PLATFORMS.map((p) => {
                const isAllowed = campaignPlatforms.includes(p);
                return (
                  <button
                    key={p}
                    type="button"
                    disabled={!selectedCampaign || !isAllowed}
                    onClick={() => handlePlatformChange(p)}
                    title={
                      !selectedCampaign
                        ? "Select a campaign first"
                        : !isAllowed
                          ? "Not enabled for this campaign"
                          : `Generate for ${p}`
                    }
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold capitalize transition ${
                      platform === p && isAllowed
                        ? "border-white bg-white text-[#090A0E]"
                        : isAllowed
                          ? "border-[#252B3A] bg-[#0B0F17] text-[#8491A8] hover:border-[#3B82F6]/50 hover:text-white"
                          : "cursor-not-allowed border-[#252B3A]/50 bg-[#0B0F17]/40 text-[#8491A8]/40"
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Tone</label>
              <select
                className={inputCls}
                value={tone}
                onChange={(e) => setTone(e.target.value)}
              >
                {TONES.map((t) => (
                  <option key={t} value={t} className="capitalize">
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Goal</label>
              <select
                className={inputCls}
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
              >
                {GOALS.map((g) => (
                  <option key={g} value={g} className="capitalize">
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={
              loading ||
              !campaignId ||
              !contentId ||
              !isContentApproved ||
              !campaignPlatforms.includes(platform)
            }
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#090A0E] transition hover:bg-neutral-200 disabled:opacity-50"
          >
            {loading ? (
              <RefreshCw size={16} className="animate-spin" />
            ) : (
              <Sparkles size={16} />
            )}
            {loading ? "Generating..." : "Generate AI Content"}
          </button>
        </section>

        {/* Right Panel: Review + Account + Images + Save */}
        <section className="rounded-xl border border-[#252B3A] bg-[#111722] p-5 lg:col-span-7">
          {!item ? (
            <div className="py-20 text-center text-sm text-[#8491A8]">
              <Sparkles size={26} className="mx-auto mb-3 text-purple-400" />
              Select a campaign and click{" "}
              <strong>Generate AI Content</strong> to preview your post here.
            </div>
          ) : (
            <div className="space-y-5">
              {/* Editable Generated Text */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold capitalize">
                    {platform} Content
                  </h3>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 text-xs text-[#8491A8] transition hover:text-white"
                  >
                    {copied ? (
                      <Check size={14} className="text-emerald-400" />
                    ) : (
                      <Copy size={14} />
                    )}
                    {copied ? "Copied" : "Copy Text"}
                  </button>
                </div>

                <textarea
                  rows={5}
                  className={inputCls}
                  value={item.caption}
                  onChange={(e) => setItem({ ...item, caption: e.target.value })}
                  placeholder="Caption"
                />
                <input
                  type="text"
                  className={inputCls}
                  value={item.cta}
                  onChange={(e) => setItem({ ...item, cta: e.target.value })}
                  placeholder="Call to action (optional)"
                />
                <input
                  type="text"
                  className={`${inputCls} text-blue-400`}
                  value={item.hashtags}
                  onChange={(e) =>
                    setItem({ ...item, hashtags: e.target.value })
                  }
                  placeholder="#hashtags"
                />

                <div className="flex gap-2">
                  <input
                    type="text"
                    className={inputCls}
                    value={instruction}
                    onChange={(e) => setInstruction(e.target.value)}
                    placeholder="Instruction to improve / regenerate..."
                  />
                  <button
                    type="button"
                    onClick={handleRegenerate}
                    disabled={loading}
                    className="shrink-0 rounded-lg bg-purple-500/10 px-4 text-xs font-semibold text-purple-400 transition hover:bg-purple-500/20 disabled:opacity-50"
                  >
                    Regenerate
                  </button>
                </div>
              </div>

              {/* Save Generated Content */}
              <div className="border-t border-[#252B3A] pt-4">
                <div className="mb-4 rounded-lg border border-blue-500/20 bg-blue-500/5 p-3">
                  <div className="flex items-start gap-2">
                    <AlertCircle
                      size={16}
                      className="mt-0.5 shrink-0 text-blue-400"
                    />
                    <div>
                      <p className="text-sm font-medium text-blue-400">
                        Generated Content Approval
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#8491A8]">
                        Save your generated content as a draft. An administrator
                        can review, approve, or reject it before it becomes a
                        social media post.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    {savedGeneratedContent && (
                      <>
                        <p className="text-xs text-emerald-400">
                          <Check size={13} className="mr-1 inline" />
                          Saved as version {savedGeneratedContent.version}
                        </p>
                        <button
                          type="button"
                          onClick={() => navigate("/dashboard/approvals?tab=content")}
                          className="mt-1 text-xs text-blue-400 underline"
                        >
                          Review in Approvals
                        </button>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveGeneratedContent}
                    disabled={saving || loading}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#090A0E] transition hover:bg-neutral-200 disabled:opacity-50"
                  >
                    {saving ? (
                      <RefreshCw size={15} className="animate-spin" />
                    ) : (
                      <BookmarkPlus size={15} />
                    )}

                    {saving
                      ? "Saving..."
                      : savedGeneratedContent
                        ? "Save as New Version"
                        : "Save Generated Content"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}