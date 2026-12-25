import { apiRequest } from "./api";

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