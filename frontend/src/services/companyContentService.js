import { apiRequest } from "./api";

export const getCompanyContents = async () => {
  const response = await apiRequest("/api/company-content");
  return response.data;
};

export const getCompanyContentById = async (id) => {
  const response = await apiRequest(`/api/company-content/${id}`);
  return response.data;
}

export const approveCompanyContent = async (id) => {
  const response = await apiRequest(`/api/company-content/${id}/approve`, {
    method: "PATCH",
  });
  return response.data;
};

export const rejectCompanyContent = async (id) => {
  const response = await apiRequest(`/api/company-content/${id}/reject`, {
    method: "PATCH",
  });
  return response.data;
};

export const importCompanyContents = async (items) => {
  const response = await apiRequest("/api/company-content/import", {
    method: "POST",
    body: JSON.stringify({ items }),
  });

  return response.data;
};
// export const approveCompanyContent = (id) =>
//   apiRequest(`/api/company-content/${id}/approve`, { method: "PATCH" });

// export const rejectCompanyContent = (id) =>
//   apiRequest(`/api/company-content/${id}/reject`, { method: "PATCH" });
