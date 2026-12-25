import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Sparkles,
  RefreshCw,
  Copy,
  Check,
  BookmarkPlus,
  Send,
  ImagePlus,
  X,
  FileText,
  AlertCircle,
  Link2,
} from "lucide-react";

import { getCompanyContents } from "../../services/companyContentService";
import { getSocialAccounts } from "../../services/socialAccountService";
import { createPost } from "../../services/postService";
import {
  generateAIContent,
  regenerateAIContent,
} from "../../services/aiService";
import { getCampaigns } from "../../services/campaignService";

const PLATFORMS = ["instagram", "facebook", "linkedin"];
const TONES = ["friendly", "professional", "energetic"];
const GOALS = ["leads", "awareness", "engagement", "promotion"];
const ALLOWED_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
];
// Keeps compressed data URLs small enough for Express's default 100kb JSON limit
const MAX_SINGLE_DATA_URL_LENGTH = 85000;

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
  hashtags: Array.isArray(item.hashtags)
    ? item.hashtags.join(" ")
    : item.hashtags || "",
});

const getImageRefs = (record) => {
  if (!record) return [];
  if (Array.isArray(record.imageRefs)) {
    return record.imageRefs.filter(
      (ref) => typeof ref === "string" && ref.trim()
    );
  }
  if (Array.isArray(record.images)) {
    return record.images
      .map((img) => (typeof img === "string" ? img : img?.url))
      .filter((ref) => typeof ref === "string" && ref.trim());
  }
  return typeof record.imageUrl === "string" && record.imageUrl.trim()
    ? [record.imageUrl.trim()]
    : [];
};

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

const fileToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(`Failed to read "${file.name}".`));
    reader.readAsDataURL(file);
  });

const fileToCompressedDataUrl = async (file) => {
  const original = await fileToDataUrl(file);
  if (original.length <= MAX_SINGLE_DATA_URL_LENGTH) {
    return original;
  }

  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error(`Failed to process "${file.name}".`));
    el.src = original;
  });

  let width = Math.min(img.width, 800);
  let quality = 0.72;

  for (let attempt = 0; attempt < 6; attempt++) {
    const scale = width / img.width;
    const height = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const compressed = canvas.toDataURL("image/jpeg", quality);
    if (compressed.length <= MAX_SINGLE_DATA_URL_LENGTH) {
      return compressed;
    }

    width = Math.round(width * 0.75);
    quality = Math.max(0.4, quality - 0.1);
  }

  throw new Error(
    `"${file.name}" is still too large after compression. Try a smaller image or add an image URL.`
  );
};

