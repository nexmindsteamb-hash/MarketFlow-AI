
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Sparkles, ShieldCheck, Zap } from "lucide-react";

import AuthNavbar from "../../components/auth/AuthNavbar";
import { registerUser } from "../../services/authService";

const Signup = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (formData.password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    try {
      setLoading(true);
      await registerUser(formData);

      navigate("/login", {
        state: {
          message: "Account created successfully. Please log in.",
        },
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to create your account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-lg border border-[#293244] bg-[#0C111B] px-4 py-3 text-sm text-white outline-none transition placeholder:text-[#647084] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10";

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
              Turn your marketing ideas into{" "}
              <span className="text-blue-500">impactful content.</span>
            </h1>

            <p className="mt-6 max-w-lg text-base leading-7 text-[#929DB0]">
              Create engaging content, organize campaigns and manage your
              social media workflow from one intelligent platform.
            </p>

            <div className="mt-10 space-y-5">
              <div className="flex items-center gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#293244] bg-[#121925] text-blue-400">
                  <Sparkles size={20} />
                </div>
                <div>
                  <p className="font-semibold">AI Content Generation</p>
                  <p className="mt-1 text-sm text-[#8491A8]">
                    Generate marketing content with AI.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#293244] bg-[#121925] text-blue-400">
                  <Zap size={20} />
                </div>
                <div>
                  <p className="font-semibold">Campaign Management</p>
                  <p className="mt-1 text-sm text-[#8491A8]">
                    Organize and manage your campaigns.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#293244] bg-[#121925] text-blue-400">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <p className="font-semibold">Approval Workflow</p>
                  <p className="mt-1 text-sm text-[#8491A8]">
                    Keep your marketing content under control.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Right section - Signup form */}
          <section className="mx-auto w-full max-w-[460px]">
            <div className="rounded-2xl border border-[#252D3B] bg-[#111722] p-6 shadow-2xl shadow-black/20 sm:p-8">

              <div className="mb-7">
                <h2 className="text-2xl font-bold tracking-tight">
                  Create your account
                </h2>
                <p className="mt-2 text-sm text-[#8491A8]">
                  Enter your details to get started with MarketFlow AI.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">

                <div>
                  <label className="mb-2 block text-sm font-medium text-[#E2E8F0]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    required
                    autoComplete="name"
                    className={inputClass}
                  />
                </div>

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

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label className="text-sm font-medium text-[#E2E8F0]">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-xs font-medium text-blue-400 hover:text-blue-300"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>

                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Create a password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className={inputClass}
                  />
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label className="text-sm font-medium text-[#E2E8F0]">
                      Confirm Password
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                      className="text-xs font-medium text-blue-400 hover:text-blue-300"
                    >
                      {showConfirmPassword ? "Hide" : "Show"}
                    </button>
                  </div>

                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Confirm your password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className={inputClass}
                  />
                </div>

                {error && (
                  <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-sm text-red-400">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? "Creating account..." : "Create Account"}
                  {!loading && <ArrowRight size={17} />}
                </button>
              </form>

              <div className="mt-6 border-t border-[#252D3B] pt-5 text-center">
                <p className="text-sm text-[#8491A8]">
                  Already have an account?{" "}
                  <Link
                    to="/login"
                    className="font-semibold text-blue-400 transition hover:text-blue-300"
                  >
                    Sign in
                  </Link>
                </p>
              </div>
            </div>

            <p className="mt-5 text-center text-xs text-[#647084]">
              By creating an account, you agree to use MarketFlow AI
              responsibly.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
};

export default Signup;
