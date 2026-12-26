import { apiRequest } from "./api";

export const uploadImage = async (file) => {
  const formData = new FormData();
  formData.append("image", file);
  return await apiRequest("/api/upload", {
    method: "POST",
    body: formData,
  });
};

// Create a new post
export const createPost = async (payload) => {
  return await apiRequest("/api/posts", {
    method: "POST",
    body: JSON.stringify(payload),
  });
};

export const getPosts = async () => {
  return await apiRequest("/api/posts");
};

export const getPostById = async (postId) => {
  return await apiRequest(`/api/posts/${postId}`);
};

export const updatePost = (id, payload) => {
  return apiRequest(`/api/posts/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
};

export const deletePost = (id) => {
  return apiRequest(`/api/posts/${id}`, {
    method: "DELETE",
  });
};

export const approvePost = (id) => {
  return apiRequest(`/api/posts/${id}/approve`, {
    method: "PATCH",
  });
};

export const cancelPost = (id) => {
  return apiRequest(`/api/posts/${id}/cancel`, {
    method: "PATCH",
  });
};

export const publishPostNow = (id) => {
  return apiRequest(`/api/posts/${id}/publish`, {
    method: "POST",
  });
};

export const schedulePost = (id, scheduledFor) => {
  return apiRequest(`/api/posts/${id}/schedule`, {
    method: "POST",
    body: JSON.stringify({ scheduledFor }),
  });
};

export const reschedulePost = (id, scheduledFor) => {
  return apiRequest(`/api/posts/${id}/reschedule`, {
    method: "PATCH",
    body: JSON.stringify({ scheduledFor }),
  });
};

export const getPostHistory = (id) => {
  return apiRequest(`/api/posts/${id}/history`, {
    method: "GET",
  });
};