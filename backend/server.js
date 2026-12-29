const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { connectDB } = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const postRoutes = require("./routes/postRoutes");
const campaignRoutes = require("./routes/campaignRoutes");
const companyContentRoutes = require("./routes/companyContentRoutes");
const aiRoutes = require("./routes/aiRoutes");
const socialAccountRoutes = require("./routes/socialAccountRoutes");
const publishingRoutes = require("./routes/publishingRoutes"); 
const analyticsRoutes = require("./routes/analyticsRoutes");
const { startPostScheduler } = require("./services/postScheduler");
const generatedContentRoutes = require("./routes/generatedContentRoutes");

const app = express();

app.use(cors());
app.use(express.json());

// Basic routes
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "MarketFlowAI Backend is running!",
  });
});

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is healthy",
  });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/campaigns", campaignRoutes);
app.use("/api/company-content", companyContentRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/generated-content", generatedContentRoutes);
app.use("/api/social-accounts", socialAccountRoutes);
app.use("/api/posts", publishingRoutes); 
app.use("/api/analytics", analyticsRoutes);

const PORT = process.env.PORT || 5000;

async function start() {
  await connectDB(); 
  startPostScheduler();

  app.listen(PORT, () => {
    console.log(`MarketFlowAI Backend running on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err.message);
  process.exit(1);
});

