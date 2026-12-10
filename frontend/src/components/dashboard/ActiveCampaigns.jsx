
const campaigns = [
  {
    id: 1,
    name: "Summer Sale Campaign",
    platform: "Instagram",
    startDate: "Dec 01, 2026",
    endDate: "Dec 15, 2026",
    posts: 8,
    status: "Active",
  },
  {
    id: 2,
    name: "Brand Awareness",
    platform: "LinkedIn",
    startDate: "Dec 03, 2026",
    endDate: "Dec 20, 2026",
    posts: 5,
    status: "Active",
  },
  {
    id: 3,
    name: "New Services Promotion",
    platform: "Facebook",
    startDate: "Dec 05, 2026",
    endDate: "Dec 18, 2026",
    posts: 6,
    status: "Draft",
  },
];

export default function ActiveCampaigns() {
  return (
    <section className="mt-8 rounded-2xl border border-[#252B3A] bg-[#111722] p-5">

      {/* Header */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Active Campaigns
          </h2>

          <p className="mt-1 text-sm text-[#8491A8]">
            Marketing initiatives for The Next Minds
          </p>
        </div>

        <a
          href="#"
          className="w-fit text-sm font-semibold text-[#A2AEC2] transition hover:text-white"
        >
          View All (12)
        </a>
      </div>

      {/* Campaign List */}
      <div className="space-y-4">
        {campaigns.map((campaign) => {
          const initials = campaign.name
            .split(" ")
            .slice(0, 2)
            .map((word) => word[0])
            .join("")
            .toUpperCase();

          const isActive = campaign.status === "Active";

          return (
            <div
              key={campaign.id}
              className="flex flex-col gap-4 rounded-2xl border border-[#252B3A] bg-[#151925] p-4 transition hover:border-[#39445B] sm:flex-row sm:items-center sm:justify-between"
            >
              {/* Campaign Details */}
              <div className="flex min-w-0 items-center gap-4">

                {/* Initials Icon */}
                <div
                  className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border text-sm font-bold ${
                    isActive
                      ? "border-[#252B3A] bg-white text-black"
                      : "border-[#30394D] bg-[#1C2537] text-white"
                  }`}
                >
                  {initials}
                </div>

                {/* Name and Description */}
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold text-white sm:text-base">
                    {campaign.name}
                  </h3>

                  <p className="mt-1 text-xs text-[#9CAFCB] sm:text-sm">
                    {campaign.platform} • {campaign.posts} Posts
                  </p>

                  <p className="mt-1 text-xs text-[#71809A]">
                    {campaign.startDate} – {campaign.endDate}
                  </p>
                </div>
              </div>

              {/* Status */}
              <div className="flex shrink-0 sm:justify-end">
                <span
                  className={`rounded-md border px-3 py-1 text-xs font-medium ${
                    isActive
                      ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                      : "border-[#3A4052] bg-[#252B3A] text-[#A2AEC2]"
                  }`}
                >
                  {campaign.status}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
