import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  CalendarClock,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Eye,
  X,
  Clock,
  FileText,
  Send,
} from "lucide-react";

import { getPosts } from "../../services/postService";
import PostLifecycleActions from "../../components/post/PostLifecycleActions";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const statusStyles = {
  approved: {
    badge: "bg-emerald-500/15 text-emerald-400",
    pill: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  },
  scheduled: {
    badge: "bg-purple-500/15 text-purple-300",
    pill: "border-purple-500/30 bg-purple-500/15 text-purple-200 hover:bg-purple-500/25",
  },
  publishing: {
    badge: "bg-blue-500/15 text-blue-400",
    pill: "border-blue-500/30 bg-blue-500/10 text-blue-300",
  },
  published: {
    badge: "bg-blue-500/15 text-blue-300",
    pill: "border-blue-500/30 bg-blue-500/15 text-blue-200 hover:bg-blue-500/25",
  },
  failed: {
    badge: "bg-red-500/15 text-red-400",
    pill: "border-red-500/30 bg-red-500/15 text-red-200 hover:bg-red-500/25",
  },
  cancelled: {
    badge: "bg-gray-500/15 text-gray-400",
    pill: "border-gray-500/30 bg-gray-500/10 text-gray-400",
  },
};

// Dots shown instead of post titles on phones
const statusDots = {
  scheduled: "bg-purple-400",
  published: "bg-blue-400",
  failed: "bg-red-400",
};

