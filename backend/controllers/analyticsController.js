const mongoose = require("mongoose");
const { Campaign, Post, SocialAccount } = require("../models");

const META_GRAPH_VERSION = "v21.0";

function getUserId(req) {
  return req.user && (req.user._id || req.user.id);
}

// 1. GET /api/analytics/overview — Overall dashboard stats for the logged-in user
async function getAnalyticsOverview(req, res) {
  try {
    const userId = getUserId(req);
    const campaigns = await Campaign.find({ createdBy: userId }).select("_id name status platforms");
    const campaignIds = campaigns.map((c) => c._id);

    const posts = await Post.find({ campaign: { $in: campaignIds } })
      .populate("campaign", "name")
      .populate("account", "platform accountName isSimulated")
      .sort({ createdAt: -1 });

    const statusCounts = {
      draft: 0,
      approved: 0,
      scheduled: 0,
      publishing: 0,
      published: 0,
      failed: 0,
      cancelled: 0,
    };

    const totals = { reach: 0, likes: 0, comments: 0, clicks: 0 };
    const byPlatform = {
      facebook: { posts: 0, published: 0, reach: 0, likes: 0, comments: 0, clicks: 0 },
      instagram: { posts: 0, published: 0, reach: 0, likes: 0, comments: 0, clicks: 0 },
      linkedin: { posts: 0, published: 0, reach: 0, likes: 0, comments: 0, clicks: 0 },
    };

    for (const post of posts) {
      if (statusCounts[post.status] !== undefined) {
        statusCounts[post.status] += 1;
      }

      const plat = byPlatform[post.platform];
      if (plat) {
        plat.posts += 1;
        if (post.status === "published") plat.published += 1;
      }

      if (post.status === "published" && post.metrics) {
        const reach = post.metrics.reach || 0;
        const likes = post.metrics.likes || 0;
        const comments = post.metrics.comments || 0;
        const clicks = post.metrics.clicks || 0;

        totals.reach += reach;
        totals.likes += likes;
        totals.comments += comments;
        totals.clicks += clicks;

        if (plat) {
          plat.reach += reach;
          plat.likes += likes;
          plat.comments += comments;
          plat.clicks += clicks;
        }
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        totalCampaigns: campaigns.length,
        totalPosts: posts.length,
        statusCounts,
        totals,
        byPlatform,
        recentPosts: posts.slice(0, 10).map((p) => ({
          id: p._id,
          platform: p.platform,
          status: p.status,
          scheduledFor: p.scheduledFor || null,
          publishedAt: p.publishedAt || null,
          errorMessage: p.errorMessage || null,
          metrics: p.metrics || null,
          isSimulated: p.account?.isSimulated || false,
        })),
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to load analytics overview.",
      error: error.message,
    });
  }
}

// 2. GET /api/analytics/campaigns/:campaignId — Analytics for one campaign
async function getCampaignAnalytics(req, res) {
  try {
    const userId = getUserId(req);
    const { campaignId } = req.params;

    if (!mongoose.isValidObjectId(campaignId)) {
      return res.status(400).json({ success: false, message: "Invalid campaign ID." });
    }

    const campaign = await Campaign.findOne({ _id: campaignId, createdBy: userId });
    if (!campaign) {
      return res.status(404).json({ success: false, message: "Campaign not found." });
    }

    const posts = await Post.find({ campaign: campaign._id });
    const totals = { reach: 0, likes: 0, comments: 0, clicks: 0 };
    let publishedCount = 0;
    let scheduledCount = 0;
    let failedCount = 0;

    for (const post of posts) {
      if (post.status === "published") {
        publishedCount += 1;
        totals.reach += post.metrics?.reach || 0;
        totals.likes += post.metrics?.likes || 0;
        totals.comments += post.metrics?.comments || 0;
        totals.clicks += post.metrics?.clicks || 0;
      } else if (post.status === "scheduled") {
        scheduledCount += 1;
      } else if (post.status === "failed") {
        failedCount += 1;
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        campaignId: campaign._id,
        campaignName: campaign.name,
        totalPosts: posts.length,
        publishedCount,
        scheduledCount,
        failedCount,
        totals,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to load campaign analytics.",
      error: error.message,
    });
  }
}

// 3. POST /api/analytics/posts/:id/sync — Fetch/sync metrics for a published post
async function syncPostMetrics(req, res) {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid post ID." });
    }

    const campaigns = await Campaign.find({ createdBy: userId }).select("_id");
    const post = await Post.findOne({
      _id: id,
      campaign: { $in: campaigns.map((c) => c._id) },
    });

    if (!post) {
      return res.status(404).json({ success: false, message: "Post not found." });
    }

    if (post.status !== "published") {
      return res.status(400).json({
        success: false,
        message: "Metrics can only be synced for published posts.",
      });
    }

    const account = await SocialAccount.findOne({
      _id: post.account,
      owner: userId,
    }).select("+accessTokenEnc");

    if (!account) {
      return res.status(404).json({ success: false, message: "Connected social account not found." });
    }

    // TEST / SIMULATION MODE
    if (account.isSimulated) {
      post.metrics = {
        reach: Math.floor(Math.random() * 400) + 120,
        likes: Math.floor(Math.random() * 60) + 15,
        comments: Math.floor(Math.random() * 12) + 2,
        clicks: Math.floor(Math.random() * 35) + 8,
        fetchedAt: new Date(),
      };
      await post.save();

      return res.status(200).json({
        success: true,
        simulated: true,
        message: "[TEST/SIMULATION MODE] Synced simulated analytics metrics.",
        data: post.metrics,
      });
    }

    // REAL META GRAPH API MODE
    if (!post.externalPostId) {
      return res.status(400).json({
        success: false,
        message: "Post does not have an externalPostId to fetch analytics from.",
      });
    }

    const accessToken = account.getAccessToken();
    const fields =
      post.platform === "instagram"
        ? "like_count,comments_count"
        : "likes.summary(true),comments.summary(true)";

    const url = `https://graph.facebook.com/${META_GRAPH_VERSION}/${post.externalPostId}?fields=${encodeURIComponent(
      fields
    )}&access_token=${encodeURIComponent(accessToken)}`;

    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok || data.error) {
      return res.status(502).json({
        success: false,
        message: data.error?.message || "Failed to fetch metrics from Meta Graph API.",
      });
    }

    post.metrics = {
      reach: post.metrics?.reach || 0,
      likes:
        post.platform === "instagram"
          ? data.like_count || 0
          : data.likes?.summary?.total_count || 0,
      comments:
        post.platform === "instagram"
          ? data.comments_count || 0
          : data.comments?.summary?.total_count || 0,
      clicks: post.metrics?.clicks || 0,
      fetchedAt: new Date(),
    };
    await post.save();

    return res.status(200).json({
      success: true,
      simulated: false,
      message: "Analytics metrics synced from Meta Graph API.",
      data: post.metrics,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to sync post metrics.",
      error: error.message,
    });
  }
}

module.exports = {
  getAnalyticsOverview,
  getCampaignAnalytics,
  syncPostMetrics,
}; 