export default function ContentStudio() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedCampaignId = searchParams.get("campaignId") || "";

  // Reference data
  const [contents, setContents] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loadingAccounts, setLoadingAccounts] = useState(false);
  const [accountsError, setAccountsError] = useState("");

  // Step 1: Campaign & AI Generation inputs
  const [campaignId, setCampaignId] = useState("");
  const [platform, setPlatform] = useState("instagram");
  const [tone, setTone] = useState("friendly");
  const [goal, setGoal] = useState("leads");
  const [item, setItem] = useState(null);
  const [instruction, setInstruction] = useState("");

  // Step 2: Social account & images (string[] matching Post.imageRefs)
  const [accountId, setAccountId] = useState("");
  const [imageRefs, setImageRefs] = useState([]);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [processingImages, setProcessingImages] = useState(false);

  // UI state
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);

  const applyCampaignDefaults = (campaign, allContents) => {
    if (!campaign) {
      setCampaignId("");
      setImageRefs([]);
      setAccountId("");
      setItem(null);
      setInstruction("");
      return;
    }

    const nextId = campaign._id || campaign.id || "";
    const allowedPlatforms = Array.isArray(campaign.platforms)
      ? campaign.platforms
      : [];
    const linkedContent = resolveCampaignContent(campaign, allContents);

    setCampaignId(nextId);
    if (allowedPlatforms.length > 0) {
      setPlatform(allowedPlatforms[0]);
    }
    if (campaign.tone && TONES.includes(campaign.tone)) {
      setTone(campaign.tone);
    }
    setAccountId("");
    setItem(null);
    setInstruction("");
    setImageRefs(getImageRefs(linkedContent));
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
          applyCampaignDefaults(initialCampaign, allContents);
        }
      })
      .catch((err) => setError(err.message || "Failed to load studio data."));
  }, [preselectedCampaignId]);

  useEffect(() => {
    const fetchAccounts = async () => {
      try {
        setLoadingAccounts(true);
        setAccountsError("");

        const response = await getSocialAccounts();

        if (response?.success) {
          setAccounts(response.data || []);
        } else {
          setAccountsError(
            response?.message || "Failed to fetch social accounts"
          );
        }
      } catch (err) {
        console.error("Failed to fetch social accounts:", err);
        setAccountsError(err.message || "Unable to load social accounts");
      } finally {
        setLoadingAccounts(false);
      }
    };

    fetchAccounts();
  }, []);

  const selectedCampaign =
    campaigns.find((c) => (c._id || c.id) === campaignId) || null;
  const campaignPlatforms = Array.isArray(selectedCampaign?.platforms)
    ? selectedCampaign.platforms
    : [];
  const selectedContent = resolveCampaignContent(selectedCampaign, contents);
  const contentId = selectedContent?._id || selectedContent?.id || "";
  const isContentApproved =
    selectedContent?.status?.toLowerCase() === "approved";

  // Match createPost rule: account must belong to platform AND be connected
  const platformAccounts = accounts.filter(
    (a) => a.platform === platform && a.status === "connected"
  );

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
    applyCampaignDefaults(nextCampaign, contents);
  };

  const handlePlatformChange = (nextPlatform) => {
    if (!campaignPlatforms.includes(nextPlatform)) return;
    setPlatform(nextPlatform);
    setAccountId("");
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

  const handleImageSelect = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;

    const validFiles = files.filter((file) =>
      ALLOWED_IMAGE_TYPES.includes(file.type)
    );

    if (validFiles.length !== files.length) {
      setError("Please select only PNG, JPG, JPEG, or WEBP image files.");
    } else {
      setError("");
    }

    if (!validFiles.length) return;

    try {
      setProcessingImages(true);
      const dataUrls = await Promise.all(
        validFiles.map((file) => fileToCompressedDataUrl(file))
      );
      setImageRefs((prev) => [...prev, ...dataUrls]);
    } catch (err) {
      setError(err.message || "Failed to process selected image(s).");
    } finally {
      setProcessingImages(false);
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;

    if (!/^https?:\/\/.+/i.test(trimmed)) {
      return setError("Please enter a valid image URL starting with http:// or https://");
    }

    setError("");
    setImageRefs((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
    setImageUrlInput("");
  };

  const removeImage = (index) => {
    setImageRefs((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSavePost = async (action) => {
    setError("");
    setMessage("");

    if (!campaignId) {
      return setError("Please select a campaign.");
    }
    if (!isContentApproved) {
      return setError("This campaign's content is not approved.");
    }
    if (!campaignPlatforms.includes(platform)) {
      return setError("Selected platform is not enabled for this campaign.");
    }
    if (!combinedText.trim()) {
      return setError("Post text cannot be empty.");
    }
    if (!accountId) {
      return setError("Please select a connected social account.");
    }

    const payload = {
      campaign: campaignId,
      ...(item?._id && { generatedContent: item._id }),
      account: accountId,
      platform,
      text: combinedText.trim(),
      imageRefs: imageRefs.filter(
        (ref) => typeof ref === "string" && ref.trim()
      ),
      status: "draft",
    };

    try {
      setSaving(true);

      const response = await createPost(payload);

      if (!response?.success) {
        throw new Error(response?.message || "Failed to save post.");
      }

      if (action === "approval") {
        navigate("/dashboard/approvals");
      } else {
        setMessage("Post saved successfully as a draft.");
      }
    } catch (err) {
      if (err.status === 413 || /too large|entity/i.test(err.message || "")) {
        setError(
          "Image payload is too large for the server limit. Remove an image or use a hosted image URL instead."
        );
      } else if (
        err.status === 409 ||
        /duplicate/i.test(err.message || "")
      ) {
        setError(
          "A post with this exact text already exists for this account."
        );
      } else {
        setError(err.message || "Failed to save post.");
      }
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

              {/* STEP 2: Connected Social Account for this Platform */}
              <div className="space-y-3 border-t border-[#252B3A] pt-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Social Account <span className="text-red-400">*</span>
                  </label>

                  <select
                    className={inputCls}
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                    disabled={loadingAccounts}
                  >
                    <option value="">
                      {loadingAccounts
                        ? "Loading accounts..."
                        : platformAccounts.length
                          ? `Select connected ${platform} account`
                          : `No connected ${platform} accounts`}
                    </option>

                    {platformAccounts.map((acc) => (
                      <option key={acc._id} value={acc._id}>
                        {acc.accountName}
                        {acc.isSimulated ? " (Test Account)" : ""}
                      </option>
                    ))}
                  </select>

                  {accountsError && (
                    <p className="mt-1.5 text-xs text-red-400">
                      {accountsError}
                    </p>
                  )}
                </div>
              </div>

              {/* STEP 3: Post Images (string URLs / compressed data URLs) */}
              <div className="space-y-3 border-t border-[#252B3A] pt-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Post Images
                  </h3>
                  <p className="mt-1 text-xs text-[#8491A8]">
                    Images linked to your campaign content are loaded
                    automatically. You can also upload images (auto-compressed
                    into URL strings) or paste an image URL.
                  </p>
                </div>

                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#3B465A] bg-[#0B0F17] px-5 py-6 text-center transition hover:border-blue-500/60">
                  <ImagePlus size={26} className="mb-2 text-[#8491A8]" />
                  <span className="text-sm font-medium text-white">
                    {processingImages
                      ? "Processing images..."
                      : "Click to select images"}
                  </span>
                  <span className="mt-1 text-xs text-[#8491A8]">
                    PNG, JPG, JPEG or WEBP
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/jpg,image/webp"
                    multiple
                    disabled={processingImages}
                    onChange={handleImageSelect}
                    className="hidden"
                  />
                </label>

                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Link2
                      size={14}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8491A8]"
                    />
                    <input
                      type="url"
                      className={`${inputCls} pl-9`}
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddImageUrl();
                        }
                      }}
                      placeholder="Or paste an image URL (https://...)"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="shrink-0 rounded-lg border border-[#252B3A] bg-[#0B0F17] px-4 text-xs font-semibold text-white transition hover:border-[#3B82F6]/50"
                  >
                    Add URL
                  </button>
                </div>

                {imageRefs.length > 0 && (
                  <div>
                    <p className="mb-3 text-xs font-medium text-[#8491A8]">
                      Attached Images ({imageRefs.length})
                    </p>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {imageRefs.map((src, index) => (
                        <div
                          key={`${index}-${src.slice(0, 32)}`}
                          className="group relative overflow-hidden rounded-lg border border-[#252B3A] bg-[#0B0F17]"
                        >
                          <img
                            src={src}
                            alt={`Post attachment ${index + 1}`}
                            className="h-32 w-full object-cover"
                          />

                          <button
                            type="button"
                            onClick={() => removeImage(index)}
                            className="absolute right-2 top-2 rounded-full bg-black/70 p-1.5 text-white transition hover:bg-red-500"
                            title="Remove image"
                          >
                            <X size={14} />
                          </button>

                          <p className="truncate px-2 py-2 text-xs text-[#A2AEC2]">
                            {src.startsWith("data:")
                              ? `Uploaded image ${index + 1}`
                              : src}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Save as Draft OR Submit for Approval */}
              <div className="flex flex-col gap-3 border-t border-[#252B3A] pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleSavePost("draft")}
                    disabled={saving || loading || processingImages}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#252B3A] bg-[#0B0F17] px-4 py-2 text-sm font-medium text-white transition hover:border-[#3B82F6]/50 disabled:opacity-50"
                  >
                    <BookmarkPlus size={15} />
                    {saving ? "Saving..." : "Save as Draft"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSavePost("approval")}
                    disabled={saving || loading || processingImages}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-500/15 px-4 py-2 text-sm font-semibold text-emerald-400 transition hover:bg-emerald-500/25 disabled:opacity-50"
                  >
                    <Send size={15} />
                    {saving ? "Submitting..." : "Submit for Approval"}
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
















// import { useEffect, useState } from "react";
// import { getCompanyContents } from "../../services/companyContentService";
// import {
//   generateAIContent,
//   regenerateAIContent,
// } from "../../services/aiService";

// export default function ContentStudio() {
//   const [contents, setContents] = useState([]);
//   const [contentId, setContentId] = useState("");
//   const [platform, setPlatform] = useState("instagram");
//   const [tone, setTone] = useState("friendly");
//   const [goal, setGoal] = useState("leads");
//   const [instruction, setInstruction] = useState("");
//   const [items, setItems] = useState([]);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState("");

//   useEffect(() => {
//     getCompanyContents()
//       .then((data) => {
//         const approved = (Array.isArray(data) ? data : data?.items || [])
//           .filter((item) => item.status?.toLowerCase() === "approved");

//         setContents(approved);
//         if (approved.length) {
//           setContentId(approved[0]._id || approved[0].id);
//         }
//       })
//       .catch((err) => setError(err.message));
//   }, []);

//   const generate = async () => {
//     console.log("clicked");
//     if (!contentId) {
//       setError("Please select approved company content.");
//       return;
//     }

//     setLoading(true);
//     setError("");
//     try {
//       console.log("API request started");
//       const response = await generateAIContent({
//         companyItem: { id: contentId },
//         platform,
//         tone,
//         goal,
//         variations: 1,
//       });
//       console.log("API response received:", response);
//       console.log("items:", response?.data?.items);
      
//       setItems(response?.data?.items || []);
//     } catch (err) {
//       setError(err.message);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const regenerate = async (item) => {
//     if (!instruction.trim()) {
//       setError("Please enter a regeneration instruction.");
//       return;
//     }

//     setLoading(true);
//     setError("");

//     try {
//       const response = await regenerateAIContent({
//         companyItem: { id: contentId },
//         platform,
//         tone,
//         goal,
//         variations: 1,
//         instruction,
//         previousContent: {
//           caption: item.caption,
//           hashtags: item.hashtags,
//         },
//       });

//       setItems(response.data?.items || []);
//     } catch (err) {
//       setError(err.message);
//     } finally {
//       setLoading(false);
//     }
//   };



//   // if(loading && items.length !== 0) {
//   //   return <h1 className="text-2xl text-white font-bold">perfect!!!!!/..............</h1>
//   // }

//   return (
//     <main className="min-h-screen bg-[#090A0E] p-8 text-white">
//       <h1 className="text-2xl font-bold">AI Content Studio</h1>
//       <p className="mt-2 text-sm text-[#8491A8]">
//         Generate social media content from approved company records.
//       </p>

//       <div className="mt-6 max-w-xl space-y-4">
//         <label className="block">
//           Approved Company Content
//           <select
//             className="mt-2 w-full rounded bg-gray-800 p-3"
//             value={contentId}
//             onChange={(e) => setContentId(e.target.value)}
//           >
//             <option value="">Select content</option>
//             {contents.map((item) => (
//               <option key={item._id || item.id} value={item._id || item.id}>
//                 {item.title}
//               </option>
//             ))}
//           </select>
//         </label>

//         <label className="block">
//           Platform
//           <select
//             className="mt-2 w-full rounded bg-gray-800 p-3"
//             value={platform}
//             onChange={(e) => setPlatform(e.target.value)}
//           >
//             <option value="instagram">Instagram</option>
//             <option value="facebook">Facebook</option>
//             <option value="linkedin">LinkedIn</option>
//           </select>
//         </label>

//         <label className="block">
//           Tone
//           <select
//             className="mt-2 w-full rounded bg-gray-800 p-3"
//             value={tone}
//             onChange={(e) => setTone(e.target.value)}
//           >
//             <option value="friendly">Friendly</option>
//             <option value="professional">Professional</option>
//             <option value="energetic">Energetic</option>
//           </select>
//         </label>

//         <label className="block">
//           Goal
//           <select
//             className="mt-2 w-full rounded bg-gray-800 p-3"
//             value={goal}
//             onChange={(e) => setGoal(e.target.value)}
//           >
//             <option value="leads">Leads</option>
//             <option value="awareness">Awareness</option>
//             <option value="engagement">Engagement</option>
//             <option value="promotion">Promotion</option>
//           </select>
//         </label>

//         <button
//           onClick={generate}
//           disabled={loading || !contentId}
//           className="rounded bg-blue-600 px-6 py-3 font-semibold disabled:opacity-50"
//         >
//           {loading ? "Generating..." : "Generate AI Content"}
//         </button>

//         {error && <p className="text-red-400">{error}</p>}

//         {items.map((item, index) => (
//           <div key={index} className="mt-5 rounded-lg bg-gray-800 p-5">
//             <h2 className="font-bold">Generated Content</h2>
//             <p className="mt-3 whitespace-pre-wrap">{item.caption}</p>
//             <p className="mt-2 text-blue-300">
//               {Array.isArray(item.hashtags)
//                 ? item.hashtags.join(" ")
//                 : item.hashtags}
//             </p>
//             {item.cta && <p className="mt-2">{item.cta}</p>}

//             <textarea
//               className="mt-4 w-full rounded bg-gray-700 p-3"
//               placeholder="How should AI improve this content?"
//               value={instruction}
//               onChange={(e) => setInstruction(e.target.value)}
//             />

//             <button
//               onClick={() => regenerate(item)}
//               disabled={loading}
//               className="mt-3 rounded bg-purple-600 px-4 py-2 disabled:opacity-50"
//             >
//               Regenerate
//             </button>

//             <button
//               onClick={() => saveAsDraft(item)}
//               disabled={loading}
//               className="mt-3 rounded bg-yellow-600 px-4 py-2 disabled:opacity-50"
//             >
//               save as draft
//             </button>
//             <button
//               onClick={() => submitForApproval(item)}
//               disabled={loading}
//               className="mt-3 rounded bg-green-600 px-4 py-2 disabled:opacity-50"
//             >
//               Submit for Approval
//             </button>
//           </div>
//         ))}
//       </div>
//     </main>
//   );
// }
