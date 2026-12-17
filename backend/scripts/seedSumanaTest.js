require("dotenv").config();
const { connectDB } = require("../config/db");
const { User, CompanyContent, Campaign, SocialAccount, Post } = require("../models");

async function run() {
  await connectDB();

  const user =
    (await User.findOne({ email: "sumana2@test.com" })) ||
    (await User.findOne({ email: "sumana@test.com" })) ||
    (await User.findOne());

  if (!user) {
    console.error("No user found. Please register a user in Postman first!");
    process.exit(1);
  }

  let account = await SocialAccount.findOne({ owner: user._id, status: "connected" });
  if (!account) {
    account = new SocialAccount({
      platform: "instagram",
      accountName: "Next Minds Official (Test Mode)",
      externalAccountId: `sim_instagram_${Date.now()}`,
      status: "connected",
      isSimulated: true,
      owner: user._id,
    });
    account.setAccessToken("SIMULATED_TOKEN_DEMO");
    await account.save();
  }

  let content = await CompanyContent.findOne({ title: "MarketFlow AI Demo Service" });
  if (!content) {
    content = await CompanyContent.create({
      type: "service",
      title: "MarketFlow AI Demo Service",
      text: "Approved demo service content for testing MarketFlow AI automation.",
      sourceUrl: "https://thenexminds.in",
      status: "approved",
      approvedBy: user._id,
      approvedAt: new Date(),
    });
  }

  let campaign = await Campaign.findOne({ createdBy: user._id, name: "Sumana Test Campaign" });
  if (!campaign) {
    campaign = await Campaign.create({
      name: "Sumana Test Campaign",
      content: content._id,
      platforms: [account.platform],
      createdBy: user._id,
      status: "active",
    });
  }

  const tag = Date.now();
  const post1 = await Post.create({
    campaign: campaign._id,
    account: account._id,
    platform: account.platform,
    text: `Instant publish test #${tag} - MarketFlow AI automation!`,
    status: "draft",
  });

  const post2 = await Post.create({
    campaign: campaign._id,
    account: account._id,
    platform: account.platform,
    text: `Scheduled publish test #${tag} - Auto-published by MarketFlow AI!`,
    status: "draft",
  });

  const post3 = await Post.create({
    campaign: campaign._id,
    account: account._id,
    platform: account.platform,
    text: `Cancel test #${tag} - Post cancelled before publishing.`,
    status: "draft",
  });

  console.log("\n=== COPY THESE IDs FOR POSTMAN ===");
  console.log("User Email :", user.email);
  console.log("Campaign ID:", campaign._id.toString());
  console.log("POST_1_ID (Publish Now & Analytics):", post1._id.toString());
  console.log("POST_2_ID (Schedule & Reschedule)  :", post2._id.toString());
  console.log("POST_3_ID (Cancel Test)            :", post3._id.toString());
  console.log("==================================\n");

  process.exit(0);
}

run().catch((err) => {
  console.error("Seed error:", err.message);
  process.exit(1);
});