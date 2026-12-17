const META_GRAPH_VERSION = "v21.0";

/**
 * Publishes a post to the connected social platform.
 * Supports both:
 *  1) Clearly labelled Test/Simulation Mode (when account.isSimulated === true)
 *  2) Real Official Meta Graph API (Facebook Page & Instagram Business/Creator)
 */
async function publishToSocialPlatform(post, account) {
  if (!account) {
    throw new Error("Connected social account not found.");
  }

  if (account.status !== "connected") {
    throw new Error(`Social account "${account.accountName}" is currently ${account.status}.`);
  }

  if (account.isTokenExpired()) {
    account.status = "expired";
    await account.save();
    throw new Error("Social account access token has expired. Please reconnect.");
  }

  // 1. TEST / SIMULATION MODE (as specified in the project scope note)
  if (account.isSimulated) {
    const simulatedId = `sim_${post.platform}_${Date.now()}`;
    return {
      success: true,
      simulated: true,
      externalPostId: simulatedId,
      message: `[TEST/SIMULATION MODE] Published to ${post.platform} account "${account.accountName}"`,
    };
  }

  // 2. REAL OFFICIAL API MODE
  const accessToken = account.getAccessToken();

  if (post.platform === "facebook") {
    const url = `https://graph.facebook.com/${META_GRAPH_VERSION}/${account.externalAccountId}/feed`;
    const body = new URLSearchParams({
      message: post.text,
      access_token: accessToken,
    });

    const response = await fetch(url, { method: "POST", body });
    const data = await response.json();

    if (!response.ok || data.error) {
      throw new Error(data.error?.message || "Facebook Graph API rejected the post.");
    }

    return {
      success: true,
      simulated: false,
      externalPostId: data.id,
      message: `Published to Facebook Page "${account.accountName}"`,
    };
  }

  if (post.platform === "instagram") {
    const imageUrl = Array.isArray(post.imageRefs) && post.imageRefs[0];
    if (!imageUrl) {
      throw new Error("Instagram Graph API requires at least one public image URL in imageRefs.");
    }

    // Step A: Create Instagram media container
    const createUrl = `https://graph.facebook.com/${META_GRAPH_VERSION}/${account.externalAccountId}/media`;
    const createBody = new URLSearchParams({
      image_url: imageUrl,
      caption: post.text,
      access_token: accessToken,
    });

    const createRes = await fetch(createUrl, { method: "POST", body: createBody });
    const createData = await createRes.json();

    if (!createRes.ok || createData.error || !createData.id) {
      throw new Error(createData.error?.message || "Failed to create Instagram media container.");
    }

    // Step B: Publish the media container
    const publishUrl = `https://graph.facebook.com/${META_GRAPH_VERSION}/${account.externalAccountId}/media_publish`;
    const publishBody = new URLSearchParams({
      creation_id: createData.id,
      access_token: accessToken,
    });

    const publishRes = await fetch(publishUrl, { method: "POST", body: publishBody });
    const publishData = await publishRes.json();

    if (!publishRes.ok || publishData.error || !publishData.id) {
      throw new Error(publishData.error?.message || "Failed to publish Instagram media.");
    }

    return {
      success: true,
      simulated: false,
      externalPostId: publishData.id,
      message: `Published to Instagram account "${account.accountName}"`,
    };
  }

  throw new Error(`Official API publishing for "${post.platform}" is not enabled yet. Use Test/Simulation mode.`);
}

module.exports = { publishToSocialPlatform };