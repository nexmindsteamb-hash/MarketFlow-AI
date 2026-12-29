
import { useOutletContext } from "react-router-dom";
import { UserRound, Mail, ShieldCheck, User } from "lucide-react";

export default function Profile() {
  const { user, loadingUser } = useOutletContext();

  if (loadingUser) {
    return (
      <div className="flex min-h-[300px] items-center justify-center text-sm text-[#8491A8]">
        Loading profile...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="rounded-xl border border-[#252B3A] bg-[#111722] p-6 text-sm text-[#8491A8]">
        Unable to load profile information. Please try again.
      </div>
    );
  }

  const userName = user.name || "Username";
  const userEmail = user.email || "N/A";
  const userRole = user.role || "N/A";

  const initials = userName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const details = [
    {
      label: "Full Name",
      value: userName,
      icon: User,
    },
    {
      label: "Email Address",
      value: userEmail,
      icon: Mail,
    },
    {
      label: "Account Role",
      value: userRole.charAt(0).toUpperCase() + userRole.slice(1),
      icon: ShieldCheck,
    },
  ];

  return (
    <main className="min-w-0 space-y-6 text-white">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          My Profile
        </h1>
        <p className="mt-2 text-sm text-[#8491A8]">
          View your personal information and account details.
        </p>
      </div>

      {/* Profile Overview */}
      {/* <section className="rounded-xl border border-[#252B3A] bg-[#111722] p-5 sm:p-6"> */}
        {/* <div className="flex flex-wrap items-center gap-4"> */}
          {/* Avatar */}
          {/* <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white text-xl font-bold text-black">
            {initials}
          </div> */}

          {/* Basic Details */}
          {/* <div className="min-w-0 flex-1">
            <h2 className="break-words text-lg font-semibold">
              {userName}
            </h2>
            <p className="mt-1 break-all text-sm text-[#8491A8]">
              {userEmail}
            </p>
            <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Account Active
            </div>
          </div> */}
        {/* </div>
      </section> */}

      {/* Personal Information */}
      <section className="rounded-xl border border-[#252B3A] bg-[#111722] p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400">
            <UserRound size={20} />
          </div>

          <div>
            <h2 className="text-base font-semibold">
              Personal Information
            </h2>
            <p className="mt-1 text-xs text-[#8491A8]">
              Your registered account information
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {details.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="min-w-0 rounded-lg border border-[#252B3A] bg-[#0C111B] p-4"
              >
                <div className="mb-3 flex items-center gap-2 text-[#8491A8]">
                  <Icon size={15} />
                  <span className="text-xs font-medium">
                    {item.label}
                  </span>
                </div>

                {/* Display-only information */}
                <p
                  className="break-words text-sm font-medium text-white"
                  title={item.value}
                >
                  {item.value}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Account Access Information */}
      {/* <section className="rounded-xl border border-[#252B3A] bg-[#111722] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400">
            <ShieldCheck size={20} />
          </div>

          <div>
            <h2 className="text-sm font-semibold">
              Account Information
            </h2>
            <p className="mt-1 text-sm leading-6 text-[#8491A8]">
              Your profile information is displayed for reference.
              Changes to account details are not available from this page.
            </p>
          </div>
        </div>
      </section> */}
    </main>
  );
}
