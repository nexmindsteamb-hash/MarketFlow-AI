import { useEffect, useState } from "react";
import { getAnalyticsOverview } from "../../services/socialService";

const Stat = ({ label, value }) => (
  <div className="rounded-xl border border-[#252B3A] bg-[#111722] p-5">
    <p className="text-xs text-[#8491A8]">{label}</p>
    <p className="mt-2 text-2xl font-bold">{value ?? 0}</p>
  </div>
);

export default function Analytics() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getAnalyticsOverview()
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  const totals = data?.totals || {};
  const counts = data?.statusCounts || {};

  return (
    <main className="min-w-0 flex-1 bg-[#090A0E] p-8 text-white">
      <h1 className="text-2xl font-bold">Analytics</h1>
      <p className="mt-2 text-sm text-[#8491A8]">
        Performance of your published posts. Test mode accounts show simulated numbers.
      </p>
      {error && <p className="mt-4 text-red-400">{error}</p>}

      {data && (
        <>
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
            <Stat label="Campaigns" value={data.totalCampaigns} />
            <Stat label="Posts" value={data.totalPosts} />
            <Stat label="Published" value={counts.published} />
            <Stat label="Scheduled" value={counts.scheduled} />
            <Stat label="Reach" value={totals.reach} />
            <Stat label="Likes" value={totals.likes} />
            <Stat label="Comments" value={totals.comments} />
            <Stat label="Clicks" value={totals.clicks} />
          </div>

          <h2 className="mt-8 text-lg font-semibold">Recent posts</h2>
          <div className="mt-3 grid gap-2">
            {(data.recentPosts || []).length === 0 && <p className="text-[#8491A8]">No posts yet.</p>}
            {(data.recentPosts || []).map((p) => (
              <div key={p.id} className="flex flex-wrap justify-between gap-2 rounded-lg border border-[#252B3A] bg-[#111722] p-3 text-sm">
                <span className="capitalize">{p.platform} · {p.status}{p.isSimulated ? " · test" : ""}</span>
                <span className="text-[#8491A8]">
                  reach {p.metrics?.reach || 0} · likes {p.metrics?.likes || 0} · comments {p.metrics?.comments || 0}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
