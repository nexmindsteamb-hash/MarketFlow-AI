const mongoose = require("mongoose");
const { Campaign, GeneratedContent, Post, SocialAccount } = require("../models");

const isAdmin = (req) => req.user && req.user.role === "admin";
const bad = (res, code, message) => res.status(code).json({ success: false, message });
const fail = (res, message, error) =>
  res.status(500).json({ success: false, message, error: error.message });

/** Returns campaign if the user owns it (admins can access any). */
async function getAccessibleCampaign(req, campaignId) {
  if (!mongoose.isValidObjectId(campaignId)) return null;
  const campaign = await Campaign.findById(campaignId);
  if (!campaign) return null;
  if (isAdmin(req) || String(campaign.createdBy) === String(req.user.id)) return campaign;
  return null;
}

async function getAccessibleItem(req, id) {
  if (!mongoose.isValidObjectId(id)) return null;
  const item = await GeneratedContent.findById(id);
  if (!item) return null;
  const campaign = await getAccessibleCampaign(req, item.campaign);
  return campaign ? item : null;
}

// POST /api/generated-content  -> save an AI result as a new draft version
async function saveDraft(req, res) {
  try {
    const { campaignId, platform, caption, hashtags, description, cta, model, warnings } = req.body || {};

    if (!campaignId || !platform || !caption || !String(caption).trim()) {
      return bad(res, 400, "campaignId, platform and caption are required.");
    }
    if (!["facebook", "instagram", "linkedin"].includes(platform)) {
      return bad(res, 400, "platform must be facebook, instagram or linkedin.");
    }

    const campaign = await getAccessibleCampaign(req, campaignId);
    if (!campaign) return bad(res, 404, "Campaign not found.");

    const tags = Array.isArray(hashtags) ? hashtags.map(String) : [];
    const item = await GeneratedContent.addVersion({
      campaign: campaign._id,
      sourceContent: campaign.content,
      platform,
      caption: String(caption),
      hashtags: tags,
      description: description ? String(description) : "",
      cta: cta ? String(cta) : "",
      model: model ? String(model) : "gemini",
      unsupportedClaims: Array.isArray(warnings) ? warnings.map(String) : [],
    });

    return res.status(201).json({ success: true, message: "Draft saved.", data: item });
  } catch (error) {
    return fail(res, "Failed to save draft.", error);
  }
}

// GET /api/generated-content?status=draft&campaign=<id>
async function listContent(req, res) {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.campaign && mongoose.isValidObjectId(req.query.campaign)) {
      filter.campaign = req.query.campaign;
    }

    if (!isAdmin(req)) {
      const mine = await Campaign.find({ createdBy: req.user.id }).select("_id");
      const ids = mine.map((c) => c._id);
      filter.campaign = filter.campaign
        ? ids.some((i) => String(i) === String(filter.campaign)) ? filter.campaign : { $in: [] }
        : { $in: ids };
    }

    const data = await GeneratedContent.find(filter)
      .populate("campaign", "name platforms tone")
      .populate("sourceContent", "title type")
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    return fail(res, "Failed to load generated content.", error);
  }
}

// PATCH /api/generated-content/:id  -> edit caption / hashtags / description / cta
async function editContent(req, res) {
  try {
    const item = await getAccessibleItem(req, req.params.id);
    if (!item) return bad(res, 404, "Generated content not found.");
    if (item.status === "approved") return bad(res, 400, "Approved content cannot be edited.");

    const { caption, hashtags, description, cta } = req.body || {};
    if (caption !== undefined) {
      if (!String(caption).trim()) return bad(res, 400, "Caption cannot be empty.");
      item.caption = String(caption);
    }
    if (Array.isArray(hashtags)) item.hashtags = hashtags.map(String);
    if (description !== undefined) item.description = String(description);
    if (cta !== undefined) item.cta = String(cta);
    item.editedByAdmin = true;
    if (item.status === "rejected") item.status = "draft";
    await item.save();

    return res.status(200).json({ success: true, message: "Content updated.", data: item });
  } catch (error) {
    return fail(res, "Failed to update content.", error);
  }
}

// PATCH /api/generated-content/:id/approve  (admin)
async function approveContent(req, res) {
  try {
    const item = await getAccessibleItem(req, req.params.id);
    if (!item) return bad(res, 404, "Generated content not found.");
    item.status = "approved";
    item.approvedBy = req.user.id;
    item.approvedAt = new Date();
    await item.save();
    return res.status(200).json({ success: true, message: "Content approved.", data: item });
  } catch (error) {
    return fail(res, "Failed to approve content.", error);
  }
}

// PATCH /api/generated-content/:id/reject  (admin)
async function rejectContent(req, res) {
  try {
    const item = await getAccessibleItem(req, req.params.id);
    if (!item) return bad(res, 404, "Generated content not found.");
    item.status = "rejected";
    item.approvedBy = undefined;
    item.approvedAt = undefined;
    await item.save();
    return res.status(200).json({ success: true, message: "Content rejected.", data: item });
  } catch (error) {
    return fail(res, "Failed to reject content.", error);
  }
}

// POST /api/generated-content/:id/create-post  body: { accountId }
async function createPostFromContent(req, res) {
  try {
    const item = await getAccessibleItem(req, req.params.id);
    if (!item) return bad(res, 404, "Generated content not found.");
    if (item.status !== "approved") return bad(res, 400, "Only approved content can become a post.");

    const { accountId } = req.body || {};
    if (!mongoose.isValidObjectId(accountId)) return bad(res, 400, "A valid accountId is required.");

    const account = await SocialAccount.findById(accountId);
    if (!account) return bad(res, 404, "Social account not found.");
    if (account.platform !== item.platform) {
      return bad(res, 400, `This content is for ${item.platform}, but the account is ${account.platform}.`);
    }

    const text = [item.caption, item.cta, (item.hashtags || []).join(" ")]
      .filter((p) => p && String(p).trim())
      .join("\n\n");

    const dedupeKey = Post.makeDedupeKey({ account: account._id, text });
    const existing = await Post.findOne({
      dedupeKey,
      status: { $in: ["draft", "approved", "scheduled", "publishing", "published"] },
    });
    if (existing) return bad(res, 409, "A post with the same text already exists for this account.");

    const post = await Post.create({
      campaign: item.campaign,
      generatedContent: item._id,
      account: account._id,
      platform: item.platform,
      text,
      dedupeKey,
      status: "draft",
    });

    return res.status(201).json({ success: true, message: "Post created as draft.", data: post });
  } catch (error) {
    return fail(res, "Failed to create post.", error);
  }
}

module.exports = {
  saveDraft,
  listContent,
  editContent,
  approveContent,
  rejectContent,
  createPostFromContent,
};
