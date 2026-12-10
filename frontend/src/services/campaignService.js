import { apiRequest } from "./api";

export const createCampaign = async (campaignData) => {
  return await apiRequest("/api/campaigns", {
    method: "POST",
    body: JSON.stringify(campaignData),
  });
};

export const getCampaigns = async () => {
  const response = await apiRequest("/api/campaigns");
  return response.data;
};

export const getCampaignById = async (id) => {
  const response = await apiRequest(`/api/campaigns/${id}`);
  return response.data;
};
