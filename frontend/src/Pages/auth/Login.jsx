
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthLayout from "../../components/auth/AuthLayout";
import AuthInput from "../../components/auth/AuthInput";
import { loginUser } from "../../services/authService";

export default function Login() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: "",
    }));
  };

  // Client-side validation
  const validateForm = () => {
    const newErrors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!formData.email.trim()) {
      newErrors.email = "Email address is required";
    } else if (!emailRegex.test(formData.email.trim())) {
      newErrors.email = "Please enter a valid email address";
    }

    if (!formData.password) {
      newErrors.password = "Password is required";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

const handleSubmit = async (e) => {
  e.preventDefault();

  if (!validateForm()) {
    return;
  }

  try {
    setLoading(true);
    setErrors({});

    const data = await loginUser(formData);

    // Store the authentication token
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user || {}));

    console.log("Login successful:", data.user);

    // Redirect to Dashboard
    navigate("/dashboard");

  } catch (error) {
    console.error("Login error:", error.message);

    setErrors({
      api: error.message || "Unable to login. Please try again.",
    });

  } finally {
    setLoading(false);
  }
};

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to continue to your workspace."
      footerText="Don't have an account?"
      footerLink="/signup"
      footerLabel="Create account"
    >
      <form
        onSubmit={handleSubmit}
        className="mt-7 space-y-5"
        noValidate
      >
        {/* Email */}
        <AuthInput
          label="Email address"
          name="email"
          type="email"
          placeholder="name@company.com"
          value={formData.email}
          onChange={handleChange}
          error={errors.email}
        />

        {/* Password */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label
              htmlFor="password"
              className="text-[15px] font-semibold text-[#DCE4F0]"
            >
              Password
            </label>

            <button
              type="button"
              onClick={() =>
                setShowPassword((prev) => !prev)
              }
              className="text-sm font-medium text-[#9CAFCB] transition hover:text-white"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          <AuthInput
            label={null}
            name="password"
            type={showPassword ? "text" : "password"}
            placeholder="Enter password"
            value={formData.password}
            onChange={handleChange}
            error={errors.password}
          />
        </div>

        {/* API Error */}
        {errors.api && (
          <div
            role="alert"
            className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3"
          >
            <p className="text-sm text-red-400">
              {errors.api}
            </p>
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          className="w-full rounded-xl bg-white px-5 py-3.5 text-sm font-bold hover:scale-101 transition transition-duration-400 text-black transition duration-200 hover:bg-[#E5E7EB]"
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </AuthLayout>
  );
}
