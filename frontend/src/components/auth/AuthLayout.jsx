
import { Link } from "react-router-dom";

function AuthLayout({
  title,
  subtitle,
  children,
  footerText,
  footerLink,
  footerLabel,
}) {
  return (
    <main className="flex min-h-[calc(100vh-72px)] items-center justify-center bg-[#090A0E] px-4 py-3">
      <section className="w-full max-w-[460px] rounded-[24px] border border-[#252B3A] bg-[#11141C] px-5 py-5 shadow-2xl sm:px-8 sm:py-6">

        <header className="mb-4 text-center">
          <Link to="/" className="mb-3 inline-flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-xl font-extrabold text-black">
              M
            </div>

            <span className="text-xl font-bold tracking-tight text-white">
              MarketFlow AI
            </span>
          </Link>

          <h1 className="text-2xl font-bold tracking-tight text-white">
            {title}
          </h1>

          <p className="mt-1.5 text-sm text-[#9CAFCB]">
            {subtitle}
          </p>
        </header>

        {children}

        <footer className="mt-5">
          <p className="text-center text-sm text-[#9CAFCB]">
            {footerText}{" "}
            <Link
              to={footerLink}
              className="ml-1 font-semibold text-white transition hover:text-[#B9C9E5]"
            >
              {footerLabel}
            </Link>
          </p>
        </footer>
      </section>
    </main>
  );
}

export default AuthLayout;
