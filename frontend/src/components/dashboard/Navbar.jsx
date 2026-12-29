
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Sparkles } from "lucide-react";

export default function Navbar() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  return (
    <nav className="border-b border-[#252B3A] px-8 py-5">

      <div className="flex w-full items-center justify-between gap-4">

        {/* Search Bar - Left */}
        <div className="relative min-w-0 w-64 md:w-100">
          {/* <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#71809A]"
          /> */}

          {/* <input
            type="text"
            placeholder="Search services, campaigns, AI posts...."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-[#252B3A] bg-[#111722] py-2.5 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-[#71809A] focus:border-blue-500"
          /> */}
        </div>

        {/* Generate Content - Right */}
        <button
          type="button"
          onClick={() => navigate("/dashboard/content-studio")}
          className="flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#090A0E] transition-all duration-200 ease-in-out hover:bg-[#D1D5DB] hover:shadow-lg hover:shadow-white/10 active:scale-[0.98]"
        >
          <Sparkles size={17} />
          <span className="hidden sm:inline">Generate Content</span>
          <span className="sm:hidden">Generate</span>
        </button>

      </div>
    </nav>
  );
}
