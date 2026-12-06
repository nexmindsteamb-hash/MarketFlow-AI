
const mongoose = require("mongoose");
const { Campaign, CompanyContent, Post } = require("../models");

const PLATFORMS = ["facebook", "instagram", "linkedin"];
const TONES = ["professional", "friendly", "energetic"];

const isValidId = (id) => mongoose.isValidObjectId(id);

// CREATE CAMPAIGN
exports.createCampaign = async (req, res) => {
  try {
    const { name, content, platforms, tone } = req.body;

    if (!name?.trim() || !content || !Array.isArray(platforms) || platforms.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Name, content and at least one platform are required.",
      });
    }

    if (!isValidId(content)) {
      return res.status(400).json({ success: false, message: "Invalid content ID." });
    }

    if (!platforms.every((p) => PLATFORMS.includes(p))) {
      return res.status(400).json({ success: false, message: "Invalid platform." });
    }

    if (tone && !TONES.includes(tone)) {
      return res.status(400).json({ success: false, message: "Invalid campaign tone." });
    }

    const approvedContent = await CompanyContent.findOne({
      _id: content,
      status: "approved",
    });

    if (!approvedContent) {
      return res.status(400).json({
        success: false,
        message: "Company content not found or not approved.",
      });
    }

    const campaign = await Campaign.create({
      name: name.trim(),
      content,
      platforms,
      tone: tone || "professional",
      createdBy: req.user.id,
    });

    return res.status(201).json({
      success: true,
      message: "Campaign created successfully.",
      data: campaign,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// GET ALL USER CAMPAIGNS
exports.getCampaigns = async (req, res) => {
  try {
    const campaigns = await Campaign.find({ createdBy: req.user.id })
      .populate("content", "title status")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: campaigns.length,
      data: campaigns,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// GET CAMPAIGN BY ID
exports.getCampaignById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: "Invalid campaign ID." });
    }

    const campaign = await Campaign.findOne({
      _id: id,
      createdBy: req.user.id,
    }).populate("content", "title status");

    if (!campaign) {
      return res.status(404).json({ success: false, message: "Campaign not found." });
    }

    return res.status(200).json({ success: true, data: campaign });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// UPDATE CAMPAIGN
exports.updateCampaign = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: "Invalid campaign ID." });
    }

    const campaign = await Campaign.findOne({
      _id: id,
      createdBy: req.user.id,
    });

    if (!campaign) {
      return res.status(404).json({ success: false, message: "Campaign not found." });
    }

    const { name, content, platforms, tone, status } = req.body;

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({ success: false, message: "Campaign name is required." });
      }
      campaign.name = name.trim();
    }

    if (content !== undefined) {
      if (!isValidId(content)) {
        return res.status(400).json({ success: false, message: "Invalid content ID." });
      }

      const approvedContent = await CompanyContent.findOne({
        _id: content,
        status: "approved",
      });

      if (!approvedContent) {
        return res.status(400).json({
          success: false,
          message: "Company content not found or not approved.",
        });
      }
      campaign.content = content;
    }

    if (platforms !== undefined) {
      if (
        !Array.isArray(platforms) ||
        platforms.length === 0 ||
        !platforms.every((p) => PLATFORMS.includes(p))
      ) {
        return res.status(400).json({ success: false, message: "Invalid platforms." });
      }
      campaign.platforms = platforms;
    }

    if (tone !== undefined) {
      if (!TONES.includes(tone)) {
        return res.status(400).json({ success: false, message: "Invalid campaign tone." });
      }
      campaign.tone = tone;
    }

    if (status !== undefined) {
      if (!["draft", "active", "completed", "archived"].includes(status)) {
        return res.status(400).json({ success: false, message: "Invalid campaign status." });
      }
      campaign.status = status;
    }

    await campaign.save();

    return res.status(200).json({
      success: true,
      message: "Campaign updated successfully.",
      data: campaign,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE CAMPAIGN
exports.deleteCampaign = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: "Invalid campaign ID." });
    }

    const campaign = await Campaign.findOne({
      _id: id,
      createdBy: req.user.id,
    });

    if (!campaign) {
      return res.status(404).json({ success: false, message: "Campaign not found." });
    }

    const existingPosts = await Post.countDocuments({ campaign: campaign._id });

    if (existingPosts > 0) {
      return res.status(409).json({
        success: false,
        message: "Campaign has posts and cannot be deleted.",
      });
    }

    await campaign.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Campaign deleted successfully.",
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
