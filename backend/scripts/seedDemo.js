/**
 * Demo data for local runs. Everything here is LABELLED DEMO DATA (not extracted from the real website).
 * Run:  npm run seed
 * Creates: an admin user, approved demo company content, a campaign, and simulated social accounts.
 * Safe to run more than once.
 */
require("dotenv").config();
const mongoose = require("mongoose");
const { connectDB } = require("../config/db");
const { User, CompanyContent, Campaign, SocialAccount } = require("../models");

const ADMIN = {
  name: "Demo Admin",
  email: process.env.SEED_ADMIN_EMAIL || "admin@marketflow.test",
  password: process.env.SEED_ADMIN_PASSWORD || "Admin@12345",
};

const ITEMS = [
  {
    type: "profile",
    title: "Demo: About THE NEXT MINDS",
    text: "THE NEXT MINDS is a technology team helping businesses grow online with software, AI and digital marketing solutions.",
    sourceUrl: "https://thenexminds.in/demo-about",
  },
];

async function run() {
  await connectDB();

  let admin = await User.findOne({ email: ADMIN.email });
  if (!admin) {
    admin = await User.register({ ...ADMIN, role: "admin" });
    console.log("Created admin:", ADMIN.email);
  }

  const contents = [];
  for (const item of ITEMS) {
    const { doc } = await CompanyContent.upsertFromExtraction(item);
    if (doc.status !== "approved") await doc.approve(admin._id);
    contents.push(doc);
  }

  let campaign = await Campaign.findOne({ createdBy: admin._id, name: "Demo Campaign" });
  if (!campaign) {
    campaign = await Campaign.create({
      name: "Demo Campaign",
      content: contents[0]._id,
      platforms: ["instagram", "facebook", "linkedin"],
      tone: "friendly",
      status: "active",
      createdBy: admin._id,
    });
  }

  for (const platform of ["instagram", "facebook", "linkedin"]) {
    const exists = await SocialAccount.findOne({ owner: admin._id, platform, isSimulated: true });
    if (!exists) {
      const acc = new SocialAccount({
        platform,
        accountName: `Demo ${platform} (simulated)`,
        externalAccountId: `sim_${platform}_${admin._id}`,
        status: "connected",
        isSimulated: true,
        owner: admin._id,
      });
      acc.setAccessToken("SIMULATED_TOKEN_DEMO");
      await acc.save();
    }
  }

  console.log("\nSeed done.");
  console.log("Login  :", ADMIN.email, "/", ADMIN.password);
  console.log("Campaign:", campaign.name, String(campaign._id));
  await mongoose.disconnect();
}

run().catch(async (e) => {
  console.error("Seed error:", e.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
