import { apiRequest } from "./api";

export const generateAIContent = (payload) =>{
  // console.log("Payload sent to backend:", payload); // Debugging line
  return apiRequest("/api/ai/generate", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
  
export const regenerateAIContent = (payload) => {
  return apiRequest("/api/ai/regenerate", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export const getAllContent = () => {
  return apiRequest("/api/ai/content", {
    method: "GET",
  });
}
  
