import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useEffect } from "react";
import axios from "axios";

import Signup from "./Pages/auth/Signup";
import Login from "./Pages/auth/Login";

import Dashboard from "./Pages/dashboard/Dashboard";
import CompanyData from "./Pages/dashboard/CompanyData";
import CompanyDataDetails from "./Pages/dashboard/CompanyDataDetails";
import ContentStudio from "./Pages/dashboard/ContentStudio";
import Campaigns from "./Pages/dashboard/Campaigns";
import Approvals from "./Pages/dashboard/Approvals";
import SocialAccounts from "./Pages/dashboard/SocialAccounts";
import Calendar from "./Pages/dashboard/Calendar";
import Analytics from "./Pages/dashboard/Analytics";
import Settings from "./Pages/dashboard/Settings";
import CreateCampaign from "./Pages/dashboard/createCampaign";
import CampaignDetails from "./Pages/dashboard/CampaignDetails";
import EditCampaign from "./Pages/dashboard/EditCampaign";
import Profile from "./Pages/dashboard/Profile";
import PostDetails from "./Pages/dashboard/PostDetails";
import ConnectSocialAccount from "./Pages/dashboard/ConnectSocialAccount";
import AddCompanyContent from "./Pages/dashboard/AddCompanyContent";
import GeneratedContentReview from "./components/GeneratedContent/GeneratedContentReview";
import DashboardLayout from "./layouts/DashboardLayout";

function AdminRoute({ children }) {
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  return user.role === "admin" ? children : <Navigate to="/dashboard/company-content" replace />;
}

export default function App() {
  useEffect(() => {
    axios
      .get("http://localhost:5000/")
      .then((res) => {
        console.log("Backend connected:", res.data.message);
      })
      .catch((err) => {
        console.error("Backend connection failed:", err.message);
      });
  }, []);

  return (
    <BrowserRouter>
      <Routes>

        {/* Authentication */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* Dashboard and Nested Pages */}
        <Route path="/dashboard" element={<DashboardLayout />}>

          <Route index element={<Dashboard />} />

          <Route path="company-content" element={<CompanyData />}/>
          <Route path="company-content/:id" element={<CompanyDataDetails />} />
          <Route path="company-content/add" element={<AdminRoute><AddCompanyContent /></AdminRoute>} />
          <Route path="content-studio" element={<ContentStudio />} />
          <Route path="generatedContent/review" element={<GeneratedContentReview/>}/>
          <Route path="campaigns" element={<Campaigns />} />
          <Route path="approvals" element={<Approvals />} />
          <Route path="approvals/:postId" element={<PostDetails />} />
          <Route path="social-accounts" element={<SocialAccounts />} />
          <Route path="social-accounts/connect" element={<ConnectSocialAccount/>} />
          <Route path="calendar" element={<Calendar />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="settings" element={<Settings />} />
          <Route path="campaigns/create" element={<CreateCampaign />} />
          <Route path="campaigns/:campaignId" element={<CampaignDetails />} />
          <Route path="campaigns/:campaignId/edit" element={<EditCampaign />} />
          <Route path="profile" element={<Profile />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />

        </Route>

        {/* Global Fallback */}
        <Route path="*" element={<Navigate to="/login" replace />} />

      </Routes>
    </BrowserRouter>
  );
}
