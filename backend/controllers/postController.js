
const mongoose = require("mongoose");
const { Campaign, CompanyContent, SocialAccount, Post } = require("../models");

// Check whether the logged-in user owns a post through its campaign.
async function findUserPost(postId, userId) {
  if (!mongoose.isValidObjectId(postId)) return null;

  const campaigns = await Campaign.find({ createdBy: userId }).select("_id");
  const campaignIds = campaigns.map((campaign) => campaign._id);

  return Post.findOne({
    _id: postId,
    campaign: { $in: campaignIds },
  });
}

// POST /api/posts
// Create a new draft post.
const createPost = async (req, res) => {
  try {
    const { campaign, account, platform, text, imageRefs = [] } = req.body;
    const userId = req.user.id;

    if (!campaign || !account || !platform || !text?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Campaign, account, platform and text are required.",
      });
    }

    if (!mongoose.isValidObjectId(campaign) ||
        !mongoose.isValidObjectId(account)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign or account ID.",
      });
    }

    if (!Array.isArray(imageRefs) ||
        !imageRefs.every((item) => typeof item === "string")) {
      return res.status(400).json({
        success: false,
        message: "imageRefs must be an array of strings.",
      });
    }

    const campaignDoc = await Campaign.findOne({
      _id: campaign,
      createdBy: userId,
    });

    if (!campaignDoc) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found or access denied.",
      });
    }
    const contentDoc = await CompanyContent.findOne({
  _id: campaignDoc.content,
  status: "approved",
});

if (!contentDoc) {
  return res.status(400).json({
    success: false,
    message: "Campaign content is not approved.",
  });
}

    const accountDoc = await SocialAccount.findOne({
      _id: account,
      owner: userId,
    });

    if (!accountDoc) {
      return res.status(404).json({
        success: false,
        message: "Social account not found or access denied.",
      });
    }

    if (accountDoc.status !== "connected") {
      return res.status(400).json({
        success: false,
        message: "This social account is not connected.",
      });
    }

    if (
      !campaignDoc.platforms.includes(platform) ||
      accountDoc.platform !== platform
    ) {
      return res.status(400).json({
        success: false,
        message: "Platform must match the campaign and social account.",
      });
    }

    const post = await Post.create({
      campaign,
      account,
      platform,
      text: text.trim(),
      imageRefs,
      status: "draft",
    });

    return res.status(201).json({
      success: true,
      message: "Draft post created successfully.",
      data: post,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A duplicate live post already exists for this account.",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Create post error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create post.",
    });
  }
};

// GET /api/posts
// Get posts belonging to the logged-in user.
const getPosts = async (req, res) => {
  try {
    const campaigns = await Campaign.find({
      createdBy: req.user.id,
    }).select("_id");

    const campaignIds = campaigns.map((item) => item._id);

    const posts = await Post.find({
      campaign: { $in: campaignIds },
    })
      .populate("campaign", "name")
      .populate("account", "platform accountName status")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: posts.length,
      data: posts,
    });
  } catch (error) {
    console.error("Get posts error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch posts.",
    });
  }
};

// GET /api/posts/:id
// Get one post belonging to the logged-in user.
const getPostById = async (req, res) => {
  try {
    const post = await findUserPost(req.params.id, req.user.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found.",
      });
    }

    await post.populate("campaign", "name");
    await post.populate("account", "platform accountName status");

    return res.status(200).json({
      success: true,
      data: post,
    });
  } catch (error) {
    console.error("Get post error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch post.",
    });
  }
};

// PUT /api/posts/:id
// Update the content of a draft post.
const updatePost = async (req, res) => {
  try {
    const post = await findUserPost(req.params.id, req.user.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found.",
      });
    }

    if (post.status !== "draft") {
      return res.status(400).json({
        success: false,
        message: "Only draft posts can be edited.",
      });
    }

    const { text, imageRefs } = req.body;

    if (text === undefined && imageRefs === undefined) {
      return res.status(400).json({
        success: false,
        message: "Provide text or imageRefs to update.",
      });
    }

    if (text !== undefined) {
      if (typeof text !== "string" || !text.trim()) {
        return res.status(400).json({
          success: false,
          message: "Post text must be a non-empty string.",
        });
      }
      post.text = text.trim();
    }

    if (imageRefs !== undefined) {
      if (
        !Array.isArray(imageRefs) ||
        !imageRefs.every((item) => typeof item === "string")
      ) {
        return res.status(400).json({
          success: false,
          message: "imageRefs must be an array of strings.",
        });
      }
      post.imageRefs = imageRefs;
    }

    await post.save();

    return res.status(200).json({
      success: true,
      message: "Draft post updated successfully.",
      data: post,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This update would create a duplicate live post.",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Update post error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update post.",
    });
  }
};

// DELETE /api/posts/:id
// Delete a draft post belonging to the logged-in user.
const deletePost = async (req, res) => {
  try {
    const post = await findUserPost(req.params.id, req.user.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found.",
      });
    }

    if (post.status !== "draft") {
      return res.status(400).json({
        success: false,
        message: "Only draft posts can be deleted.",
      });
    }

    await post.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Draft post deleted successfully.",
    });
  } catch (error) {
    console.error("Delete post error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete post.",
    });
  }
};

module.exports = {
  createPost,
  getPosts,
  getPostById,
  updatePost,
  deletePost,
};
