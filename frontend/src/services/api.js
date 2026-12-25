const API_BASE_URL = "http://localhost:5000";

export const apiRequest = async (endpoint, options = {}) => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
      ...(token && {
        Authorization: `Bearer ${token}`,
      }),
    },
    ...options,
  });

  const data = await response.json();
  if (
    response.status === 401 &&
    endpoint !== "/api/auth/login"
  ) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    window.location.replace("/login");

    throw new Error(data.message || "Session expired. Please login again.");
  }

  if (!response.ok) {
    throw new Error( data?.error?.message || data?.message || "Something went wrong");
  }
  
  // Debugging: Log the response data for successful requests
  console.log("Response data:", data);
  return data;
};