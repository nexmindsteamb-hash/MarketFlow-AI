import { apiRequest } from "./api";

const json = (body) => JSON.stringify(body);

export const saveDraft = (payload) =>
  apiRequest("/api/generated-content", { method: "POST", body: json(payload) });

export const getGeneratedContent = async (status) => {
  const qs = status ? `?status=${status}` : "";
  const res = await apiRequest(`/api/generated-content${qs}`);
  return res.data;
};

export const editGeneratedContent = (id, fields) =>
  apiRequest(`/api/generated-content/${id}`, { method: "PATCH", body: json(fields) });

export const approveGeneratedContent = (id) =>
  apiRequest(`/api/generated-content/${id}/approve`, { method: "PATCH" });

export const rejectGeneratedContent = (id) =>
  apiRequest(`/api/generated-content/${id}/reject`, { method: "PATCH" });

export const createPostFromContent = (id, accountId) =>
  apiRequest(`/api/generated-content/${id}/create-post`, {
    method: "POST",
    body: json({ accountId }),
  });
