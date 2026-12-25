const mongoose = require("mongoose");
const { Campaign, SocialAccount, Post } = require("../models");
const { publishToSocialPlatform } = require("../services/socialPublisher");

function getUserId(req) {
  return req.user && (req.user._id || req.user.id);
}

async function findUserPost(postId, userId) {
  if (!mongoose.isValidObjectId(postId)) return null;

  const campaigns = await Campaign.find({ createdBy: userId }).select("_id");
  const campaignIds = campaigns.map((c) => c._id);

  return Post.findOne({
    _id: postId,
    campaign: { $in: campaignIds },
  });
}

// 1. PATCH /api/posts/:id/approve ΓÇö Approve a draft post before publishing
async function approvePost(req, res) {
  try {
    const userId = getUserId(req);
    const post = await findUserPost(req.params.id, userId);

    if (!post) {
      return res.status(404).json({ success: false, message: "Post not found." });
    }

    if (post.status !== "draft") {
      return res.status(400).json({
        success: false,
        message: `Only draft posts can be approved. Current status is "${post.status}".`,
      });
    }

    post.approvedBy = userId;
    post.setStatus("approved", "Post approved for publishing", userId);
    await post.save();

    return res.status(200).json({
      success: true,
      message: "Post approved successfully.",
      data: post,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to approve post.",
      error: error.message,
    });
  }
}

// 2. POST /api/posts/:id/publish ΓÇö Publish immediately (Real or Test/Simulation Mode)
async function publishPostNow(req, res) {
  try {
    const userId = getUserId(req);
    const post = await findUserPost(req.params.id, userId);

    if (!post) {
      return res.status(404).json({ success: false, message: "Post not found." });
    }

    if (!["approved", "failed"].includes(post.status)) {
      return res.status(400).json({
        success: false,
        message: `Post must be "approved" (or "failed" to retry) before publishing. Current status: "${post.status}".`,
      });
    }

    const account = await SocialAccount.findOne({
      _id: post.account,
      owner: userId,
    }).select("+accessTokenEnc");

    post.setStatus("publishing", "Publishing started", userId);
    await post.save();

    try {
      const result = await publishToSocialPlatform(post, account);

      post.externalPostId = result.externalPostId;
      post.errorMessage = undefined;
      post.setStatus("published", result.message, userId);
      await post.save();

      return res.status(200).json({
        success: true,
        simulated: result.simulated,
        message: result.message,
        data: post,
      });
    } catch (publishError) {
      post.retryCount = (post.retryCount || 0) + 1;
      post.setStatus("failed", publishError.message || "Publishing failed", userId);
      await post.save();

      return res.status(502).json({
        success: false,
        message: `Publishing failed: ${publishError.message}`,
        data: post,
      });
    }
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to process publishing request.",
      error: error.message,
    });
  }
}

// 3. PATCH /api/posts/:id/schedule ΓÇö Schedule an approved/failed post for the future
async function schedulePost(req, res) {
  try {
    const userId = getUserId(req);
    const { scheduledFor } = req.body;

    if (!scheduledFor) {
      return res.status(400).json({ success: false, message: "scheduledFor date/time is required." });
    }

    const scheduleDate = new Date(scheduledFor);
    if (Number.isNaN(scheduleDate.getTime()) || scheduleDate.getTime() <= Date.now()) {
      return res.status(400).json({
        success: false,
        message: "scheduledFor must be a valid future date and time.",
      });
    }

    const post = await findUserPost(req.params.id, userId);
    if (!post) {
      return res.status(404).json({ success: false, message: "Post not found." });
    }

    if (!["approved", "failed"].includes(post.status)) {
      return res.status(400).json({
        success: false,
        message: `Only approved or failed posts can be scheduled. Current status: "${post.status}".`,
      });
    }

    post.scheduledFor = scheduleDate;
    post.errorMessage = undefined;
    post.setStatus("scheduled", `Scheduled for ${scheduleDate.toISOString()}`, userId);
    await post.save();

    return res.status(200).json({
      success: true,
      message: "Post scheduled successfully.",
      data: post,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to schedule post.",
      error: error.message,
    });
  }
}

// 4. PATCH /api/posts/:id/reschedule ΓÇö Change time of an already scheduled post
async function reschedulePost(req, res) {
  try {
    const userId = getUserId(req);
    const { scheduledFor } = req.body;

    if (!scheduledFor) {
      return res.status(400).json({ success: false, message: "scheduledFor date/time is required." });
    }

    const scheduleDate = new Date(scheduledFor);
    if (Number.isNaN(scheduleDate.getTime()) || scheduleDate.getTime() <= Date.now()) {
      return res.status(400).json({
        success: false,
        message: "scheduledFor must be a valid future date and time.",
      });
    }

    const post = await findUserPost(req.params.id, userId);
    if (!post) {
      return res.status(404).json({ success: false, message: "Post not found." });
    }

    if (post.status !== "scheduled") {
      return res.status(400).json({
        success: false,
        message: `Only scheduled posts can be rescheduled. Current status: "${post.status}".`,
      });
    }

    post.scheduledFor = scheduleDate;
    post.history.push({
      status: "scheduled",
      message: `Rescheduled to ${scheduleDate.toISOString()}`,
      by: userId,
    });
    await post.save();

    return res.status(200).json({
      success: true,
      message: "Post rescheduled successfully.",
      data: post,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to reschedule post.",
      error: error.message,
    });
  }
}

// 5. PATCH /api/posts/:id/cancel ΓÇö Cancel a draft, approved, or scheduled post
async function cancelPost(req, res) {
  try {
    const userId = getUserId(req);
    const post = await findUserPost(req.params.id, userId);

    if (!post) {
      return res.status(404).json({ success: false, message: "Post not found." });
    }

    if (!["draft", "approved", "scheduled"].includes(post.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel a post with status "${post.status}".`,
      });
    }

    post.scheduledFor = undefined;
    post.setStatus("cancelled", "Post cancelled by user", userId);
    await post.save();

    return res.status(200).json({
      success: true,
      message: "Post cancelled successfully.",
      data: post,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to cancel post.",
      error: error.message,
    });
  }
}

// 6. GET /api/posts/:id/history ΓÇö Track publishing status & history
async function getPostHistory(req, res) {
  try {
    const userId = getUserId(req);
    const post = await findUserPost(req.params.id, userId);

    if (!post) {
      return res.status(404).json({ success: false, message: "Post not found." });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: post._id,
        platform: post.platform,
        status: post.status,
        scheduledFor: post.scheduledFor || null,
        publishedAt: post.publishedAt || null,
        externalPostId: post.externalPostId || null,
        errorMessage: post.errorMessage || null,
        retryCount: post.retryCount || 0,
        history: post.history,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch post history.",
      error: error.message,
    });
  }
}

module.exports = {
  approvePost,
  publishPostNow,
  schedulePost,
  reschedulePost,
  cancelPost,
  getPostHistory,
};