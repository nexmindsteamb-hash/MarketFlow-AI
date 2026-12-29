import { apiRequest } from "./api";

const json = (body) => JSON.stringify(body);

// Social accounts
export const getSocialAccounts = async () => (await apiRequest("/api/social-accounts")).data;
export const connectSocialAccount = (payload) =>
  apiRequest("/api/social-accounts/connect", { method: "POST", body: json(payload) });
export const disconnectSocialAccount = (id) =>
  apiRequest(`/api/social-accounts/${id}/disconnect`, { method: "PATCH" });

// Posts
export const getPosts = async () => (await apiRequest("/api/posts")).data;
export const approvePost = (id) => apiRequest(`/api/posts/${id}/approve`, { method: "PATCH" });
export const publishPost = (id) => apiRequest(`/api/posts/${id}/publish`, { method: "POST" });
export const schedulePost = (id, scheduledFor) =>
  apiRequest(`/api/posts/${id}/schedule`, { method: "PATCH", body: json({ scheduledFor }) });
export const cancelPost = (id) => apiRequest(`/api/posts/${id}/cancel`, { method: "PATCH" });

// Analytics
export const getAnalyticsOverview = async () => (await apiRequest("/api/analytics/overview")).data;
export const syncPostMetrics = (id) =>
  apiRequest(`/api/analytics/posts/${id}/sync`, { method: "POST" });
