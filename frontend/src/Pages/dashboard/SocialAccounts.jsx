import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Search,
  RefreshCw,
  Globe2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Unplug,
  Users,
  Clock,
  Plus,
  X,
  ShieldCheck,
  RotateCcw,
} from "lucide-react";
import {
  FaInstagram,
  FaFacebook,
  FaLinkedin,
} from "react-icons/fa";

import {
  getSocialAccounts,
  checkSocialAccountStatus,
  disconnectSocialAccount,
} from "../../services/socialAccountService";

const filters = ["All Accounts", "Connected", "Disconnected", "Expired"];

const platformMeta = {
  instagram: {
    label: "Instagram",
    Icon: FaInstagram,
    badgeCls: "text-pink-400 border-pink-500/30",
  },
  facebook: {
    label: "Facebook",
    Icon: FaFacebook,
    badgeCls: "text-blue-400 border-blue-500/30",
  },
  linkedin: {
    label: "LinkedIn",
    Icon: FaLinkedin,
    badgeCls: "text-sky-400 border-sky-500/30",
  },
};
const statusStyles = {
  connected: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  disconnected: "bg-gray-500/10 text-gray-400 border-gray-500/20",
  expired: "bg-red-500/10 text-red-400 border-red-500/20",
};

export default function SocialAccounts() {
  const navigate = useNavigate();
  const location = useLocation();

  const [accounts, setAccounts] = useState([]);
  const [activeFilter, setActiveFilter] = useState("All Accounts");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState(location.state?.message || "");
  const [disconnectingId, setDisconnectingId] = useState(null);
  const [checkingId, setCheckingId] = useState(null);

  // Clear router message state after showing once so refresh won't replay it
  useEffect(() => {
    if (location.state?.message) {
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location, navigate]);

  const fetchAccounts = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      setError("");
      const response = await getSocialAccounts();

      if (response?.success) {
        setAccounts(response.data || []);
      } else {
        throw new Error(response?.message || "Unable to fetch social accounts.");
      }
    } catch (err) {
      setError(err.message || "Something went wrong while fetching accounts.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  const connectedCount = accounts.filter((a) => a.status === "connected").length;
  const disconnectedCount = accounts.filter(
    (a) => a.status === "disconnected"
  ).length;
  const expiredCount = accounts.filter((a) => a.status === "expired").length;

  const filteredAccounts = useMemo(() => {
    return accounts.filter((account) => {
      const matchesFilter =
        activeFilter === "All Accounts" ||
        account.status === activeFilter.toLowerCase();

      const matchesSearch =
        account.accountName?.toLowerCase().includes(search.toLowerCase()) ||
        account.platform?.toLowerCase().includes(search.toLowerCase());

      return matchesFilter && matchesSearch;
    });
  }, [accounts, activeFilter, search]);

  const handleCheckStatus = async (account) => {
    try {
      setCheckingId(account._id);
      setError("");
      setMessage("");

      const response = await checkSocialAccountStatus(account._id);
      if (!response?.success || !response?.data) {
        throw new Error(response?.message || "Failed to check account status.");
      }

      const info = response.data;
      setAccounts((prev) =>
        prev.map((acc) =>
          acc._id === account._id
            ? {
                ...acc,
                status: info.status,
                tokenExpiresAt: info.tokenExpiresAt,
              }
            : acc
        )
      );

      if (info.status === "expired" || info.isTokenExpired) {
        setError(
          `Token for "${account.accountName}" has expired. Please reconnect.`
        );
      } else {
        setMessage(
          `Token for "${account.accountName}" is valid (${info.status}).`
        );
      }
    } catch (err) {
      setError(err.message || "Failed to check account status.");
    } finally {
      setCheckingId(null);
    }
  };

  const handleDisconnect = async (account) => {
    const confirmed = window.confirm(
      `Are you sure you want to disconnect ${account.accountName}?`
    );
    if (!confirmed) return;

    try {
      setDisconnectingId(account._id);
      setError("");
      setMessage("");

      const response = await disconnectSocialAccount(account._id);
      if (!response?.success) {
        throw new Error(response?.message || "Unable to disconnect account.");
      }

      setMessage(`${account.accountName} disconnected.`);
      await fetchAccounts(true);
    } catch (err) {
      setError(err.message || "Failed to disconnect account.");
    } finally {
      setDisconnectingId(null);
    }
  };

  const formatDate = (date) => {
    if (!date) return "Not available";
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return "Not available";
    return parsedDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const AccountCard = ({ account }) => {
    const meta = platformMeta[account.platform?.toLowerCase()] || {
      label: account.platform || "Unknown Platform",
      Icon: Globe2,
      badgeCls: "bg-[#1B2637] text-[#A2AEC2] border-[#252B3A]",
    };

    const isChecking = checkingId === account._id;
    const isDisconnecting = disconnectingId === account._id;

    return (
      <div className="rounded-xl border border-[#252B3A] bg-[#111722] p-5 transition hover:border-white/30">
        {/* Card Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${meta.badgeCls}`}
            >
              <meta.Icon size={23} />
            </div>

            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold text-white">
                {account.accountName || "Unnamed Account"}
              </h3>
              <p className="mt-0.5 text-xs text-[#8491A8]">{meta.label}</p>
            </div>
          </div>

          <span
            className={`shrink-0 rounded-full border px-2.5 py-1 text-xs capitalize ${
              statusStyles[account.status] || statusStyles.disconnected
            }`}
          >
            {account.status || "Unknown"}
          </span>
        </div>

        {/* Account Details */}
        <div className="mt-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-[#8491A8]">Account ID</span>
            <span className="max-w-[60%] truncate text-sm text-[#A2AEC2]">
              {account.externalAccountId || "Not available"}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-[#8491A8]">Account Type</span>
            <span
              className={`rounded-md px-2.5 py-1 text-xs ${
                account.isSimulated
                  ? "bg-amber-500/10 text-amber-400"
                  : "bg-blue-500/10 text-blue-400"
              }`}
            >
              {account.isSimulated ? "Simulated" : "Real Account"}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-[#8491A8]">Token Expires</span>
            <span className="text-sm text-[#A2AEC2]">
              {formatDate(account.tokenExpiresAt)}
            </span>
          </div>
        </div>

        {/* Card Footer */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#252B3A] pt-4">
          <div className="flex items-center gap-2 text-xs text-[#8491A8]">
            {account.status === "connected" ? (
              <>
                <CheckCircle2 size={14} className="text-emerald-400" />
                Account connected
              </>
            ) : account.status === "expired" ? (
              <>
                <AlertCircle size={14} className="text-red-400" />
                Token expired
              </>
            ) : (
              <>
                <XCircle size={14} className="text-gray-400" />
                Not connected
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {account.status === "connected" ? (
              <>
                <button
                  type="button"
                  onClick={() => handleCheckStatus(account)}
                  disabled={isChecking || isDisconnecting}
                  className="flex items-center gap-1.5 rounded-lg border border-[#252B3A] bg-[#0B0F17] px-3 py-2 text-xs font-medium text-[#A2AEC2] transition hover:border-[#3B82F6]/50 hover:text-white disabled:opacity-50"
                >
                  {isChecking ? (
                    <RefreshCw size={13} className="animate-spin" />
                  ) : (
                    <ShieldCheck size={14} />
                  )}
                  {isChecking ? "Checking..." : "Check Status"}
                </button>

                <button
                  type="button"
                  onClick={() => handleDisconnect(account)}
                  disabled={isDisconnecting || isChecking}
                  className="flex items-center gap-1.5 rounded-lg border border-red-500/20 px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Unplug size={14} />
                  {isDisconnecting ? "Disconnecting..." : "Disconnect"}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() =>
                  navigate("/dashboard/social-accounts/connect", {
                    state: { account },
                  })
                }
                className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-[#090A0E] transition hover:bg-neutral-200"
              >
                <RotateCcw size={13} />
                Reconnect
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-w-0 text-white">
      {/* Page Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold">Social Accounts</h1>
          <p className="mt-2 text-sm text-[#8491A8]">
            Manage and monitor your connected social media accounts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fetchAccounts(true)}
            disabled={refreshing || loading}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#252B3A] bg-[#111722] px-4 py-2.5 text-sm font-medium text-[#A2AEC2] transition hover:border-white/30 hover:text-white disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>

          <button
            type="button"
            onClick={() => navigate("/dashboard/social-accounts/connect")}
            className="flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#090A0E] transition hover:bg-neutral-200"
          >
            <Plus size={16} />
            Connect Account
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#252B3A] bg-[#111722] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#8491A8]">Total Accounts</p>
            <Users size={19} className="text-blue-400" />
          </div>
          <h2 className="mt-3 text-2xl font-bold">
            {loading ? "—" : accounts.length}
          </h2>
        </div>

        <div className="rounded-xl border border-[#252B3A] bg-[#111722] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#8491A8]">Connected</p>
            <CheckCircle2 size={19} className="text-emerald-400" />
          </div>
          <h2 className="mt-3 text-2xl font-bold">
            {loading ? "—" : connectedCount}
          </h2>
        </div>

        <div className="rounded-xl border border-[#252B3A] bg-[#111722] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#8491A8]">Disconnected</p>
            <XCircle size={19} className="text-gray-400" />
          </div>
          <h2 className="mt-3 text-2xl font-bold">
            {loading ? "—" : disconnectedCount}
          </h2>
        </div>

        <div className="rounded-xl border border-[#252B3A] bg-[#111722] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#8491A8]">Expired Tokens</p>
            <Clock size={19} className="text-red-400" />
          </div>
          <h2 className="mt-3 text-2xl font-bold">
            {loading ? "—" : expiredCount}
          </h2>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="mt-7 mb-7 flex flex-col gap-3 rounded-2xl border border-[#252B3A] bg-[#11141D] p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {filters.map((filter) => (
            <button
              key={filter}
              onClick={() => setActiveFilter(filter)}
              className={`rounded-lg px-3 py-2 text-xs font-medium transition ${
                activeFilter === filter
                  ? "bg-white text-[#090A0E]"
                  : "bg-[#191E2B] text-[#A2AEC2] hover:bg-[#252B3A] hover:text-white"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            size={16}
            className="absolute top-1/2 left-3 -translate-y-1/2 text-[#8491A8]"
          />
          <input
            type="text"
            placeholder="Search accounts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-[#252B3A] bg-[#191E2B] py-2.5 pr-3 pl-9 text-sm text-white outline-none placeholder:text-[#8491A8] focus:border-[#47536B]"
          />
        </div>
      </div>

      {/* Success Banner */}
      {message && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-400">
          <span className="flex items-center gap-2">
            <CheckCircle2 size={17} />
            {message}
          </span>
          <button
            type="button"
            onClick={() => setMessage("")}
            className="text-emerald-400/80 hover:text-emerald-300"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          <span>{error}</span>
          <button
            onClick={() => fetchAccounts()}
            className="shrink-0 font-medium underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="h-56 animate-pulse rounded-xl border border-[#252B3A] bg-[#111722]"
            />
          ))}
        </div>
      ) : filteredAccounts.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {filteredAccounts.map((account) => (
            <AccountCard key={account._id} account={account} />
          ))}
        </div>
      ) : (
        /* Empty State */
        <div className="rounded-xl border border-[#252B3A] bg-[#111722] px-5 py-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#1B2637]">
            <Globe2 size={25} className="text-[#8491A8]" />
          </div>

          <h3 className="mt-4 text-base font-semibold text-white">
            {accounts.length === 0
              ? "No social accounts connected"
              : "No matching accounts found"}
          </h3>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#8491A8]">
            {accounts.length === 0
              ? "Connect a real Instagram/Facebook account or add a simulated test account to start publishing."
              : "Try changing the selected filter or search for another account."}
          </p>

          {accounts.length === 0 ? (
            <button
              type="button"
              onClick={() => navigate("/dashboard/social-accounts/connect")}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#090A0E] transition hover:bg-neutral-200"
            >
              <Plus size={16} />
              Connect Your First Account
            </button>
          ) : (
            <button
              onClick={() => {
                setActiveFilter("All Accounts");
                setSearch("");
              }}
              className="mt-5 rounded-lg bg-[#1B2637] px-4 py-2 text-sm text-white transition hover:bg-[#252B3A]"
            >
              Clear filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}