const { Post, SocialAccount } = require("../models");
const { publishToSocialPlatform } = require("./socialPublisher");

let isRunning = false;

async function processDuePosts() {
  if (isRunning) return;
  isRunning = true;

  try {
    const duePosts = await Post.findDue(new Date());

    for (const duePost of duePosts) {
      // Lock the post so it cannot be picked up twice
      const post = await Post.findOneAndUpdate(
        { _id: duePost._id, status: "scheduled" },
        { $set: { status: "publishing" } },
        { new: true }
      );

      if (!post) continue;

      try {
        const account = await SocialAccount.findById(post.account).select("+accessTokenEnc");
        const result = await publishToSocialPlatform(post, account);

        post.externalPostId = result.externalPostId;
        post.errorMessage = undefined;
        post.setStatus("published", result.message);
        await post.save();

        console.log(`[Scheduler] Post ${post._id} published: ${result.message}`);
      } catch (err) {
        post.retryCount = (post.retryCount || 0) + 1;
        post.setStatus("failed", err.message || "Scheduled publishing failed");
        await post.save();

        console.error(`[Scheduler] Post ${post._id} failed: ${err.message}`);
      }
    }
  } catch (error) {
    console.error("[Scheduler] Error checking due posts:", error.message);
  } finally {
    isRunning = false;
  }
}

function startPostScheduler(intervalMs = 30000) {
  console.log(`Post scheduler started (checking every ${intervalMs / 1000}s)`);
  processDuePosts();
  return setInterval(processDuePosts, intervalMs);
}

module.exports = { startPostScheduler, processDuePosts };