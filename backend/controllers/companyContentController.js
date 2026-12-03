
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

module.exports = {
  getCompanyContents,
  getCompanyContentById,
  approveCompanyContent,
  rejectCompanyContent,
};
