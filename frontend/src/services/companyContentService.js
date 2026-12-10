import { apiRequest } from "./api";

export const getCompanyContents = async () => {
  const response = await apiRequest("/api/company-content");

  return response.data;
};