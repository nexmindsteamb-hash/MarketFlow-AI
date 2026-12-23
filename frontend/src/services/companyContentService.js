import { apiRequest } from "./api";

export const getCompanyContents = async () => {
  const response = await apiRequest("/api/company-content");

  return response.data;
};
export const approveCompanyContent = (id) =>
  apiRequest(`/api/company-content/${id}/approve`, { method: "PATCH" });

export const rejectCompanyContent = (id) =>
  apiRequest(`/api/company-content/${id}/reject`, { method: "PATCH" });
