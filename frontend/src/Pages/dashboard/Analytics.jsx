
// export default function Analytics() {
//     return(
//         <div className="flex min-h-screen bg-[#090A0E]">
//       {/* <Sidebar /> */}

//       <main className="min-w-0 flex-1 p-8 text-white">
//         <h1 className="text-2xl font-bold">
//             Marketing Analytics 
//         </h1>

//         <p className="mt-2 text-sm text-[#8491A8]">
//           Aggregated performance from official social media platform APIs.
//         </p>
//       </main>
//     </div>
//     )

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getPosts,
  getSocialAccounts,
  syncPostMetrics,
} from "../../services/socialService";

const PLATFORM_NAMES = { facebook: "Facebook", instagram: "Instagram", linkedin: "LinkedIn" };
const PLATFORMS = Object.keys(PLATFORM_NAMES);
const STATUSES = ["draft", "approved", "scheduled", "publishing", "published", "failed", "cancelled"];
const STATUS_DOT = {
  draft: "bg-slate-400",
  approved: "bg-sky-400",
  scheduled: "bg-violet-400",
  publishing: "bg-amber-400",
  published: "bg-emerald-400",
  failed: "bg-red-400",
  cancelled: "bg-slate-600",
};
const RANGES = [
  { value: "all", label: "All time" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
];
const PAGE_SIZE = 10;

const card = "rounded-xl border border-[#252B3A] bg-[#111722]";
const control =
  "min-w-0 rounded-lg border border-[#252B3A] bg-[#111722] px-3 py-2 text-sm text-white focus:border-[#3987E5] focus:outline-none";
const button = `${control} hover:bg-[#1A2232] disabled:cursor-not-allowed disabled:opacity-40`;
const muted = "text-xs text-[#8491A8]";
// Table rows are stacked cards on phones and normal rows from md up.
const row = "grid gap-3 border-t border-[#252B3A] p-3 first:border-t-0 md:table-row md:p-0 md:first:border-t";
const numberCell = "tabular-nums md:p-3 md:text-right";
const cellLabel = "block text-xs text-[#8491A8] md:hidden";

const formatNumber = (n) => Number(n).toLocaleString("en-IN", { maximumFractionDigits: 1 });
const showNumber = (n) => (n === null ? "—" : formatNumber(n));
const formatDate = (d) =>
  d ? new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—";
const postDate = (p) => p.publishedAt || p.scheduledFor || p.createdAt;

// LinkedIn metrics are only available for test accounts.
const canHaveMetrics = (p) => p.status === "published" && (p.isSimulated || p.platform !== "linkedin");
const isSynced = (p) => canHaveMetrics(p) && Boolean(p.metrics?.fetchedAt);

// null means "no data", which is different from a real zero.
const metricValue = (p, key) => {
  if (!isSynced(p)) return null;
  if (key === "engagement") return (p.metrics.likes || 0) + (p.metrics.comments || 0);
  // The backend never fetches reach or clicks for real accounts.
  if (!p.isSimulated && (key === "reach" || key === "clicks")) return null;
  return p.metrics[key] || 0;
};

// Why a post cannot be synced ("" means it can).
function syncBlocker(p) {
  if (p.status !== "published") return "Only published posts can be synced";
  if (p.account.status !== "connected") return "Social account is not connected";
  if (p.isSimulated) return "";
  if (p.platform === "linkedin") return "LinkedIn metrics are not supported";
  if (!p.externalPostId) return "No external post ID";
  return "";
}

function summarize(posts) {
  const published = posts.filter((p) => p.status === "published");
  const synced = published.filter(isSynced);
  const failed = posts.filter((p) => p.status === "failed").length;
  const sum = (key) => {
    const values = synced.map((p) => metricValue(p, key)).filter((v) => v !== null);
    return values.length ? values.reduce((t, v) => t + v, 0) : null;
  };
  // Engagement rate uses only posts that have a reach figure.
  const withReach = synced.filter((p) => metricValue(p, "reach") > 0);
  const reachForRate = withReach.reduce((t, p) => t + metricValue(p, "reach"), 0);
  const actions = withReach.reduce(
    (t, p) => t + metricValue(p, "engagement") + metricValue(p, "clicks"),
    0
  );
  const engagement = sum("engagement");
  const attempts = published.length + failed;

  return {
    posts: posts.length,
    published: published.length,
    synced: synced.length,
    syncableTotal: published.filter(canHaveMetrics).length,
    reach: sum("reach"),
    clicks: sum("clicks"),
    engagementRate: reachForRate ? (actions / reachForRate) * 100 : null,
    likes: sum("likes"),
    comments: sum("comments"),
    engagement,
    average: synced.length ? engagement / synced.length : null,
    successRate: attempts ? (published.length / attempts) * 100 : null,
  };
}

function downloadCsv(posts) {
  const cell = (value) => {
    let text = String(value ?? "");
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`; // block spreadsheet formula injection
    return `"${text.replace(/"/g, '""')}"`;
  };
  const rows = [
    ["Campaign", "Platform", "Account", "Status", "Date", "Text", "Reach", "Likes", "Comments", "Clicks", "Last synced", "Test account"],
    ...posts.map((p) => [
      p.campaign?.name,
      p.platform,
      p.account.accountName,
      p.status,
      postDate(p),
      p.text,
      metricValue(p, "reach"),
      metricValue(p, "likes"),
      metricValue(p, "comments"),
      metricValue(p, "clicks"),
      isSynced(p) ? p.metrics.fetchedAt : "",
      p.isSimulated ? "yes" : "no",
    ]),
  ];
  const csv = "\uFEFF" + rows.map((row) => row.map(cell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `analytics-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

async function fetchAll() {
  const [posts, accounts] = await Promise.all([
    getPosts(),
    getSocialAccounts(),
  ]);
  // GET /api/posts does not say whether an account is a test one, so check the accounts list.
  // Posts whose account cannot be found are left out.
  const testFlag = new Map(accounts.map((a) => [a._id, Boolean(a.isSimulated)]));
  return {
    posts: posts
      .filter((p) => testFlag.has(p.account?._id))
      .map((p) => ({ ...p, isSimulated: testFlag.get(p.account._id) })),
    loadedAt: new Date(),
  };
}

const Stat = ({ label, value, hint }) => (
  <div className={`${card} min-w-0 p-3 sm:p-5`}>
    <p className={muted}>{label}</p>
    <p className="mt-2 break-words text-xl font-bold tabular-nums sm:text-2xl">{value}</p>
    {hint && <p className={`mt-1 ${muted}`}>{hint}</p>}
  </div>
);

const Bar = ({ label, value, max, display, dot }) => (
  <div className="grid grid-cols-[80px_1fr_64px] items-center gap-2 text-xs sm:grid-cols-[96px_1fr_96px] sm:gap-3 sm:text-sm" title={`${label}: ${display}`}>
    <span className="flex items-center gap-2 capitalize">
      {dot && <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} />}
      {label}
    </span>
    <span className="h-3">
      <span
        className="block h-3 rounded-r bg-[#3987E5] transition-all duration-500"
        style={{ width: `${max ? (value / max) * 100 : 0}%`, minWidth: value ? 4 : 0 }}
      />
    </span>
    <span className="text-right tabular-nums">{display}</span>
  </div>
);

const Panel = ({ title, note, children }) => (
  <section className={`${card} min-w-0 p-4 sm:p-5`}>
    <h2 className="text-lg font-semibold">{title}</h2>
    {note && <p className={`mt-1 ${muted}`}>{note}</p>}
    <div className="mt-4 grid gap-3">{children}</div>
  </section>
);

const Empty = ({ children }) => <p className="text-sm text-[#8491A8]">{children}</p>;

export default function Analytics() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [syncingId, setSyncingId] = useState(null);
  const [bulk, setBulk] = useState(null); // { done, total } while "Sync all" runs

  const [campaignId, setCampaignId] = useState("all");
  const [platform, setPlatform] = useState("all");
  const [range, setRange] = useState("all");
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("date");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [includeTest, setIncludeTest] = useState(true);

  const load = useCallback(
    () =>
      fetchAll()
        .then((result) => {
          setData(result);
          setError("");
        })
        .catch((err) => setError(err.message || "Failed to load analytics."))
        .finally(() => setRefreshing(false)),
    []
  );

  useEffect(() => {
    load();
  }, [load]);

  const refresh = () => {
    setRefreshing(true);
    setNotice("");
    load();
  };

  const posts = useMemo(
    () => (data ? data.posts.filter((p) => includeTest || !p.isSimulated) : []),
    [data, includeTest]
  );

  const campaigns = useMemo(() => {
    const map = new Map();
    posts.forEach((p) => p.campaign && map.set(p.campaign._id, p.campaign.name));
    return [...map].sort((a, b) => a[1].localeCompare(b[1]));
  }, [posts]);

  const filtered = useMemo(() => {
    if (!data) return [];
    const now = data.loadedAt.getTime();
    const since = range === "all" ? null : now - Number(range) * 86400000;
    return posts.filter((p) => {
      if (campaignId !== "all" && p.campaign?._id !== campaignId) return false;
      if (platform !== "all" && p.platform !== platform) return false;
      if (!since) return true;
      const time = new Date(postDate(p)).getTime();
      return time >= since && time <= now;
    });
  }, [data, posts, campaignId, platform, range]);

  const rows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return filtered
      .filter((p) => status === "all" || p.status === status)
      .filter((p) => !query || (p.text || "").toLowerCase().includes(query))
      .sort((a, b) =>
        sortBy === "date"
          ? new Date(postDate(b)) - new Date(postDate(a))
          : (metricValue(b, sortBy) ?? -1) - (metricValue(a, sortBy) ?? -1)
      );
  }, [filtered, status, search, sortBy]);

  const summary = summarize(filtered);
  const statusCounts = STATUSES.map((s) => [s, filtered.filter((p) => p.status === s).length]);
  const maxStatus = Math.max(0, ...statusCounts.map(([, n]) => n));

  const byPlatform = PLATFORMS.filter((name) => platform === "all" || platform === name).map((name) => ({
    name,
    ...summarize(filtered.filter((p) => p.platform === name)),
  }));
  const maxPlatform = Math.max(0, ...byPlatform.map((p) => p.engagement ?? 0));

  const byCampaign = campaigns
    .map(([id, name]) => ({ id, name, ...summarize(filtered.filter((p) => p.campaign?._id === id)) }))
    .filter((c) => c.posts > 0)
    .sort((a, b) => (b.engagement ?? -1) - (a.engagement ?? -1));

  const topPosts = filtered
    .filter(isSynced)
    .sort((a, b) => metricValue(b, "engagement") - metricValue(a, "engagement"))
    .slice(0, 5);

  // Engagement grouped by the month each post was published (latest six months with data).
  const months = new Map();
  filtered
    .filter(isSynced)
    .sort((a, b) => new Date(postDate(a)) - new Date(postDate(b)))
    .forEach((p) => {
      const key = new Date(postDate(p)).toLocaleDateString("en-IN", { month: "short", year: "numeric" });
      months.set(key, (months.get(key) || 0) + metricValue(p, "engagement"));
    });
  const byMonth = [...months].slice(-6);
  const maxMonth = Math.max(0, ...byMonth.map(([, n]) => n));

  const syncable = filtered.filter((p) => !syncBlocker(p));
  const busy = Boolean(bulk) || Boolean(syncingId);

  async function syncOne(post) {
    setSyncingId(post._id);
    try {
      const res = await syncPostMetrics(post._id);
      setData((prev) => ({
        ...prev,
        posts: prev.posts.map((p) => (p._id === post._id ? { ...p, metrics: res.data } : p)),
      }));
      return "";
    } catch (err) {
      return err.message || "Sync failed";
    } finally {
      setSyncingId(null);
    }
  }

  async function handleSync(post) {
    setNotice("");
    const failure = await syncOne(post);
    setNotice(failure ? `Sync failed: ${failure}` : "Metrics updated.");
  }

  // One at a time, to stay within the platform API rate limits.
  async function handleSyncAll() {
    setNotice("");
    const failures = [];
    for (let i = 0; i < syncable.length; i += 1) {
      setBulk({ done: i, total: syncable.length });
      const failure = await syncOne(syncable[i]);
      if (failure) failures.push(failure);
    }
    setBulk(null);
    setNotice(
      failures.length
        ? `Synced ${syncable.length - failures.length} of ${syncable.length}. First error: ${failures[0]}`
        : `Synced ${syncable.length} post(s).`
    );
  }

  const changeFilter = (setter) => (e) => {
    setter(e.target.value);
    setVisible(PAGE_SIZE);
  };

  return (
    <main className="min-w-0 flex-1 p-3 text-white">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">Analytics</h1>
          <p className="mt-2 text-sm text-[#8491A8]">Performance of your published posts. Test accounts show simulated numbers.</p>
        </div>
        {data && (
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <button className={button} onClick={refresh} disabled={refreshing || busy}>
              {refreshing ? "Refreshing…" : "Refresh"}
            </button>
            <button className={button} onClick={() => downloadCsv(rows)} disabled={!rows.length}>
              Export CSV
            </button>
            <button
              className="col-span-2 rounded-lg bg-[#2A6FDB] px-4 py-2 text-sm font-medium hover:bg-[#3987E5] disabled:cursor-not-allowed disabled:opacity-40"
              onClick={handleSyncAll}
              disabled={!syncable.length || busy || refreshing}
            >
              {bulk ? `Syncing ${bulk.done + 1}/${bulk.total}…` : `Sync all (${syncable.length})`}
            </button>
          </div>
        )}
      </header>

      {error && (
        <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 text-sm text-red-400">
          <span>{error}</span>
          <button className={button} onClick={refresh} disabled={refreshing}>Try again</button>
        </div>
      )}
      <p role="status" className="mt-3 min-h-5 text-sm text-[#B7C2D6]">{notice}</p>

      {!data && !error && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" aria-label="Loading analytics">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className={`${card} h-24 animate-pulse`} />
          ))}
        </div>
      )}

      {data && (
        <>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap">
            <select aria-label="Campaign" className={control} value={campaignId} onChange={changeFilter(setCampaignId)}>
              <option value="all">All campaigns</option>
              {campaigns.map(([id, name]) => (
                <option key={id} value={id}>{name}</option>
              ))}
            </select>
            <select aria-label="Platform" className={control} value={platform} onChange={changeFilter(setPlatform)}>
              <option value="all">All platforms</option>
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>{PLATFORM_NAMES[p]}</option>
              ))}
            </select>
            <select aria-label="Date range" className={control} value={range} onChange={changeFilter(setRange)}>
              {RANGES.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
            <label className="flex items-center gap-2 px-1 text-sm">
              <input
                type="checkbox"
                checked={includeTest}
                onChange={(e) => {
                  setIncludeTest(e.target.checked);
                  setCampaignId("all");
                  setVisible(PAGE_SIZE);
                }}
              />
              Include test accounts
            </label>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <Stat
              label="Publish success"
              value={summary.successRate === null ? "—" : `${summary.successRate.toFixed(0)}%`}
              hint="published ÷ (published + failed)"
            />
            <Stat label="Reach" value={showNumber(summary.reach)} />
            <Stat label="Likes" value={showNumber(summary.likes)} />
            <Stat label="Comments" value={showNumber(summary.comments)} />
            <Stat label="Clicks" value={showNumber(summary.clicks)} />
            <Stat
              label="Engagement rate"
              value={summary.engagementRate === null ? "—" : `${summary.engagementRate.toFixed(1)}%`}
              hint="(likes + comments + clicks) ÷ reach"
            />
            <Stat label="Average engagement" value={showNumber(summary.average)} hint="likes + comments per synced post" />
            <Stat
              label="Synced posts"
              value={`${summary.synced} / ${summary.syncableTotal}`}
              hint="of posts that can be synced"
            />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Panel title="Engagement by platform" note="Likes + comments">
              {byPlatform.map((p) => (
                <Bar
                  key={p.name}
                  label={PLATFORM_NAMES[p.name]}
                  value={p.engagement ?? 0}
                  max={maxPlatform}
                  display={p.name === "linkedin" && p.engagement === null ? "Not available" : showNumber(p.engagement)}
                />
              ))}
            </Panel>

            <Panel title="Post status">
              {statusCounts.map(([name, count]) => (
                <Bar key={name} label={name} value={count} max={maxStatus} display={formatNumber(count)} dot={STATUS_DOT[name]} />
              ))}
            </Panel>

            <Panel title="Engagement by publish month" note="Current totals of the posts published in each month">
              {byMonth.length === 0 && <Empty>No synced posts yet.</Empty>}
              {byMonth.map(([month, value]) => (
                <Bar key={month} label={month} value={value} max={maxMonth} display={formatNumber(value)} />
              ))}
            </Panel>

            
<Panel title="Top posts" note="Most likes + comments">
  {topPosts.length === 0 && (
    <Empty>No synced posts yet.</Empty>
  )}

  {topPosts.map((p) => (
    <div
      key={p._id}
      className="flex min-w-0 items-start gap-3 border-b border-[#252B3A] pb-3 last:border-0 last:pb-0"
    >
      {/* Post information */}
      <div className="min-w-0 flex-1">
        <p
          className="line-clamp-2 break-words text-sm leading-5 text-white [overflow-wrap:anywhere]"
          title={p.text}
        >
          {p.text}
        </p>

        <p
          className="mt-2 truncate text-xs text-[#8491A8]"
          title={`${PLATFORM_NAMES[p.platform]} · ${p.account.accountName}`}
        >
          {PLATFORM_NAMES[p.platform]} · {p.account.accountName}
        </p>
      </div>

      {/* Engagement count */}
      <div className="shrink-0 rounded-lg border border-[#293244] bg-[#0C111B] px-3 py-2 text-center">
        <p className="text-sm font-semibold tabular-nums text-white">
          {formatNumber(metricValue(p, "engagement"))}
        </p>
        <p className="mt-0.5 text-[10px] text-[#8491A8]">
          Engagement
        </p>
      </div>
    </div>
  ))}
</Panel>

          </div>

          {byCampaign.length > 0 && (
            <>
              <h2 className="mt-8 text-lg font-semibold">Campaign performance</h2>
              <div className={`${card} mt-3 md:overflow-x-auto`}>
                <table className="block w-full text-left text-sm md:table">
                  <thead className={`hidden md:table-header-group ${muted}`}>
                    <tr>
                      <th className="p-3 font-medium">Campaign</th>
                      {["Posts", "Published", "Likes", "Comments", "Average"].map((h) => (
                        <th key={h} className="p-3 text-right font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="block md:table-row-group">
                    {byCampaign.map((c) => (
                      <tr key={c.id} className={`${row} grid-cols-3`}>
                        <td className="col-span-3 break-words font-medium md:p-3 md:font-normal">{c.name}</td>
                        {[c.posts, c.published, c.likes, c.comments, c.average].map((v, i) => (
                          <td key={i} className={numberCell}>
                            <span className={cellLabel}>{["Posts", "Published", "Likes", "Comments", "Average"][i]}</span>
                            {showNumber(v)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Posts</h2>
            <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-3 lg:flex lg:w-auto">
              {/* <input aria-label="Search posts" className={control} placeholder="Search text…" value={search} onChange={changeFilter(setSearch)} /> */}
              <select aria-label="Status" className={`${control} capitalize`} value={status} onChange={changeFilter(setStatus)}>
                <option value="all">All statuses</option>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <select aria-label="Sort by" className={control} value={sortBy} onChange={changeFilter(setSortBy)}>
                <option value="date">Newest first</option>
                <option value="reach">Most reach</option>
                <option value="clicks">Most clicks</option>
                <option value="likes">Most likes</option>
                <option value="comments">Most comments</option>
                <option value="engagement">Most engagement</option>
              </select>
            </div>
          </div>

          {rows.length === 0 ? (
            <p className={`${card} mt-3 p-6 text-center text-sm text-[#8491A8]`}>
              {data.posts.length ? "No posts match these filters." : "No posts yet."}
            </p>
          ) : (
            <div className={`${card} mt-3 md:overflow-x-auto`}>
              <table className="block w-full text-left text-sm md:table">
                <thead className={`hidden md:table-header-group ${muted}`}>
                  <tr>
                    <th className="p-3 font-medium">Post</th>
                    <th className="p-3 font-medium">Status</th>
                    <th className="p-3 text-right font-medium">Reach</th>
                    <th className="p-3 text-right font-medium">Likes</th>
                    <th className="p-3 text-right font-medium">Comments</th>
                    <th className="p-3 text-right font-medium">Clicks</th>
                    <th className="p-3" />
                  </tr>
                </thead>
                <tbody className="block md:table-row-group">
                  {rows.slice(0, visible).map((p) => {
                    const blocker = syncBlocker(p);
                    return (
                      <tr key={p._id} className={`${row} grid-cols-4 align-top`}>
                        <td className="col-span-4 min-w-0 md:max-w-xs md:p-3">
                          <p className="line-clamp-3 break-words md:line-clamp-1" title={p.text}>{p.text}</p>
                          <p className={`mt-1 ${muted}`}>
                            {PLATFORM_NAMES[p.platform] || p.platform} · {p.account.accountName}
                            {p.campaign?.name && ` · ${p.campaign.name}`}
                            {p.isSimulated && " · test"}
                          </p>
                          <p className={muted}>{formatDate(postDate(p))}</p>
                          {p.status === "failed" && p.errorMessage && (
                            <p className="mt-1 text-xs text-red-400">{p.errorMessage}</p>
                          )}
                        </td>
                        <td className="col-span-2 self-center md:p-3">
                          <span className="flex items-center gap-2 capitalize">
                            <span className={`h-2 w-2 rounded-full ${STATUS_DOT[p.status]}`} />
                            {p.status}
                          </span>
                        </td>
                        {["reach", "likes", "comments", "clicks"].map((key) => (
                          <td key={key} className={`order-last ${numberCell}`}>
                            <span className={`capitalize ${cellLabel}`}>{key}</span>
                            {showNumber(metricValue(p, key))}
                          </td>
                        ))}
                        <td className="col-span-2 text-right md:p-3">
                          {p.status === "published" && (
                            <button
                              className={button}
                              onClick={() => handleSync(p)}
                              disabled={Boolean(blocker) || busy || refreshing}
                              title={blocker || (isSynced(p) ? `Last synced ${formatDate(p.metrics.fetchedAt)}` : "Not synced yet")}
                            >
                              {syncingId === p._id ? "Syncing…" : "Sync"}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {rows.length > visible && (
            <button className={`${button} mt-3 w-full sm:w-auto`} onClick={() => setVisible((v) => v + PAGE_SIZE)}>
              Show more ({rows.length - visible} left)
            </button>
          )}

          <p className={`mt-4 ${muted}`}>Last loaded {formatDate(data.loadedAt)}</p>
        </>
      )}
    </main>
  );
// >>>>>>> 0525987 (feat: update frontend analytics and generatedContent api integration)
}