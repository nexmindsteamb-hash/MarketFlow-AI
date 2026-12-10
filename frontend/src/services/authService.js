import { apiRequest } from "./api";

export const registerUser = async (formData) => {
  const { name, email, password } = formData;

  return apiRequest("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({
      name,
      email,
      password,
    }),
  });
};

// Login an existing user
export const loginUser = async (formData) => {
  const { email, password } = formData;

  return apiRequest("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email,
      password,
    }),
  });
};

//Logout the user
export const logoutUser = async() => {
  return apiRequest("/api/auth/logout",{
    method: "POST",
  })
}

export const getCurrentUser = async () => {
  const token = localStorage.getItem("token");
  
  return apiRequest("/api/auth/me",{
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    }
  })
} 