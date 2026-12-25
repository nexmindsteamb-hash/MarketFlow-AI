import { apiRequest } from "./api";

// Fetch all social accounts belonging to the logged-in user
export const getSocialAccounts = async () => {
  return await apiRequest("/api/social-accounts");
};

// Disconnect a social account.
export const disconnectSocialAccount = async (accountId) => {
  return await apiRequest(`/api/social-accounts/${accountId}/disconnect`, {
    method: "PATCH",
  });
};