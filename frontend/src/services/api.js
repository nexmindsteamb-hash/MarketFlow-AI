const API_BASE_URL = "http://localhost:5000";

export const apiRequest = async (endpoint, options = {}) => {
  const token = localStorage.getItem("token");
  const isFormData = options.body instanceof FormData;

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      ...(!isFormData && { "Content-Type": "application/json" }),
      ...options.headers,
      ...(token && {
        Authorization: `Bearer ${token}`,
      }),
    },
  });

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (response.status === 401 && endpoint !== "/api/auth/login") {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    window.location.replace("/login");

    const error = new Error(
      (typeof data === "object" && (data?.error?.message || data?.message)) ||
        "Session expired. Please login again."
    );
    error.status = 401;
    throw error;
  }

  if (!response.ok) {
    const error = new Error(
      (typeof data === "object" && (data?.error?.message || data?.message)) ||
        `Request failed with status ${response.status}`
    );
    error.status = response.status;
    error.data = data; // <-- preserves updated `data` on 502 publish failures
    throw error;
  }

  // Debugging: Log the response data for successful requests
  console.log("Response data:", data);
  return data;
};