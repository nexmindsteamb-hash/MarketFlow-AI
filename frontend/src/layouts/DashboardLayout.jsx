import { Outlet } from "react-router-dom";
import Sidebar from "../components/dashboard/Sidebar";
import Navbar from "../components/dashboard/Navbar";
export default function DashboardLayout() {
  return (
    <div className="flex h-screen overflow-hidden bg-[#0C0F17]">
      <Sidebar />
      
      <main className="min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto ">
          <Navbar />

          <div className="mx-auto w-full max-w-[1600px] p-5 sm:p-7 lg:p-8">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
