export default function StatCard({
  title,
  value,
  change,
  description,
  icon: Icon,
  iconColor,
  iconBg,
}) {
  return (
    <div className="rounded-xl border border-[#252B3A] bg-[#111722] p-5 transition duration-200 hover:border-[#3B4963]">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-[#8491A8]">
            {title}
          </p>

          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white">
            {value}
          </h2>
        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconBg}`}
        >
          <Icon size={21} className={iconColor} />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {change && (
          <span className="text-xs font-semibold text-emerald-400">
            {change}
          </span>
        )}

        <span className="text-xs text-[#71809A]">
          {description}
        </span>
      </div>
    </div>
  );
}
