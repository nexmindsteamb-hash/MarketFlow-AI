import { Outlet } from "react-router-dom";
import { useState, useEffect } from "react";
import Sidebar from "../components/dashboard/Sidebar";
import Navbar from "../components/dashboard/Navbar";
import {getCurrentUser} from "../services/authService";

export default function DashboardLayout() {
  const [user, setUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);

  // Fetch logged-in user
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const data = await getCurrentUser();
        console.log("Fetched user:", data);
        setUser(data.user);
      } catch (error) {
        console.error("Unable to fetch user:", error.message);
      } finally {
        setLoadingUser(false);
      }
    };
    fetchUser();
  }, []);

  return (
    <div className="flex h-screen overflow-hidden bg-[#0C0F17] text-white">
      <Sidebar user={user} loadingUser={loadingUser} />
      
      <main className="min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto ">
          <Navbar />

          <div className="mx-auto w-full max-w-[1600px] p-5 sm:p-7 lg:p-8">
            <Outlet context={{ user, loadingUser }} />
          </div>
        </div>
      </main>
    </div>
  );
}
