import Toast from "../../components/dashboard/Toast";
import { useCallback, useEffect, useState } from "react";
import {
  getPosts,
  approvePost,
  publishPost,
  schedulePost,
  cancelPost,
} from "../../services/socialService";

const COLORS = {
  draft: "bg-gray-600",
  approved: "bg-blue-600",
  scheduled: "bg-yellow-600",
  publishing: "bg-yellow-700",
  published: "bg-green-600",
  failed: "bg-red-600",
  cancelled: "bg-gray-700",
};

export default function Calendar() {
  const [posts, setPosts] = useState([]);
  const [when, setWhen] = useState({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await getPosts();
      setPosts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (fn, ok) => {
    try {
      setError("");
      await fn();
      setMessage(ok);
      await load();
    } catch (err) {
      setMessage("");
      setError(err.message);
    }
  };

  const schedule = (post) => {
    const value = when[post._id];
    if (!value) {
      setError("Pick a date and time first.");
      return;
    }
    run(() => schedulePost(post._id, new Date(value).toISOString()), "Post scheduled.");
  };

  return (
    <main className="min-w-0 flex-1 bg-[#090A0E] p-8 text-white">
      <h1 className="text-2xl font-bold">Content Calendar</h1>
      <p className="mt-2 text-sm text-[#8491A8]">
        Approve, schedule, publish or cancel posts. Scheduled posts are published automatically.
      </p>

      <Toast message={error} type="error" onClose={() => setError("")} />
      <Toast message={message} onClose={() => setMessage("")} />

      <div className="mt-6 grid gap-4">
        {posts.length === 0 && (
          <p className="text-[#8491A8]">No posts yet. Create one from an approved item on the Approvals page.</p>
        )}
        {posts.map((p) => (
          <div key={p._id} className="rounded-xl border border-[#252B3A] bg-[#111722] p-5">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className={`rounded px-2 py-1 capitalize ${COLORS[p.status] || "bg-gray-600"}`}>{p.status}</span>
              <span className="capitalize text-[#8491A8]">{p.platform}</span>
              <span className="text-[#8491A8]">{p.campaign?.name}</span>
              {p.scheduledFor && (
                <span className="text-[#8491A8]">Scheduled: {new Date(p.scheduledFor).toLocaleString()}</span>
              )}
            </div>
            <p className="mt-3 whitespace-pre-wrap">{p.text}</p>
            {p.errorMessage && <p className="mt-2 text-sm text-red-400">{p.errorMessage}</p>}

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {p.status === "draft" && (
                <button onClick={() => run(() => approvePost(p._id), "Post approved.")} className="rounded bg-blue-600 px-4 py-2 text-sm">
                  Approve
                </button>
              )}
              {["approved", "scheduled", "failed"].includes(p.status) && (
                <>
                  <button onClick={() => run(() => publishPost(p._id), "Publish requested.")} className="rounded bg-green-600 px-4 py-2 text-sm">
                    Publish now
                  </button>
                  <input
                    type="datetime-local"
                    className="rounded bg-[#1b2333] p-2 text-sm"
                    value={when[p._id] || ""}
                    onChange={(e) => setWhen({ ...when, [p._id]: e.target.value })}
                  />
                  <button onClick={() => schedule(p)} className="rounded bg-yellow-600 px-4 py-2 text-sm">
                    Schedule
                  </button>
                </>
              )}
              {["draft", "approved", "scheduled"].includes(p.status) && (
                <button onClick={() => run(() => cancelPost(p._id), "Post cancelled.")} className="rounded bg-gray-700 px-4 py-2 text-sm">
                  Cancel
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
