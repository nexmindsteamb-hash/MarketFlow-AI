
import { NavLink, useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import { logoutUser } from "../../services/authService";

import {
  LayoutDashboard,
  Database,
  Sparkles,
  Megaphone,
  ClipboardCheck,
  Share2,
  CalendarDays,
  ChartNoAxesColumn,
  Settings,
  LogOut,
  UserRound,
} from "lucide-react";

const navigation = [
  {
    section: "OVERVIEW",
    items: [
      {
        name: "Dashboard",
        path: "/dashboard",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    section: "CORE WORKFLOW",
    items: [
      {
        name: "Company Data",
        path: "/dashboard/company-content",
        icon: Database,
        badge: "Verified",
        badgeColor: "green",
      },
      {
        name: "AI Content Studio",
        path: "/dashboard/content-studio",
        icon: Sparkles,
        badge: "Gemini",
        badgeColor: "purple",
      },
      {
        name: "Campaigns",
        path: "/dashboard/campaigns",
        icon: Megaphone,
      },
      {
        name: "Content Approval",
        path: "/dashboard/approvals",
        icon: ClipboardCheck,
        badge: "3 Pending",
        badgeColor: "yellow",
      },
    ],
  },
  {
    section: "PUBLISHING & INSIGHTS",
    items: [
      {
        name: "Social Accounts",
        path: "/dashboard/social-accounts",
        icon: Share2,
      },
      {
        name: "Content Calendar",
        path: "/dashboard/calendar",
        icon: CalendarDays,
      },
      {
        name: "Analytics",
        path: "/dashboard/analytics",
        icon: ChartNoAxesColumn,
      },
    ],
  },
];

export default function Sidebar({ user, loadingUser }) {
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const currUser = user || {};
  const userName = currUser?.name || "Username";

  const userInitials = userName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  // Logout
  const handleSignOut = async () => {
    setMenuOpen(false);

    try {
      await logoutUser();
      alert("User logged out!!");
    } catch (error) {
      console.error("Logout API error:", error.message);
    } finally {
      localStorage.removeItem("token");
      localStorage.removeItem("user");

      navigate("/login", { replace: true });
    }
  };

  // Navigate to menu pages
  const handleMenuNavigation = (path) => {
    setMenuOpen(false);
    navigate(path);
  };

  return (
    <aside className="flex h-screen w-[76px] md:w-[270px] shrink-0 flex-col border-r border-[#252B3A] bg-[#0C0F17] text-white transition-all duration-300">

      {/* Brand */}
      <div className="flex h-[82px] shrink-0 items-center justify-center border-b border-[#252B3A] px-2 md:justify-start md:px-5">
        <div className="flex items-center gap-3">

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-xl font-extrabold text-black">
            M
          </div>

          <div className="hidden whitespace-nowrap md:block">
            <h1 className="text-base font-bold tracking-tight">
              MarketFlow <span className="text-blue-400">AI</span>
            </h1>
          </div>

        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-7 overflow-y-auto px-2 py-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:px-4">

        {navigation.map((group) => (
          <div key={group.section}>

            {/* Section Heading */}
            <p className="mb-2 hidden px-2 text-[12px] font-semibold tracking-[0.12em] text-[#71809A] md:block">
              {group.section}
            </p>

            <div className="space-y-1">

              {group.items.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === "/dashboard"}
                    title={item.name}
                    className={({ isActive }) =>
                      `group flex min-h-[42px] items-center justify-center rounded-lg px-2 py-2.5 transition-all duration-200 md:justify-start md:px-3 ${
                        isActive
                          ? "bg-[#202635] text-white"
                          : "text-[#A2AEC2] hover:bg-[#171D29] hover:text-white"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <div className="flex items-center gap-3">

                        <Icon
                          size={19}
                          strokeWidth={1.8}
                          className={
                            isActive
                              ? "text-white"
                              : "text-[#8491A8] group-hover:text-white"
                          }
                        />

                        {/* Navigation Label */}
                        <span className="hidden whitespace-nowrap text-[14px] font-medium md:block">
                          {item.name}
                        </span>

                      </div>
                    )}
                  </NavLink>
                );
              })}

            </div>
          </div>
        ))}
      </nav>

      {/* User Profile & Dropdown */}
      <div
        ref={menuRef}
        className="relative shrink-0 border-t border-[#252B3A] p-2 md:p-4"
      >

        {/* Dropdown Menu */}
        {menuOpen && (
          <div className="absolute bottom-[calc(100%-8px)] left-2 right-2 z-50 overflow-hidden rounded-2xl border border-[#303747] bg-[#171B25] p-2 shadow-[0_12px_40px_rgba(0,0,0,0.5)] animate-in fade-in slide-in-from-bottom-2 duration-200 md:left-3 md:right-3">

            {/* Profile */}
            <button
              type="button"
              onClick={() =>
                handleMenuNavigation("/dashboard/profile")
              }
              className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[#A2AEC2] transition hover:bg-[#252B38] hover:text-white"
            >
              <UserRound size={19} strokeWidth={1.8} />

              <span className="flex-1 text-sm font-medium">
                Profile
              </span>
            </button>

            {/* Divider */}
            <div className="my-2 border-t border-[#303747]" />

            {/* Logout */}
            <button
              type="button"
              onClick={handleSignOut}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-red-400 transition hover:bg-red-500/10 hover:text-red-300"
            >
              <LogOut size={19} strokeWidth={1.8} />

              <span className="text-sm font-medium">
                Logout
              </span>
            </button>

          </div>
        )}

        {/* User Profile Card */}
        <div className="flex items-center justify-center gap-2 rounded-xl border border-[#252B3A] bg-[#111722] p-2 md:justify-start md:gap-3 md:p-2.5">

          {/* User Avatar */}
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#47536B] bg-white text-xs font-bold text-black">
            {loadingUser ? "..." : userInitials}
          </div>

          {/* Username */}
          <div className="hidden min-w-0 flex-1 md:block">
            <p className="truncate text-[13px] font-semibold text-white">
              {loadingUser ? "Loading..." : userName}
            </p>
          </div>

          {/* Dropdown Toggle */}
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            title="Account menu"
            aria-label="Toggle account menu"
            aria-expanded={menuOpen}
            className={`rounded-lg p-1.5 transition duration-200 ${
              menuOpen
                ? "bg-[#252B38] text-white"
                : "text-[#8491A8] hover:bg-[#252B38] hover:text-white"
            }`}
          >
            <Settings
              size={18}
              strokeWidth={1.8}
              className={`transition-transform duration-200 ${
                menuOpen ? "rotate-45" : ""
              }`}
            />
          </button>

        </div>
      </div>
    </aside>
  );
}
