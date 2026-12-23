import Toast from "../../components/dashboard/Toast";
import { useCallback, useEffect, useState } from "react";
import {
  getGeneratedContent,
  editGeneratedContent,
  approveGeneratedContent,
  rejectGeneratedContent,
  createPostFromContent,
} from "../../services/generatedContentService";
import { getSocialAccounts } from "../../services/socialService";

const FILTERS = ["draft", "approved", "rejected"];

export default function Approvals() {
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const isAdmin = user.role === "admin";

  const [filter, setFilter] = useState("draft");
  const [items, setItems] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ caption: "", hashtags: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setError("");
      setItems(await getGeneratedContent(filter));
    } catch (err) {
      setError(err.message);
    }
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    getSocialAccounts()
      .then((a) => setAccounts(Array.isArray(a) ? a : []))
      .catch(() => {});
  }, []);

  const run = async (fn, okMessage) => {
    try {
      setError("");
      await fn();
      setMessage(okMessage);
      await load();
    } catch (err) {
      setMessage("");
      setError(err.message);
    }
  };

  const startEdit = (item) => {
    setEditing(item._id);
    setForm({ caption: item.caption, hashtags: (item.hashtags || []).join(" ") });
  };

  const saveEdit = (item) =>
    run(async () => {
      await editGeneratedContent(item._id, {
        caption: form.caption,
        hashtags: form.hashtags.split(/\s+/).filter(Boolean),
      });
      setEditing(null);
    }, "Changes saved.");

  const makePost = (item) => {
    const account = accounts.find(
      (a) => a.platform === item.platform && a.status === "connected"
    );
    if (!account) {
      setError(`Connect a ${item.platform} account first (Social Accounts page).`);
      return;
    }
    run(() => createPostFromContent(item._id, account._id), "Post created. Open Calendar to schedule or publish it.");
  };

  return (
    <main className="min-w-0 flex-1 bg-[#090A0E] p-8 text-white">
      <h1 className="text-2xl font-bold">Content Approval Pipeline</h1>
      <p className="mt-2 text-sm text-[#8491A8]">
        Review AI-generated drafts. Only approved content can become a post.
        {!isAdmin && " (Approving and rejecting needs an admin account.)"}
      </p>

      <div className="mt-5 flex gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-lg border px-4 py-2 text-sm capitalize ${
              filter === f ? "border-blue-500 bg-blue-600/20" : "border-[#252B3A] bg-[#111722]"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <Toast message={error} type="error" onClose={() => setError("")} />
      <Toast message={message} onClose={() => setMessage("")} />

      <div className="mt-6 grid gap-4">
        {items.length === 0 && <p className="text-[#8491A8]">Nothing here yet.</p>}
        {items.map((item) => (
          <div key={item._id} className="rounded-xl border border-[#252B3A] bg-[#111722] p-5">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#8491A8]">
              <span className="rounded bg-[#1b2333] px-2 py-1 capitalize">{item.platform}</span>
              <span>{item.campaign?.name}</span>
              <span>v{item.version}</span>
              {item.editedByAdmin && <span>edited</span>}
            </div>

            {editing === item._id ? (
              <div className="mt-3 space-y-3">
                <textarea
                  className="w-full rounded bg-[#1b2333] p-3"
                  rows={5}
                  value={form.caption}
                  onChange={(e) => setForm({ ...form, caption: e.target.value })}
                />
                <input
                  className="w-full rounded bg-[#1b2333] p-3"
                  value={form.hashtags}
                  onChange={(e) => setForm({ ...form, hashtags: e.target.value })}
                />
                <button onClick={() => saveEdit(item)} className="rounded bg-blue-600 px-4 py-2">
                  Save
                </button>
                <button onClick={() => setEditing(null)} className="ml-2 rounded bg-gray-700 px-4 py-2">
                  Cancel
                </button>
              </div>
            ) : (
              <>
                <p className="mt-3 whitespace-pre-wrap">{item.caption}</p>
                <p className="mt-2 text-blue-300">{(item.hashtags || []).join(" ")}</p>
                {item.cta && <p className="mt-2">{item.cta}</p>}
                {item.unsupportedClaims?.length > 0 && (
                  <p className="mt-2 text-sm text-yellow-400">
                    Check facts: {item.unsupportedClaims.join("; ")}
                  </p>
                )}
              </>
            )}

            {editing !== item._id && (
              <div className="mt-4 flex flex-wrap gap-2">
                {item.status !== "approved" && (
                  <button onClick={() => startEdit(item)} className="rounded bg-gray-700 px-4 py-2 text-sm">
                    Edit
                  </button>
                )}
                {isAdmin && item.status !== "approved" && (
                  <button
                    onClick={() => run(() => approveGeneratedContent(item._id), "Content approved.")}
                    className="rounded bg-green-600 px-4 py-2 text-sm"
                  >
                    Approve
                  </button>
                )}
                {isAdmin && item.status === "draft" && (
                  <button
                    onClick={() => run(() => rejectGeneratedContent(item._id), "Content rejected.")}
                    className="rounded bg-red-600 px-4 py-2 text-sm"
                  >
                    Reject
                  </button>
                )}
                {item.status === "approved" && (
                  <button onClick={() => makePost(item)} className="rounded bg-purple-600 px-4 py-2 text-sm">
                    Create post
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
