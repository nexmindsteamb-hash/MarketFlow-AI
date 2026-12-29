
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Zap,
} from "lucide-react";

import AuthNavbar from "../../components/auth/AuthNavbar";
import { loginUser } from "../../services/authService";

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const inputClass =
    "w-full rounded-lg border border-[#293244] bg-[#0C111B] px-4 py-3 text-sm text-white outline-none transition placeholder:text-[#647084] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10";

  const handleChange = (e) => {
<<<<<<< HEAD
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

    console.log("Login successful:", data.user);

    // Redirect to Dashboard
    navigate("/dashboard");

  } catch (error) {
    console.error("Login error:", error.message);

    setErrors({
      api: error.message || "Unable to login. Please try again.",
=======
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
>>>>>>> 0525987 (feat: update frontend analytics and generatedContent api integration)
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      setLoading(true);

      const data = await loginUser(formData);

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Invalid email or password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090B11] text-white">
      <AuthNavbar />

      <main className="relative min-h-[calc(100vh-72px)] overflow-hidden">
        {/* Background accents */}
        <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-blue-600/10 blur-[120px]" />

        <div className="pointer-events-none absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-indigo-600/10 blur-[120px]" />

        <div className="relative mx-auto grid min-h-[calc(100vh-72px)] max-w-7xl items-center gap-12 px-6 py-10 lg:grid-cols-2 lg:gap-20 lg:px-12">

          {/* Left section */}
          <section className="hidden lg:block">
            <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-4 py-2 text-sm text-blue-400">
              <Sparkles size={16} />
              AI-powered marketing workspace
            </div>

            <h1 className="max-w-xl text-5xl font-bold leading-[1.15] tracking-tight xl:text-6xl">
              Your marketing workflow,{" "}
              <span className="text-blue-500">
                smarter and simpler.
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-base leading-7 text-[#929DB0]">
              Welcome back to MarketFlow AI. Create content, manage
              campaigns and streamline your social media operations
              from one intelligent workspace.
            </p>

            <div className="mt-10 space-y-5">
              <div className="flex items-center gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#293244] bg-[#121925] text-blue-400">
                  <Sparkles size={20} />
                </div>

                <div>
                  <p className="font-semibold">
                    AI Content Generation
                  </p>
                  <p className="mt-1 text-sm text-[#8491A8]">
                    Generate engaging marketing content.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#293244] bg-[#121925] text-blue-400">
                  <Zap size={20} />
                </div>

                <div>
                  <p className="font-semibold">
                    Campaign Management
                  </p>
                  <p className="mt-1 text-sm text-[#8491A8]">
                    Manage campaigns in one workspace.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#293244] bg-[#121925] text-blue-400">
                  <ShieldCheck size={20} />
                </div>

                <div>
                  <p className="font-semibold">
                    Controlled Approvals
                  </p>
                  <p className="mt-1 text-sm text-[#8491A8]">
                    Review and approve your content.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Right section - Login form */}
          <section className="mx-auto w-full max-w-[460px]">
            <div className="rounded-2xl border border-[#252D3B] bg-[#111722] p-6 shadow-2xl shadow-black/20 sm:p-8">

              <div className="mb-7">
                <h2 className="text-2xl font-bold tracking-tight">
                  Welcome back
                </h2>

                <p className="mt-2 text-sm text-[#8491A8]">
                  Sign in to continue to your workspace.
                </p>
              </div>

              {location.state?.message && (
                <div className="mb-5 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2.5 text-sm text-emerald-400">
                  {location.state.message}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">

                {/* Email */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-[#E2E8F0]">
                    Email Address
                  </label>

                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Enter your email address"
                    required
                    autoComplete="email"
                    className={inputClass}
                  />
                </div>

                {/* Password */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label className="text-sm font-medium text-[#E2E8F0]">
                      Password
                    </label>

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-xs font-medium text-blue-400 transition hover:text-blue-300"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>

                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Enter your password"
                    required
                    autoComplete="current-password"
                    className={inputClass}
                  />
                </div>

                {/* Error message */}
                {error && (
                  <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-sm text-red-400">
                    {error}
                  </div>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? "Signing in..." : "Sign in"}

                  {!loading && <ArrowRight size={17} />}
                </button>
              </form>

              {/* Signup link */}
              <div className="mt-6 border-t border-[#252D3B] pt-5 text-center">
                <p className="text-sm text-[#8491A8]">
                  Don't have an account?{" "}
                  <Link
                    to="/signup"
                    className="font-semibold text-blue-400 transition hover:text-blue-300"
                  >
                    Create account
                  </Link>
                </p>
              </div>
            </div>

            <p className="mt-5 text-center text-xs text-[#647084]">
              Securely access your MarketFlow AI workspace.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
};

export default Login;
