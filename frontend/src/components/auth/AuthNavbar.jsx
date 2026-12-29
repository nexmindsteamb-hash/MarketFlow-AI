import { Link, NavLink } from "react-router-dom";

const links = [
  { to: "/login", label: "Login" },
  { to: "/signup", label: "Sign Up" },
];

export default function AuthNavbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#252B3A] bg-[#090A0E]/95 backdrop-blur-xl">
      <nav className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">

        {/* Brand */}
        <Link
            to="/login"
            aria-label="MarketFlow home"
            className="flex shrink-0 items-center gap-2.5"
            >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-xl font-extrabold text-black">
                M
            </div>

            <span className="text-lg font-bold tracking-tight text-white sm:text-xl">
                MarketFlow
                <span className="text-blue-400"> AI</span>
            </span>
        </Link>

        {/* Navigation */}
        <div className="flex items-center gap-1 rounded-xl border border-[#252B3A] bg-[#111722] p-1">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-xs font-semibold transition-all sm:px-5 sm:text-sm ${
                  isActive
                    ? "bg-white text-[#090A0E] shadow-sm"
                    : "text-[#8491A8] hover:bg-white/5 hover:text-white"
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </header>
  );
}
