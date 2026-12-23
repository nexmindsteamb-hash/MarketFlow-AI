const SocialAccount = require("../models/SocialAccount");

const ALLOWED_PLATFORMS = ["facebook", "instagram", "linkedin"];

// Helper to safely get the logged-in user's ID
function getUserId(req) {
  return req.user && (req.user._id || req.user.id);
}

// 1. Get all connected/simulated social accounts for the logged-in user
async function getAccounts(req, res) {
  try {
    const userId = getUserId(req);
    const accounts = await SocialAccount.find({ owner: userId }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: accounts.length,
      data: accounts,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch social accounts",
      error: error.message,
    });
  }
}

// 2. Connect a real social account OR a Test/Simulation Mode account
async function connectAccount(req, res) {
  try {
    const userId = getUserId(req);
    const {
      platform,
      accountName,
      externalAccountId,
      accessToken,
      refreshToken,
      tokenExpiresAt,
      scopes,
      isSimulated = false,
    } = req.body;

    if (!platform || !ALLOWED_PLATFORMS.includes(platform)) {
      return res.status(400).json({
        success: false,
        message: "platform is required and must be facebook, instagram, or linkedin",
      });
    }

    if (!accountName || !String(accountName).trim()) {
      return res.status(400).json({
        success: false,
        message: "accountName is required",
      });
    }

    // For real accounts, externalAccountId and accessToken are required.
    // For Test/Simulation mode, generate safe demo values if not provided.
    if (!isSimulated && (!externalAccountId || !accessToken)) {
      return res.status(400).json({
        success: false,
        message: "externalAccountId and accessToken are required for real accounts (or set isSimulated: true for test mode)",
      });
    }

    const finalExternalId = externalAccountId
      ? String(externalAccountId).trim()
      : `sim_${platform}_${Date.now()}`;

    const finalToken = accessToken || `SIMULATED_TOKEN_${platform.toUpperCase()}_${Date.now()}`;

    // Check if this platform + externalAccountId already exists
    let account = await SocialAccount.findOne({
      platform,
      externalAccountId: finalExternalId,
    });

    if (account) {
      if (String(account.owner) !== String(userId)) {
        return res.status(409).json({
          success: false,
          message: "This social account is already connected by another user",
        });
      }

      // Reconnect / update existing account
      account.accountName = String(accountName).trim();
      account.isSimulated = Boolean(isSimulated);
      account.status = "connected";
      account.scopes = Array.isArray(scopes) ? scopes : account.scopes;
      account.tokenExpiresAt = tokenExpiresAt ? new Date(tokenExpiresAt) : account.tokenExpiresAt;
      account.setAccessToken(finalToken);
      if (refreshToken) account.setRefreshToken(refreshToken);

      await account.save();

      return res.status(200).json({
        success: true,
        message: account.isSimulated
          ? "Simulated social account reconnected (Test/Simulation Mode)"
          : "Social account reconnected successfully",
        data: account,
      });
    }

    // Create new social account record (tokens are encrypted automatically)
    account = new SocialAccount({
      platform,
      accountName: String(accountName).trim(),
      externalAccountId: finalExternalId,
      tokenExpiresAt: tokenExpiresAt ? new Date(tokenExpiresAt) : undefined,
      scopes: Array.isArray(scopes) ? scopes : [],
      status: "connected",
      isSimulated: Boolean(isSimulated),
      owner: userId,
    });

    account.setAccessToken(finalToken);
    if (refreshToken) account.setRefreshToken(refreshToken);

    await account.save();

    return res.status(201).json({
      success: true,
      message: account.isSimulated
        ? "Simulated social account connected (Test/Simulation Mode)"
        : "Social account connected successfully",
      data: account,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to connect social account",
      error: error.message,
    });
  }
}

// 3. Check if an account's token is still valid or expired
async function checkAccountStatus(req, res) {
  try {
    const userId = getUserId(req);
    const account = await SocialAccount.findOne({
      _id: req.params.id,
      owner: userId,
    });

    if (!account) {
      return res.status(404).json({
        success: false,
        message: "Social account not found",
      });
    }

    if (account.status === "connected" && account.isTokenExpired()) {
      account.status = "expired";
      await account.save();
    }

    return res.status(200).json({
      success: true,
      data: {
        id: account._id,
        platform: account.platform,
        accountName: account.accountName,
        status: account.status,
        isSimulated: account.isSimulated,
        isTokenExpired: account.isTokenExpired(),
        tokenExpiresAt: account.tokenExpiresAt || null,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to check social account status",
      error: error.message,
    });
  }
}

// 4. Disconnect a social account
async function disconnectAccount(req, res) {
  try {
    const userId = getUserId(req);
    const account = await SocialAccount.findOne({
      _id: req.params.id,
      owner: userId,
    });

    if (!account) {
      return res.status(404).json({
        success: false,
        message: "Social account not found",
      });
    }

    account.status = "disconnected";
    await account.save();

    return res.status(200).json({
      success: true,
      message: "Social account disconnected",
      data: account,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to disconnect social account",
      error: error.message,
    });
  }
}

module.exports = {
  getAccounts,
  connectAccount,
  checkAccountStatus,
  disconnectAccount,
};