// Local YYYY-MM-DD key so posts always appear on the user's local calendar day
const toLocalDateKey = (dateInput) => {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const getCalendarDate = (post) => {
  if (post.status === "scheduled" && post.scheduledFor) return post.scheduledFor;
  if (post.status === "published" && post.publishedAt) return post.publishedAt;
  if (post.status === "failed") return post.scheduledFor || post.updatedAt;
  return null;
};

const getCampaignName = (campaign) => {
  if (!campaign) return "No campaign";
  if (typeof campaign === "string") return campaign;
  return campaign.name || campaign.title || "Untitled Campaign";
};

const getAccountName = (account) => {
  if (!account) return "Not specified";
  if (typeof account === "string") return account;
  return account.accountName || account.username || "Unnamed Account";
};

const getPlatformName = (post) => {
  const p =
    typeof post?.account === "object" ? post.account?.platform : post?.platform;
  return p ? p.charAt(0).toUpperCase() + p.slice(1) : "Unknown";
};

const formatTime = (dateInput) => {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
};

const formatDateTime = (dateInput) => {
  if (!dateInput) return "Not available";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "Not available";
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function ContentCalendar() {
  const navigate = useNavigate();

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Active month view
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  // Filters & selection
  const [platformFilter, setPlatformFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedPostId, setSelectedPostId] = useState(null);

  const [selectedDayKey, setSelectedDayKey] = useState(null); // used on phones
  const inspectorRef = useRef(null);

  // Below the xl breakpoint the details sit under the calendar, so bring them into view.
  useEffect(() => {
    if (selectedPostId && window.innerWidth < 1280) {
      inspectorRef.current?.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
    }
  }, [selectedPostId]);

  const fetchPosts = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError("");

      const res = await getPosts();
      if (!res?.success) {
        throw new Error(res?.message || "Failed to load posts.");
      }
      setPosts(res.data || []);
    } catch (err) {
      setError(err.message || "Unable to fetch calendar posts.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const handlePostUpdated = (updatedPost) => {
    setPosts((prev) =>
      prev.map((p) => (p._id === updatedPost._id ? updatedPost : p))
    );
  };

  // Filtered posts (by platform & status for the calendar grid)
  const calendarPosts = useMemo(() => {
    return posts.filter((post) => {
      const dateVal = getCalendarDate(post);
      if (!dateVal) return false;
      if (statusFilter !== "all" && post.status !== statusFilter) return false;
      const postPlatform =
        typeof post.account === "object"
          ? post.account?.platform
          : post.platform;
      if (platformFilter !== "all" && postPlatform !== platformFilter) {
        return false;
      }
      return true;
    });
  }, [posts, platformFilter, statusFilter]);

  // Map YYYY-MM-DD -> array of posts sorted chronologically
  const postsByDay = useMemo(() => {
    const map = {};
    calendarPosts.forEach((post) => {
      const key = toLocalDateKey(getCalendarDate(post));
      if (!key) return;
      if (!map[key]) map[key] = [];
      map[key].push(post);
    });
    Object.values(map).forEach((list) =>
      list.sort(
        (a, b) =>
          new Date(getCalendarDate(a)).getTime() -
          new Date(getCalendarDate(b)).getTime()
      )
    );
    return map;
  }, [calendarPosts]);

  // Ready-to-schedule queue (approved & failed posts)
  const readyToSchedule = useMemo(() => {
    return posts.filter((post) => {
      if (!["approved", "failed"].includes(post.status)) return false;
      const postPlatform =
        typeof post.account === "object"
          ? post.account?.platform
          : post.platform;
      return platformFilter === "all" || postPlatform === platformFilter;
    });
  }, [posts, platformFilter]);

  const selectedPost = useMemo(
    () => posts.find((p) => p._id === selectedPostId) || null,
    [posts, selectedPostId]
  );

  // Build 42-cell (6 week) calendar grid
  const calendarCells = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    const todayKey = toLocalDateKey(new Date());

    const cells = [];

    // Previous month padding
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const d = new Date(year, month - 1, daysInPrevMonth - i);
      cells.push({
        date: d,
        key: toLocalDateKey(d),
        inCurrentMonth: false,
        isToday: toLocalDateKey(d) === todayKey,
      });
    }

    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      const key = toLocalDateKey(d);
      cells.push({
        date: d,
        key,
        inCurrentMonth: true,
        isToday: key === todayKey,
      });
    }

    // Next month padding to complete 6 rows
    const remaining = 42 - cells.length;
    for (let day = 1; day <= remaining; day++) {
      const d = new Date(year, month + 1, day);
      cells.push({
        date: d,
        key: toLocalDateKey(d),
        inCurrentMonth: false,
        isToday: toLocalDateKey(d) === todayKey,
      });
    }

    return cells;
  }, [currentMonth]);

  const selectedDayPosts = postsByDay[selectedDayKey] || [];

  const monthLabel = currentMonth.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const stats = [
    {
      label: "Scheduled",
      value: posts.filter((p) => p.status === "scheduled").length,
      color: "text-purple-400",
      icon: CalendarClock,
    },
    {
      label: "Published",
      value: posts.filter((p) => p.status === "published").length,
      color: "text-blue-400",
      icon: Send,
    },
    {
      label: "Ready to Schedule",
      value: posts.filter((p) => p.status === "approved").length,
      color: "text-emerald-400",
      icon: CheckCircle,
    },
    {
      label: "Failed",
      value: posts.filter((p) => p.status === "failed").length,
      color: "text-red-400",
      icon: AlertCircle,
    },
  ];

  const goPrevMonth = () => {
    setSelectedDayKey(null);
    setCurrentMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
    );
  };
  const goNextMonth = () => {
    setSelectedDayKey(null);
    setCurrentMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
    );
  };
  const goToday = () => {
    setSelectedDayKey(null);
    const now = new Date();
    setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-white sm:text-2xl">Content Calendar</h1>
          <p className="mt-1 text-sm text-[#8491A8]">
            Schedule, reschedule, publish, and track your approved social posts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchPosts(true)}
          disabled={refreshing || loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#252B3A] bg-[#111722] px-4 py-2.5 text-sm font-medium text-[#A2AEC2] transition hover:border-white/30 hover:text-white disabled:opacity-50"
        >
          <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* Feedback Banners */}
      {message && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4">
          <div className="flex items-center gap-2 text-sm text-emerald-400">
            <CheckCircle size={17} />
            {message}
          </div>
          <button
            type="button"
            onClick={() => setMessage("")}
            className="text-emerald-400/80 hover:text-emerald-300"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4">
          <div className="flex items-center gap-2 text-sm text-red-400">
            <AlertCircle size={17} />
            {error}
          </div>
          <button
            type="button"
            onClick={() => setError("")}
            className="text-red-400/80 hover:text-red-300"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className="min-w-0 rounded-xl border border-[#252B3A] bg-[#111722] p-3 sm:p-4"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs text-[#8491A8]">{s.label}</p>
                <Icon size={17} className={s.color} />
              </div>
              <p className={`mt-2 text-2xl font-bold ${s.color}`}>
                {loading ? "—" : String(s.value).padStart(2, "0")}
              </p>
            </div>
          );
        })}
      </div>

      {/* Main Layout: Calendar (8 cols) + Ready-to-Schedule Queue (4 cols) */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-12">
        {/* Calendar Card */}
        <section className="min-w-0 overflow-hidden rounded-xl border border-[#252B3A] bg-[#111722] xl:col-span-8">
          {/* Calendar Toolbar */}
          <div className="flex flex-col gap-3 border-b border-[#252B3A] p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-1 sm:gap-2">
              <button
                type="button"
                onClick={goPrevMonth}
                className="rounded-lg border border-[#252B3A] bg-[#0B0F17] p-2 text-[#A2AEC2] transition hover:text-white"
                title="Previous month"
              >
                <ChevronLeft size={16} />
              </button>
              <h2 className="min-w-0 flex-1 text-center text-sm sm:min-w-[160px] sm:flex-none sm:text-base font-semibold text-white">
                {monthLabel}
              </h2>
              <button
                type="button"
                onClick={goNextMonth}
                className="rounded-lg border border-[#252B3A] bg-[#0B0F17] p-2 text-[#A2AEC2] transition hover:text-white"
                title="Next month"
              >
                <ChevronRight size={16} />
              </button>
              <button
                type="button"
                onClick={goToday}
                className="ml-1 rounded-lg border border-[#252B3A] bg-[#0B0F17] px-3 py-1.5 text-xs font-medium text-[#A2AEC2] transition hover:text-white"
              >
                Today
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-[#252B3A] bg-[#0B0F17] px-3 py-2 text-xs text-white focus:border-[#3B82F6]/60 focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="scheduled">Scheduled</option>
                <option value="published">Published</option>
                <option value="failed">Failed</option>
              </select>

              <select
                value={platformFilter}
                onChange={(e) => setPlatformFilter(e.target.value)}
                className="rounded-lg border border-[#252B3A] bg-[#0B0F17] px-3 py-2 text-xs text-white focus:border-[#3B82F6]/60 focus:outline-none"
              >
                <option value="all">All Platforms</option>
                <option value="instagram">Instagram</option>
                <option value="facebook">Facebook</option>
                <option value="linkedin">LinkedIn</option>
              </select>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 border-b border-[#252B3A] bg-[#0B0F17]">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="py-2.5 text-center text-[11px] sm:px-2 sm:text-xs font-semibold text-[#71809A]"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Grid */}
          {loading ? (
            <div className="h-80 sm:h-[480px] animate-pulse bg-[#111722]" />
          ) : (
            <div className="grid grid-cols-7">
              {calendarCells.map((cell) => {
                const dayPosts = postsByDay[cell.key] || [];
                return (
                  <div
                    key={cell.key}
                    className={`relative min-h-[52px] min-w-0 border-b border-r border-[#252B3A]/70 p-0.5 transition sm:min-h-[104px] sm:p-1.5 ${
                      cell.inCurrentMonth ? "bg-[#111722]" : "bg-[#0B0F17]/60"
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-center sm:justify-start sm:px-1">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                          cell.isToday
                            ? "bg-white font-bold text-[#090A0E]"
                            : cell.inCurrentMonth
                              ? "text-[#A2AEC2]"
                              : "text-[#71809A]/50"
                        }`}
                      >
                        {cell.date.getDate()}
                      </span>
                    </div>

                    {/* Phones: dots, and the whole cell opens that day's list */}
                    {dayPosts.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedDayKey(cell.key)}
                        aria-label={`${dayPosts.length} post(s) on ${cell.date.toDateString()}`}
                        className={`absolute inset-0 flex items-end justify-center gap-0.5 pb-1.5 sm:hidden ${
                          selectedDayKey === cell.key ? "ring-1 ring-inset ring-white" : ""
                        }`}
                      >
                        {dayPosts.slice(0, 3).map((post) => (
                          <span
                            key={post._id}
                            className={`h-1.5 w-1.5 rounded-full ${statusDots[post.status] || "bg-gray-400"}`}
                          />
                        ))}
                        {dayPosts.length > 3 && <span className="text-[9px] leading-none text-[#A2AEC2]">+</span>}
                      </button>
                    )}

                    <div className="hidden space-y-1 sm:block">
                      {dayPosts.slice(0, 3).map((post) => {
                        const style =
                          statusStyles[post.status] || statusStyles.scheduled;
                        const isSelected = selectedPostId === post._id;
                        return (
                          <button
                            key={post._id}
                            type="button"
                            onClick={() => setSelectedPostId(post._id)}
                            className={`block w-full truncate rounded-md border px-1.5 py-1 text-left text-[11px] font-medium transition ${
                              style.pill
                            } ${isSelected ? "ring-1 ring-white" : ""}`}
                            title={`${getCampaignName(post.campaign)} — ${getPlatformName(post)} (${post.status})`}
                          >
                            <span className="mr-1 opacity-75">
                              {formatTime(getCalendarDate(post))}
                              <br/>
                            </span>
                            {getCampaignName(post.campaign)}
                          </button>
                        );
                      })}
                      {dayPosts.length > 3 && (
                        <button
                          type="button"
                          onClick={() => setSelectedPostId(dayPosts[3]._id)}
                          className="w-full px-1 text-left text-[10px] text-[#8491A8] hover:text-white"
                        >
                          +{dayPosts.length - 3} more
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Phones: posts of the tapped day */}
          {!loading && (
            <div className="space-y-2 p-3 sm:hidden">
              {selectedDayPosts.length === 0 ? (
                <p className="text-center text-xs text-[#8491A8]">Tap a day with a dot to see its posts.</p>
              ) : (
                selectedDayPosts.map((post) => (
                  <button
                    key={post._id}
                    type="button"
                    onClick={() => setSelectedPostId(post._id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left text-xs ${
                      (statusStyles[post.status] || statusStyles.scheduled).pill
                    } ${selectedPostId === post._id ? "ring-1 ring-white" : ""}`}
                  >
                    <span className="min-w-0 truncate">
                      {getCampaignName(post.campaign)} · {getPlatformName(post)}
                    </span>
                    <span className="shrink-0">{formatTime(getCalendarDate(post))}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </section>

        {/* Right Sidebar: Selected Post Inspector + Ready to Schedule Queue */}
        <div className="grid min-w-0 grid-cols-1 content-start items-start gap-4 sm:gap-6 md:grid-cols-2 xl:col-span-4 xl:grid-cols-1">
          {/* Selected Calendar Post Details */}
          {selectedPost && (
            <section
              ref={inspectorRef}
              className="min-w-0 space-y-4 rounded-xl border border-[#3B82F6]/40 bg-[#111722] p-4 sm:p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="truncate text-base font-bold text-white">
                    {getCampaignName(selectedPost.campaign)}
                  </h3>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[#1B2637] px-2 py-0.5 text-[11px] capitalize text-[#A2AEC2]">
                      {getPlatformName(selectedPost)}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                        statusStyles[selectedPost.status]?.badge ||
                        "bg-[#1B2637] text-[#A2AEC2]"
                      }`}
                    >
                      {selectedPost.status}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPostId(null)}
                  className="rounded-lg p-1 text-[#8491A8] hover:bg-[#252B3A] hover:text-white"
                >
                  <X size={16} />
                </button>
              </div>

              {selectedPost.imageRefs?.length > 0 && (
                <img
                  src={selectedPost.imageRefs[0]}
                  alt="Post preview"
                  className="h-36 w-full rounded-lg border border-[#252B3A] object-cover"
                />
              )}

              <p className="line-clamp-4 whitespace-pre-wrap break-words text-xs leading-relaxed text-[#A2AEC2]">
                {selectedPost.text}
              </p>

              <div className="space-y-1.5 border-t border-[#252B3A] pt-3 text-xs">
                <p className="flex flex-wrap items-center justify-between gap-x-3 text-[#8491A8]">
                  <span>Account</span>
                  <span className="text-[#E2E8F0]">
                    {getAccountName(selectedPost.account)}
                  </span>
                </p>
                {getCalendarDate(selectedPost) && (
                  <p className="flex flex-wrap items-center justify-between gap-x-3 text-[#8491A8]">
                    <span className="inline-flex items-center gap-1">
                      <Clock size={12} />
                      {selectedPost.status === "published"
                        ? "Published"
                        : "Scheduled"}
                    </span>
                    <span className="text-[#E2E8F0]">
                      {formatDateTime(getCalendarDate(selectedPost))}
                    </span>
                  </p>
                )}
              </div>

              {selectedPost.errorMessage && (
                <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-2.5 text-xs text-red-300">
                  {selectedPost.errorMessage}
                </div>
              )}

              <div className="space-y-2 border-t border-[#252B3A] pt-3">
                <PostLifecycleActions
                  post={selectedPost}
                  onUpdated={handlePostUpdated}
                  onSuccess={(msg) => setMessage(msg)}
                  onError={(msg) => setError(msg)}
                />
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/dashboard/approvals/${selectedPost._id}`)
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-white transition hover:text-[#A2AEC2]"
                >
                  <Eye size={14} />
                  Open Full Details
                </button>
              </div>
            </section>
          )}

          {/* Ready to Schedule Queue (Approved & Failed) */}
          <section className={`min-w-0 space-y-4 rounded-xl border border-[#252B3A] bg-[#111722] p-4 sm:p-5 ${selectedPost ? "" : "md:col-span-2 xl:col-span-1"}`}>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">
                Ready to Schedule
              </h2>
              <span className="rounded-full bg-[#1B2637] px-2.5 py-0.5 text-xs text-[#A2AEC2]">
                {readyToSchedule.length}
              </span>
            </div>

            {readyToSchedule.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#252B3A] bg-[#0B0F17] p-6 text-center">
                <FileText size={24} className="mx-auto text-[#71809A]" />
                <p className="mt-2 text-xs text-[#8491A8]">
                  No approved or failed posts waiting to be scheduled.
                </p>
              </div>
            ) : (
              <div className="max-h-[460px] space-y-3 overflow-y-auto pr-1">
                {readyToSchedule.map((post) => (
                  <div
                    key={post._id}
                    className="space-y-3 rounded-lg border border-[#252B3A] bg-[#0B0F17] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">
                          {getCampaignName(post.campaign)}
                        </p>
                        <p className="mt-0.5 text-xs text-[#8491A8]">
                          {getPlatformName(post)} ·{" "}
                          {getAccountName(post.account)}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${
                          statusStyles[post.status]?.badge ||
                          "bg-[#1B2637] text-[#A2AEC2]"
                        }`}
                      >
                        {post.status}
                      </span>
                    </div>

                    <p className="line-clamp-2 text-xs text-[#A2AEC2]">
                      {post.text}
                    </p>

                    <PostLifecycleActions
                      post={post}
                      onUpdated={handlePostUpdated}
                      onSuccess={(msg) => setMessage(msg)}
                      onError={(msg) => setError(msg)}
                    />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}