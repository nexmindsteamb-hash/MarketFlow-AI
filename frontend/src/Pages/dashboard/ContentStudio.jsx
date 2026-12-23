import Toast from "../../components/dashboard/Toast";
import { useEffect, useState } from "react";
import { getCompanyContents } from "../../services/companyContentService";
import { getCampaigns } from "../../services/campaignService";
import { saveDraft } from "../../services/generatedContentService";
import {
  generateAIContent,
  regenerateAIContent,
} from "../../services/aiService";

export default function ContentStudio() {
  const [contents, setContents] = useState([]);
  const [contentId, setContentId] = useState("");
  const [platform, setPlatform] = useState("instagram");
  const [tone, setTone] = useState("friendly");
  const [goal, setGoal] = useState("leads");
  const [instruction, setInstruction] = useState("");
  const [items, setItems] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [campaignId, setCampaignId] = useState("");
  const [model, setModel] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getCompanyContents()
      .then((data) => {
        const approved = (Array.isArray(data) ? data : data?.items || [])
          .filter((item) => item.status?.toLowerCase() === "approved");

        setContents(approved);
        if (approved.length) {
          setContentId(approved[0]._id || approved[0].id);
        }
      })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    getCampaigns()
      .then((list) => {
        const arr = Array.isArray(list) ? list : [];
        setCampaigns(arr);
        if (arr.length) setCampaignId(arr[0]._id || arr[0].id);
      })
      .catch((err) => setError(err.message));
  }, []);

  const save = async (item) => {
    if (!campaignId) {
      setError("Select a campaign to save this draft into.");
      return;
    }
    setError("");
    setNotice("");
    try {
      await saveDraft({
        campaignId,
        platform,
        caption: item.caption,
        hashtags: item.hashtags,
        description: item.description,
        cta: item.cta,
        model,
        warnings: item.warnings,
      });
      setNotice("Draft saved. Open Approvals to review it.");
    } catch (err) {
      setError(err.message);
    }
  };

  const generate = async () => {
    if (!contentId) {
      setError("Please select approved company content.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await generateAIContent({
        companyItem: { id: contentId },
        platform,
        tone,
        goal,
        variations: 1,
      });

      setItems(response.data?.items || []);
      setModel(response.data?.model || "");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const regenerate = async (item) => {
    if (!instruction.trim()) {
      setError("Please enter a regeneration instruction.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await regenerateAIContent({
        companyItem: { id: contentId },
        platform,
        tone,
        goal,
        variations: 1,
        instruction,
        previousContent: {
          caption: item.caption,
          hashtags: item.hashtags,
        },
      });

      setItems(response.data?.items || []);
      setModel(response.data?.model || "");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#090A0E] p-8 text-white">
      <h1 className="text-2xl font-bold">AI Content Studio</h1>
      <p className="mt-2 text-sm text-[#8491A8]">
        Generate social media content from approved company records.
      </p>

      <div className="mt-6 max-w-xl space-y-4">
        <label className="block">
          Approved Company Content
          <select
            className="mt-2 w-full rounded bg-gray-800 p-3"
            value={contentId}
            onChange={(e) => setContentId(e.target.value)}
          >
            <option value="">Select content</option>
            {contents.map((item) => (
              <option key={item._id || item.id} value={item._id || item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          Save drafts to campaign
          <select
            className="mt-2 w-full rounded bg-gray-800 p-3"
            value={campaignId}
            onChange={(e) => setCampaignId(e.target.value)}
          >
            <option value="">Select campaign</option>
            {campaigns.map((c) => (
              <option key={c._id || c.id} value={c._id || c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          Platform
          <select
            className="mt-2 w-full rounded bg-gray-800 p-3"
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
          >
            <option value="instagram">Instagram</option>
            <option value="facebook">Facebook</option>
            <option value="linkedin">LinkedIn</option>
          </select>
        </label>

        <label className="block">
          Tone
          <select
            className="mt-2 w-full rounded bg-gray-800 p-3"
            value={tone}
            onChange={(e) => setTone(e.target.value)}
          >
            <option value="friendly">Friendly</option>
            <option value="professional">Professional</option>
            <option value="energetic">Energetic</option>
          </select>
        </label>

        <label className="block">
          Goal
          <select
            className="mt-2 w-full rounded bg-gray-800 p-3"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
          >
            <option value="leads">Leads</option>
            <option value="awareness">Awareness</option>
            <option value="engagement">Engagement</option>
            <option value="promotion">Promotion</option>
          </select>
        </label>

        <button
          onClick={generate}
          disabled={loading || !contentId}
          className="rounded bg-blue-600 px-6 py-3 font-semibold disabled:opacity-50"
        >
          {loading ? "Generating..." : "Generate AI Content"}
        </button>

        <Toast message={error} type="error" onClose={() => setError("")} />
        <Toast message={notice} onClose={() => setNotice("")} />

        {items.map((item, index) => (
          <div key={index} className="mt-5 rounded-lg bg-gray-800 p-5">
            <h2 className="font-bold">Generated Content</h2>
            <p className="mt-3 whitespace-pre-wrap">{item.caption}</p>
            <p className="mt-2 text-blue-300">
              {Array.isArray(item.hashtags)
                ? item.hashtags.join(" ")
                : item.hashtags}
            </p>
            {item.description && (
              <p className="mt-2 text-sm text-[#8491A8]">{item.description}</p>
            )}
            {item.cta && <p className="mt-2">{item.cta}</p>}
            {item.warnings?.length > 0 && (
              <p className="mt-2 text-sm text-yellow-400">
                Check facts: {item.warnings.join("; ")}
              </p>
            )}
            <button
              onClick={() => save(item)}
              className="mt-3 rounded bg-green-600 px-4 py-2"
            >
              Save as draft
            </button>

            <textarea
              className="mt-4 w-full rounded bg-gray-700 p-3"
              placeholder="How should AI improve this content?"
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
            />

            <button
              onClick={() => regenerate(item)}
              disabled={loading}
              className="mt-3 rounded bg-purple-600 px-4 py-2 disabled:opacity-50"
            >
              Regenerate
            </button>
          </div>
        ))}
      </div>
    </main>
  );
}
