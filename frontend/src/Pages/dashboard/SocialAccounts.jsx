import Toast from "../../components/dashboard/Toast";
import { useCallback, useEffect, useState } from "react";
import {
  getSocialAccounts,
  connectSocialAccount,
  disconnectSocialAccount,
} from "../../services/socialService";

export default function SocialAccounts() {
  const [accounts, setAccounts] = useState([]);
  const [platform, setPlatform] = useState("instagram");
  const [accountName, setAccountName] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setAccounts(await getSocialAccounts());
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const connect = async () => {
    if (!accountName.trim()) {
      setError("Enter an account name.");
      return;
    }
    try {
      setError("");
      await connectSocialAccount({ platform, accountName, isSimulated: true });
      setAccountName("");
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const disconnect = async (id) => {
    try {
      await disconnectSocialAccount(id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <main className="min-w-0 flex-1 bg-[#090A0E] p-8 text-white">
      <h1 className="text-2xl font-bold">Social Accounts</h1>
      <p className="mt-2 text-sm text-[#8491A8]">
        Test mode accounts publish in simulation only. Nothing is posted to a real network.
      </p>

      <div className="mt-6 flex max-w-xl flex-wrap gap-3 rounded-xl border border-[#252B3A] bg-[#111722] p-5">
        <select className="rounded bg-[#1b2333] p-3" value={platform} onChange={(e) => setPlatform(e.target.value)}>
          <option value="instagram">Instagram</option>
          <option value="facebook">Facebook</option>
          <option value="linkedin">LinkedIn</option>
        </select>
        <input
          className="min-w-0 flex-1 rounded bg-[#1b2333] p-3"
          placeholder="Account name"
          value={accountName}
          onChange={(e) => setAccountName(e.target.value)}
        />
        <button onClick={connect} className="rounded bg-blue-600 px-5 py-3 font-semibold">
          Connect (test mode)
        </button>
      </div>

      <Toast message={error} type="error" onClose={() => setError("")} />

      <div className="mt-6 grid max-w-2xl gap-3">
        {accounts.length === 0 && <p className="text-[#8491A8]">No accounts connected.</p>}
        {accounts.map((a) => (
          <div key={a._id} className="flex items-center justify-between rounded-xl border border-[#252B3A] bg-[#111722] p-4">
            <div>
              <p className="font-semibold">{a.accountName}</p>
              <p className="text-xs capitalize text-[#8491A8]">
                {a.platform} · {a.status}
                {a.isSimulated ? " · test mode" : ""}
              </p>
            </div>
            {a.status === "connected" && (
              <button onClick={() => disconnect(a._id)} className="rounded bg-red-600 px-4 py-2 text-sm">
                Disconnect
              </button>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
