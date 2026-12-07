import { apiRequest } from "./api";

export const generateAIContent = (payload) =>
  apiRequest("/api/ai/generate", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const regenerateAIContent = (payload) =>
  apiRequest("/api/ai/regenerate", {
    method: "POST",
    body: JSON.stringify(payload),
  });
