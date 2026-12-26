import { apiRequest } from "./api";

// Fetch all social accounts belonging to the logged-in user
export const getSocialAccounts = async () => {
  return await apiRequest("/api/social-accounts");
};

export const connectSocialAccount = (payload) => {
  return apiRequest("/api/social-accounts/connect", {
    method: "POST",
    body: JSON.stringify(payload),
  });
};

export const checkSocialAccountStatus = (id) => {
  return apiRequest(`/api/social-accounts/${id}/status`, {
    method: "GET",
  });
};

// Disconnect a social account.
export const disconnectSocialAccount = async (accountId) => {
  return await apiRequest(`/api/social-accounts/${accountId}/disconnect`, {
    method: "PATCH",
  });
};