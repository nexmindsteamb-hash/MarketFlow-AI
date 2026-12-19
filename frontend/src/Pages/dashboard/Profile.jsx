import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
export default function Profile() {
  const { user, loadingUser } = useOutletContext();

  // Loading state
  if (loadingUser) {
    return (
      <div className="flex min-h-[300px] items-center justify-center text-sm text-[#8491A8]">
        Loading profile...
      </div>
    );
  }

  const userName = user?.name || "Username";
  const userEmail = user?.email || "N/A";
  const userRole = user?.role || "N/A";

  const initials = userName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  // Format account creation date
  const formatDate = (date) => {
    if (!date) return "Unavailable";

    return new Date(date).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  if (!user) {
    return (
      <div className="rounded-xl border border-[#252B3A] bg-[#111722] p-6 text-sm text-[#8491A8]">
        Unable to load profile information. Please try again.
      </div>
    );
  }
  return (
    <div className="space-y-6 text-white">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold">My Profile</h1>
        <p className="mt-1 text-sm text-[#8491A8]">
          Manage your personal information and view your account details.
        </p>
      </div>

      {/* Profile Card */}
      <div className="rounded-xl border border-[#252B3A] bg-[#111722] p-5">
        {/* User Details */}
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white text-xl font-bold text-black">
            {initials}
          </div>

          <div>
            <h2 className="text-lg font-semibold">{userName}</h2>
            <p className="mt-1 text-sm text-[#8491A8]">{userRole}</p>
          </div>
        </div>

        {/* Divider */}
        <div className="my-5 border-t border-[#252B3A]"></div>

        {/* Personal Information */}
        <h2 className="mb-4 text-base font-semibold">Personal Information</h2>

        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[#8491A8]">
                Full Name
              </label>
              <input
                type="text"
                value={userName}
                readOnly
                className="w-full rounded-lg border border-[#252B3A] bg-[#090A0E] px-3 py-2 text-sm text-white outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#8491A8]">
                Email Address
              </label>
              <input
                type="email"
                value={userEmail}
                readOnly
                className="w-full rounded-lg border border-[#252B3A] bg-[#090A0E] px-3 py-2 text-sm text-white outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[#8491A8]">Role</label>
              <input
                type="text"
                value={userRole}
                readOnly
                className="w-full rounded-lg border border-[#252B3A] bg-[#090A0E] px-3 py-2 text-sm text-white outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Account Information */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <div className="mb-2 text-lg text-[#8491A8]">▦</div>
          <p className="text-xs text-[#8491A8]">Member Since</p>
          <h3 className="mt-1 text-sm font-semibold text-white">
            {formatDate(user?.createdAt)}
          </h3>
        </div>

        <div>
          <div className="mb-2 text-lg text-[#8491A8]">◷</div>
          <p className="text-xs text-[#8491A8]">Last Login</p>
          <h3 className="mt-1 text-sm font-semibold text-white">
            {/* {currUser.lastLogin} */}
          </h3>
        </div>
      </div>
    </div>
  );
}
