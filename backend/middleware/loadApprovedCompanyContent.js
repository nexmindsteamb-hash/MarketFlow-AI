
const mongoose = require("mongoose");
const CompanyContent = require("../models/CompanyContent");

const loadApprovedCompanyContent = async (req, res, next) => {
  try {
    const contentId = req.body?.companyItem?.id;

    if (!contentId || !mongoose.isValidObjectId(contentId)) {
      return res.status(400).json({
        success: false,
        error: {
          code: "INVALID_INPUT",
          message: "A valid companyItem.id is required.",
        },
      });
    }

    const content = await CompanyContent.findOne({
      _id: contentId,
      status: "approved",
    }).select("title type text sourceUrl");

    if (!content) {
      return res.status(404).json({
        success: false,
        error: {
          code: "COMPANY_CONTENT_NOT_FOUND",
          message: "Approved company content was not found.",
        },
      });
    }

    req.body.companyItem = {
      id: content._id.toString(),
      title: content.title,
      type: content.type,
      description: content.text,
      sourceUrl: content.sourceUrl,
    };

    next();  
  } catch (error) {
    next(error);
  }
};

module.exports = loadApprovedCompanyContent;
