
const { CompanyContent } = require("../models");

// GET: Fetch all company content
const getCompanyContents = async (req, res) => {
  try {
    const contents = await CompanyContent.find().sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: contents.length,
      data: contents,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch company content.",
    });
  }
};

// GET: Fetch company content by ID
const getCompanyContentById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^[a-fA-F0-9]{24}$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid content ID.",
      });
    }

    const content = await CompanyContent.findById(id);

    if (!content) {
      return res.status(404).json({
        success: false,
        message: "Company content not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: content,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch company content.",
    });
  }
};

// APPROVE: Approve company content
const approveCompanyContent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^[a-fA-F0-9]{24}$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid content ID.",
      });
    }

    const content = await CompanyContent.findById(id);

    if (!content) {
      return res.status(404).json({
        success: false,
        message: "Company content not found.",
      });
    }

    await content.approve(req.user.id);

    return res.status(200).json({
      success: true,
      message: "Company content approved successfully.",
      data: content,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to approve company content.",
    });
  }
};

// REJECT: Reject company content
const rejectCompanyContent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^[a-fA-F0-9]{24}$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid content ID.",
      });
    }

    const content = await CompanyContent.findById(id);

    if (!content) {
      return res.status(404).json({
        success: false,
        message: "Company content not found.",
      });
    }

    await content.reject();

    return res.status(200).json({
      success: true,
      message: "Company content rejected successfully.",
      data: content,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to reject company content.",
    });
  }
};

// POST: Import extracted items (admin). Body: { items: [{ type, title, text, sourceUrl, imageRefs? }] }
// New items arrive as "pending" and must be approved before they can be used for generation.
const importCompanyContent = async (req, res) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    if (items.length === 0) {
      return res.status(400).json({ success: false, message: "items must be a non-empty array." });
    }

    const summary = { created: 0, updated: 0, unchanged: 0, failed: [] };
    for (const item of items) {
      try {
        const { action } = await CompanyContent.upsertFromExtraction({
          type: item.type,
          title: item.title,
          text: item.text,
          sourceUrl: item.sourceUrl,
          imageRefs: item.imageRefs,
          sourceName: item.sourceName,
        });
        summary[action] += 1;
      } catch (err) {
        summary.failed.push({ title: item?.title || "(no title)", error: err.message });
      }
    }

    return res.status(200).json({ success: true, data: summary });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to import company content." });
  }
};

module.exports = {
  importCompanyContent,
  getCompanyContents,
  getCompanyContentById,
  approveCompanyContent,
  rejectCompanyContent,
};
