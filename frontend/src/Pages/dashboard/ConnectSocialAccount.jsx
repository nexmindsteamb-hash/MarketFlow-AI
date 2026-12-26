import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  RefreshCw,
  AlertCircle,
  Link2,
} from "lucide-react";

import { connectSocialAccount } from "../../services/socialAccountService";

const inputCls =
  "w-full rounded-lg border border-[#252B3A] bg-[#0B0F17] px-3.5 py-2.5 text-sm text-white placeholder:text-[#8491A8]/60 focus:border-[#3B82F6]/60 focus:outline-none";

const toDateInputValue = (date) => {
  if (!date) return "";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
};

export default function ConnectSocialAccount() {
  const navigate = useNavigate();
  const location = useLocation();
  const reconnectAccount = location.state?.account || null;
  const isReconnecting = Boolean(reconnectAccount);

  const [form, setForm] = useState({
    platform: reconnectAccount?.platform || "instagram",
    accountName: reconnectAccount?.accountName || "",
    isSimulated: Boolean(reconnectAccount?.isSimulated),
    externalAccountId: reconnectAccount?.externalAccountId || "",
    accessToken: "",
    refreshToken: "",
    tokenExpiresAt: toDateInputValue(reconnectAccount?.tokenExpiresAt),
    scopes: Array.isArray(reconnectAccount?.scopes)
      ? reconnectAccount.scopes.join(", ")
      : "",
  });

  const [showToken, setShowToken] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.accountName.trim()) {
      return setError("Account name is required.");
    }

    if (!form.isSimulated) {
      if (!form.externalAccountId.trim()) {
        return setError("External Account ID is required for real accounts.");
      }
      if (!form.accessToken.trim()) {
        return setError("Access Token is required for real accounts.");
      }
    }

    const parsedScopes = form.scopes
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      platform: form.platform,
      accountName: form.accountName.trim(),
      isSimulated: form.isSimulated,
      ...(form.externalAccountId.trim() && {
        externalAccountId: form.externalAccountId.trim(),
      }),
      ...(!form.isSimulated && {
        accessToken: form.accessToken.trim(),
      }),
      ...(!form.isSimulated &&
        form.refreshToken.trim() && {
          refreshToken: form.refreshToken.trim(),
        }),
      ...(!form.isSimulated &&
        form.tokenExpiresAt && {
          tokenExpiresAt: new Date(form.tokenExpiresAt).toISOString(),
        }),
      ...(parsedScopes.length > 0 && { scopes: parsedScopes }),
    };

    try {
      setSubmitting(true);

      const response = await connectSocialAccount(payload);
      if (!response?.success) {
        throw new Error(response?.message || "Failed to connect account.");
      }

      navigate("/dashboard/social-accounts", {
        state: {
          message:
            response.message || "Social account connected successfully.",
        },
      });
    } catch (err) {
      if (err.status === 409) {
        setError(
          err.message ||
            "This social account is already connected by another user."
        );
      } else {
        setError(err.message || "Failed to connect social account.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl text-white">
      {/* Header */}
      <button
        type="button"
        onClick={() => navigate("/dashboard/social-accounts")}
        className="mb-4 inline-flex items-center gap-2 text-sm text-[#8491A8] transition hover:text-white"
      >
        <ArrowLeft size={16} />
        Back to Social Accounts
      </button>

      <div className="mb-6">
        <h1 className="text-2xl font-bold">
          {isReconnecting
            ? "Reconnect Social Account"
            : "Connect Social Account"}
        </h1>
        <p className="mt-1.5 text-sm text-[#8491A8]">
          Connect a real Facebook/Instagram account using a Meta access token,
          or create a simulated test account.
        </p>
      </div>

      {/* Form Card */}
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-[#252B3A] bg-[#111722] p-6"
      >
        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-3.5 text-sm text-red-400">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Account Mode */}
        <div>
          <span className="mb-1.5 block text-sm font-medium">Account Mode</span>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={isReconnecting}
              onClick={() => setForm({ ...form, isSimulated: false })}
              className={`rounded-lg border px-4 py-2.5 text-sm font-semibold transition ${
                !form.isSimulated
                  ? "border-white bg-white text-[#090A0E]"
                  : "border-[#252B3A] bg-[#0B0F17] text-[#8491A8] hover:text-white"
              } disabled:cursor-not-allowed disabled:opacity-60`}
            >
              Real Account
            </button>
            <button
              type="button"
              disabled={isReconnecting}
              onClick={() => setForm({ ...form, isSimulated: true })}
              className={`rounded-lg border px-4 py-2.5 text-sm font-semibold transition ${
                form.isSimulated
                  ? "border-amber-400 bg-amber-500/20 text-amber-300"
                  : "border-[#252B3A] bg-[#0B0F17] text-[#8491A8] hover:text-white"
              } disabled:cursor-not-allowed disabled:opacity-60`}
            >
              Test / Simulation Mode
            </button>
          </div>
        </div>

        {/* Platform */}
        <div>
          <label className="mb-1.5 block text-sm font-medium">
            Platform <span className="text-red-400">*</span>
          </label>
          <select
            value={form.platform}
            disabled={isReconnecting}
            onChange={(e) => setForm({ ...form, platform: e.target.value })}
            className={`${inputCls} disabled:cursor-not-allowed disabled:opacity-60`}
          >
            <option value="instagram">Instagram</option>
            <option value="facebook">Facebook</option>
            <option value="linkedin">LinkedIn (Simulation only)</option>
          </select>
        </div>

        {/* Account Name */}
        <div>
          <label className="mb-1.5 block text-sm font-medium">
            Account Name <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            value={form.accountName}
            onChange={(e) => setForm({ ...form, accountName: e.target.value })}
            placeholder="e.g. MarketFlow Official IG"
            className={inputCls}
          />
        </div>

        {/* Real Account Credentials */}
        {!form.isSimulated ? (
          <>
            <div>
              <label className="mb-1.5 block text-sm font-medium">
                External Account ID <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                value={form.externalAccountId}
                disabled={isReconnecting}
                onChange={(e) =>
                  setForm({ ...form, externalAccountId: e.target.value })
                }
                placeholder={
                  form.platform === "instagram"
                    ? "Instagram Business Account ID (e.g. 178414...)"
                    : "Facebook Page ID"
                }
                className={`${inputCls} disabled:cursor-not-allowed disabled:opacity-60`}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Access Token <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <input
                  type={showToken ? "text" : "password"}
                  value={form.accessToken}
                  onChange={(e) =>
                    setForm({ ...form, accessToken: e.target.value })
                  }
                  placeholder="Paste access token from Meta Graph API Explorer"
                  className={`${inputCls} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowToken((prev) => !prev)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-[#8491A8] hover:text-white"
                  title={showToken ? "Hide token" : "Show token"}
                >
                  {showToken ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <p className="mt-1.5 text-xs text-[#71809A]">
                Stored encrypted on the backend. Never exposed after saving.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Token Expiry Date{" "}
                  <span className="text-xs font-normal text-[#8491A8]">
                    (optional)
                  </span>
                </label>
                <input
                  type="date"
                  value={form.tokenExpiresAt}
                  onChange={(e) =>
                    setForm({ ...form, tokenExpiresAt: e.target.value })
                  }
                  className={`${inputCls} [color-scheme:dark]`}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Scopes{" "}
                  <span className="text-xs font-normal text-[#8491A8]">
                    (optional)
                  </span>
                </label>
                <input
                  type="text"
                  value={form.scopes}
                  onChange={(e) => setForm({ ...form, scopes: e.target.value })}
                  placeholder="instagram_basic, instagram_content_publish"
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Refresh Token{" "}
                <span className="text-xs font-normal text-[#8491A8]">
                  (optional)
                </span>
              </label>
              <input
                type="password"
                value={form.refreshToken}
                onChange={(e) =>
                  setForm({ ...form, refreshToken: e.target.value })
                }
                placeholder="Optional refresh token"
                className={inputCls}
              />
            </div>
          </>
        ) : (
          <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-300">
            Test/Simulation mode automatically creates a demo Account ID and
            encrypted placeholder token. Posts will be marked published with{" "}
            <code>simulated: true</code> without calling external APIs.
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#252B3A] pt-5">
          <button
            type="button"
            onClick={() => navigate("/dashboard/social-accounts")}
            disabled={submitting}
            className="rounded-lg border border-[#252B3A] bg-[#0B0F17] px-4 py-2.5 text-sm font-medium text-[#A2AEC2] transition hover:text-white disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-[#090A0E] transition hover:bg-neutral-200 disabled:opacity-50"
          >
            {submitting ? (
              <RefreshCw size={15} className="animate-spin" />
            ) : (
              <Link2 size={15} />
            )}
            {submitting
              ? "Connecting..."
              : isReconnecting
                ? "Reconnect Account"
                : "Connect Account"}
          </button>
        </div>
      </form>
    </div>
  );
}