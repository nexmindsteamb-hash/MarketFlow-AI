import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { RefreshCw, X, AlertTriangle, Lock, Pencil, Check, Send } from "lucide-react";

import {
  getGeneratedContent,
  editGeneratedContent,
  approveGeneratedContent,
  rejectGeneratedContent,
  createPostFromContent,
} from "../../services/generatedContentService";
import { getSocialAccounts } from "../../services/socialService";

const STATUSES = ["all", "draft", "approved", "rejected"];
const statusStyles = {
  draft: "bg-amber-500/10 text-amber-400",
  approved: "bg-emerald-500/10 text-emerald-400",
  rejected: "bg-red-500/10 text-red-400",
};

const inputCls =
  "w-full rounded-lg border border-[#252B3A] bg-[#0B0F17] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6]/60 focus:outline-none";
const btn = "rounded-lg px-3 py-2 text-xs font-semibold transition disabled:opacity-50";
const iconBtn = `inline-flex items-center justify-center gap-1.5 ${btn}`;

function CreatePostModal({ item, accounts, onClose, onCreated }) {
  const [accountId, setAccountId] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  // Same rule as createPost: right platform AND connected.
  const matching = accounts.filter(
    (a) => a.platform === item.platform && a.status === "connected"
  );

  const handleCreate = async () => {
    if (!accountId) return setError("Please select a social account.");
    try {
      setCreating(true);
      setError("");
      const res = await createPostFromContent(item._id, accountId);
      if (!res?.success) throw new Error(res?.message || "Failed to create post.");
      onCreated(res.data);
    } catch (err) {
      setError(err.message || "Failed to create post.");
      setCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-xl border border-[#252B3A] bg-[#111722] p-5">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold capitalize text-white">Create {item.platform} post</h3>
          <button type="button" onClick={onClose} disabled={creating} title="Close">
            <X size={16} className="text-[#8491A8]" />
          </button>
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <select className={inputCls} value={accountId} onChange={(e) => setAccountId(e.target.value)}>
          <option value="">
            {matching.length ? "Select account" : `No connected ${item.platform} accounts`}
          </option>
          {matching.map((a) => (
            <option key={a._id} value={a._id}>
              {a.accountName}
              {a.isSimulated ? " (Test Account)" : ""}
            </option>
          ))}
        </select>

        <p className="text-xs text-[#8491A8]">
          You can add images on the next screen.
        </p>

        <button
          type="button"
          onClick={handleCreate}
          disabled={creating || !accountId}
          className={`${btn} w-full bg-white text-[#090A0E]`}
        >
          {creating ? "Creating..." : "Create draft post"}
        </button>
      </div>
    </div>
  );
}

function ContentCard({ item, isAdmin, busy, onSave, onApprove, onReject, onCreatePost }) {
  const [draft, setDraft] = useState(null); // null = not editing
  const warnings = item.unsupportedClaims || [];
  const hashtags = item.hashtags || [];

  const startEdit = () =>
    setDraft({
      caption: item.caption || "",
      cta: item.cta || "",
      description: item.description || "",
      hashtags: (item.hashtags || []).join(" "),
    });

  const save = async () => {
    const ok = await onSave(item._id, {
      ...draft,
      hashtags: draft.hashtags.split(/\s+/).filter(Boolean),
    });
    if (ok) setDraft(null);
  };

  const field = (name) => ({
    value: draft[name],
    onChange: (e) => setDraft({ ...draft, [name]: e.target.value }),
    className: inputCls,
  });

  return (
    <article className="flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-[#252B3A] bg-[#111722] transition hover:border-white/30">
      {/* Header */}
      <header className="flex items-start justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold text-white">{item.campaign?.name || "Campaign"}</h3>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#8491A8]">
            <span className="rounded-md bg-[#1B2637] px-2 py-1 capitalize text-[#A2AEC2]">{item.platform}</span>
            <span>Version {item.version}</span>
          </div>
          {item.sourceContent?.title && (
            <p className="mt-2 truncate text-xs text-[#71809A]" title={item.sourceContent.title}>
              Source: {item.sourceContent.title}
            </p>
          )}
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium capitalize ${statusStyles[item.status] || ""}`}>
          {item.status}
        </span>
      </header>

      {/* Post content only */}
      <div className="flex-1 px-4 pb-4 sm:px-5">
        {draft ? (
          <div className="space-y-2">
            <textarea rows={5} placeholder="Caption" {...field("caption")} />
            <input placeholder="Call to action" {...field("cta")} />
            <input placeholder="#hashtags" {...field("hashtags")} />
            <textarea rows={2} placeholder="Description" {...field("description")} />
          </div>
        ) : (
          <div className="space-y-3 rounded-lg border border-[#252B3A] bg-[#0B0F17] p-4 text-sm leading-6">
            <p className="whitespace-pre-wrap break-words text-[#D5DCE8]">
              {item.caption}
            </p>
            {item.cta && <p className="font-medium text-white">{item.cta}</p>}
            {hashtags.length > 0 && <p className="break-words text-xs text-blue-400">{hashtags.join(" ")}</p>}
          </div>
        )}
      </div>

      {/* Warnings, kept apart from the content */}
      {warnings.length > 0 && (
        <aside className="border-t border-amber-500/20 bg-amber-500/5 px-4 py-3 sm:px-5">
          <p className="flex items-center gap-2 text-xs font-semibold text-amber-400">
            <AlertTriangle size={14} />
            Warnings ({warnings.length}) · not part of the post
          </p>
          <ul className="mt-1.5 list-disc space-y-1 pl-9 text-xs text-amber-200/80">
            {warnings.map((warning, index) => (
              <li key={index}>{warning}</li>
            ))}
          </ul>
        </aside>
      )}

      {/* Actions */}
      <footer className="flex min-h-[61px] flex-wrap items-center justify-between gap-3 border-t border-[#252B3A] px-4 py-3 sm:px-5">
        {!isAdmin && item.status === "draft" && !draft && (
          <p className="flex min-w-0 flex-1 basis-52 items-start gap-2 text-xs leading-5 text-[#8491A8]">
            <Lock size={14} className="mt-0.5 shrink-0" />
            You can't create a post using this content until an admin approves it.
          </p>
        )}

        <div className="ml-auto flex flex-wrap justify-end gap-2">
          {draft ? (
            <>
              <button type="button" onClick={() => setDraft(null)} disabled={busy} className={`${btn} text-[#8491A8] hover:text-white`}>
                Cancel
              </button>
              <button type="button" onClick={save} disabled={busy} className={`${btn} bg-white text-[#090A0E] hover:bg-neutral-200`}>
                Save changes
              </button>
            </>
          ) : (
            <>
              {isAdmin && item.status !== "rejected" && (
                <button type="button" onClick={() => onReject(item._id)} disabled={busy} className={`${iconBtn} bg-red-500/10 text-red-400 hover:bg-red-500/20`}>
                  <X size={14} /> Reject
                </button>
              )}
              {item.status !== "approved" && (
                <button type="button" onClick={startEdit} disabled={busy} className={`${iconBtn} bg-blue-500/10 text-blue-400 hover:bg-blue-500/20`}>
                  <Pencil size={14} /> Edit
                </button>
              )}
              {isAdmin && item.status !== "approved" && (
                <button type="button" onClick={() => onApprove(item._id)} disabled={busy} className={`${iconBtn} bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20`}>
                  <Check size={14} /> Approve
                </button>
              )}
              {item.status === "approved" && (
                <button type="button" onClick={() => onCreatePost(item)} disabled={busy} className={`${iconBtn} bg-white text-[#090A0E] hover:bg-neutral-200`}>
                  <Send size={14} /> Create Post
                </button>
              )}
            </>
          )}
        </div>
      </footer>
    </article>
  );
}

export default function GeneratedContentReview() {
  const navigate = useNavigate();
  // Saved by Login.jsx. This only hides buttons; the backend enforces the rule.
  const isAdmin = JSON.parse(localStorage.getItem("user") || "{}").role === "admin";
  const [items, setItems] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [postItem, setPostItem] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setItems((await getGeneratedContent()) || []);
    } catch (err) {
      setError(err.message || "Failed to load generated content.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    getSocialAccounts()
      .then((list) => setAccounts(Array.isArray(list) ? list : []))
      .catch((err) => setError(err.message || "Unable to load social accounts."));
  }, [load]);

  // Shared by edit / approve / reject. Returns true on success.
  const run = async (id, request) => {
    try {
      setBusyId(id);
      setError("");
      setMessage("");
      const res = await request();
      if (!res?.success) throw new Error(res?.message || "Request failed.");

      // PATCH responses are not populated, so keep the populated fields.
      setItems((prev) =>
        prev.map((i) =>
          i._id === id
            ? { ...i, ...res.data, campaign: i.campaign, sourceContent: i.sourceContent }
            : i
        )
      );
      setMessage(res.message);
      return true;
    } catch (err) {
      setError(err.message || "Request failed.");
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const visible = status === "all" ? items : items.filter((i) => i.status === status);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatus(s)}
            className={`${btn} capitalize ${status === s ? "bg-white text-[#090A0E]" : "bg-[#191E2B] text-[#A2AEC2]"}`}
          >
            {s} ({s === "all" ? items.length : items.filter((i) => i.status === s).length})
          </button>
        ))}
        <button type="button" onClick={load} disabled={loading} className={`${btn} ml-auto text-[#A2AEC2]`}>
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      {message && <p className="mb-4 text-sm text-emerald-400">{message}</p>}
      {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

      {loading ? (
        <p className="text-sm text-[#8491A8]">Loading...</p>
      ) : visible.length === 0 ? (
        <p className="text-sm text-[#8491A8]">No generated content here yet.</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {visible.map((item) => (
            <ContentCard
              key={item._id}
              item={item}
              isAdmin={isAdmin}
              busy={busyId === item._id}
              onSave={(id, fields) => run(id, () => editGeneratedContent(id, fields))}
              onApprove={(id) => run(id, () => approveGeneratedContent(id))}
              onReject={(id) => run(id, () => rejectGeneratedContent(id))}
              onCreatePost={setPostItem}
            />
          ))}
        </div>
      )}

      {postItem && (
        <CreatePostModal
          item={postItem}
          accounts={accounts}
          onClose={() => setPostItem(null)}
          onCreated={(post) => navigate(`/dashboard/approvals/${post._id}`)}
        />
      )}
    </div>
  );
}