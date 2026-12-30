import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  RefreshCw,
  ExternalLink,
  Building2,
  FileText,
  Search,
  Plus,
} from "lucide-react";

import { getCompanyContents } from "../../services/companyContentService";
import CompanyContentActions from "../../components/companyData/CompanyContentActions";

const filters = [
  { label: "All", value: "all" },
  { label: "Profile", value: "profile" },
  { label: "Service", value: "service" },
  { label: "Project", value: "project" },
  { label: "Blog", value: "blog" },
  { label: "Other", value: "other" },
];

export default function CompanyData() {
  const navigate = useNavigate();
  // Saved by Login.jsx. This only controls what is shown.
  const isAdmin = JSON.parse(localStorage.getItem("user") || "{}").role === "admin";

  const [contents, setContents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch company content from backend
  const fetchCompanyContents = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getCompanyContents();

      setContents(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Failed to load company data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCompanyContents();
  }, [fetchCompanyContents]);

  // Check whether content belongs to selected category
  const matchesFilter = (item, filterValue) => {
    const type = item.type?.toLowerCase();

    if (filterValue === "all") return true;

    if (filterValue === "other") {
      return !["profile", "service", "project", "blog"].includes(type);
    }

    return type === filterValue;
  };

  // Count records for each category
  const getFilterCount = (filterValue) => {
    return contents.filter((item) =>
      matchesFilter(item, filterValue)
    ).length;
  };

  // Filter content by category and search query
  const filteredContents = contents.filter((item) => {
    const searchableText = [
      item.title,
      item.text,
      item.type,
      item.sourceName,
      item.status,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const matchesCategory = matchesFilter(item, activeFilter);
    const matchesSearch = searchableText.includes(
      searchQuery.trim().toLowerCase()
    );

    return matchesCategory && matchesSearch;
  });

  // Update status locally after successful API action
  const handleStatusChange = (contentId, newStatus) => {
    setContents((prev) =>
      prev.map((content) =>
        content._id === contentId
          ? { ...content, status: newStatus }
          : content
      )
    );
  };

  // Content Card
  const ContentCard = ({ item }) => (
    <div className="rounded-xl border border-[#252B3A] bg-[#111722] p-5 transition hover:border-white/30">

      {/* Card Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="break-words text-base font-semibold text-white">
            {item.title || "Untitled Content"}
          </h3>

          <span className="mt-2 inline-block rounded-md bg-[#1B2637] px-2.5 py-1 text-xs capitalize text-[#A2AEC2]">
            {item.type || "other"}
          </span>
        </div>

        {/* Status */}
        <span
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium capitalize ${
            item.status === "approved"
              ? "bg-emerald-500/10 text-emerald-400"
              : item.status === "pending"
              ? "bg-amber-500/10 text-amber-400"
              : item.status === "rejected"
              ? "bg-red-500/10 text-red-400"
              : "bg-[#1B2637] text-[#A2AEC2]"
          }`}
        >
          {item.status || "unknown"}
        </span>
      </div>

      {/* Content Description */}
      <p className="mt-4 line-clamp-3 whitespace-pre-wrap text-sm leading-6 text-[#A2AEC2]">
        {item.text || "No description available."}
      </p>

      {/* Card Footer */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#252B3A] pt-4">

        {/* Source Information */}
        <div>
          <p className="text-xs text-[#71809A]">Source</p>

          <p className="mt-1 text-sm text-[#A2AEC2]">
            {item.sourceName || "Unknown source"}
          </p>
        </div>

        {item.sourceUrl && (
          <a
            href={item.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs font-medium text-blue-400 transition hover:text-blue-300"
          >
            View Source
            <ExternalLink size={13} />
          </a>
        )}
      </div>

      {/* Card Actions */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">

        <button
          type="button"
          onClick={() =>
            navigate(`/dashboard/company-content/${item._id}`)
          }
          className="text-sm font-semibold text-white transition hover:text-[#A2AEC2]"
        >
          View Details <span className="ml-1">→</span>
        </button>

        {/* Approval actions for admins, a notice for editors */}
        {isAdmin ? (
          <CompanyContentActions
            contentId={item._id}
            status={item.status}
            variant="compact"
            onStatusChange={(newStatus) =>
              handleStatusChange(item._id, newStatus)
            }
          />
        ) : (
          item.status === "pending" && (
            <p className="w-full rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs text-amber-400">
              You cannot use this content until an admin approves it.
            </p>
          )
        )}
      </div>
    </div>
  );

  return (
    <div>

      {/* Page Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold">
            Company Data Management
          </h1>

          <p className="mt-2 text-sm text-[#8491A8]">
            Maintain accurate company information to support consistent
            and relevant AI content generation.
          </p>
        </div>

        {/* Header Actions */}
        <div className="flex flex-wrap items-center gap-3">

          {/* Navigate to separate Add Information page (admins only) */}
          {isAdmin && (
            <button
              type="button"
              onClick={() =>
                navigate("/dashboard/company-content/add")
              }
              className="flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#090A0E] transition-all duration-200 ease-in-out hover:bg-[#D1D5DB] hover:shadow-lg hover:shadow-white/10 active:scale-[0.98]"
            >
              <Plus size={16} />
              Add Information
            </button>
          )}

          {/* Refresh */}
          <button
            type="button"
            onClick={fetchCompanyContents}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-lg border border-[#252B3A] bg-[#111722] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#1B2637] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

        </div>
      </div>

      {/* Statistics */}
      {!loading && !error && contents.length > 0 && (
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">

          <div className="rounded-xl border border-[#252B3A] bg-[#111722] p-5">
            <p className="text-sm text-[#8491A8]">Total Records</p>
            <h3 className="mt-2 text-2xl font-bold">
              {contents.length}
            </h3>
          </div>

          <div className="rounded-xl border border-[#252B3A] bg-[#111722] p-5">
            <p className="text-sm text-[#8491A8]">Approved</p>
            <h3 className="mt-2 text-2xl font-bold text-emerald-400">
              {contents.filter((item) => item.status === "approved").length}
            </h3>
          </div>

          <div className="rounded-xl border border-[#252B3A] bg-[#111722] p-5">
            <p className="text-sm text-[#8491A8]">Pending Approval</p>
            <h3 className="mt-2 text-2xl font-bold text-amber-400">
              {contents.filter((item) => item.status === "pending").length}
            </h3>
          </div>

        </div>
      )}

      {/* Category Filters and Search */}
      <div className="mt-7 mb-7 flex flex-col gap-3 rounded-2xl border border-[#252B3A] bg-[#11141D] p-3 sm:flex-row sm:items-center sm:justify-between">

        <div className="flex flex-wrap items-center gap-2">
          {filters.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => setActiveFilter(filter.value)}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200 ${
                activeFilter === filter.value
                  ? "bg-white text-[#090A0E]"
                  : "bg-[#191E2B] text-[#A2AEC2] hover:bg-[#252B3A] hover:text-white"
              }`}
            >
              {filter.label}

              <span
                className={`text-xs ${
                  activeFilter === filter.value
                    ? "text-[#475569]"
                    : "text-[#71809A]"
                }`}
              >
                ({getFilterCount(filter.value)})
              </span>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search
            size={17}
            className="absolute top-1/2 left-3 -translate-y-1/2 text-[#71809A]"
          />

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search company content..."
            className="w-full rounded-xl border border-[#252B3A] bg-[#191E2B] py-2 pr-4 pl-10 text-sm text-white outline-none transition placeholder:text-[#71809A] focus:border-[#47536B]"
          />
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="flex min-h-60 flex-col items-center justify-center gap-3">
          <RefreshCw
            size={28}
            className="animate-spin text-blue-400"
          />
          <p className="text-sm text-[#8491A8]">
            Fetching company data...
          </p>
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-6 text-center">
          <p className="text-sm text-red-400">{error}</p>

          <button
            type="button"
            onClick={fetchCompanyContents}
            className="mt-4 rounded-lg bg-red-500/10 px-4 py-2 text-sm text-red-400 transition hover:bg-red-500/20"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && contents.length === 0 && (
        <div className="rounded-xl border border-[#252B3A] bg-[#111722] p-10 text-center">
          <Building2
            size={32}
            className="mx-auto text-[#71809A]"
          />

          <h3 className="mt-4 font-semibold text-white">
            No company data found
          </h3>

          <p className="mt-2 text-sm text-[#8491A8]">
            Company information will appear here once it is added.
          </p>
        </div>
      )}

      {/* Filtered Content */}
      {!loading && !error && contents.length > 0 && (
        <>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">
              {filters.find(
                (filter) => filter.value === activeFilter
              )?.label} Content
            </h2>

            <p className="text-xs text-[#8491A8]">
              {filteredContents.length} records found
            </p>
          </div>

          {filteredContents.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {filteredContents.map((item) => (
                <ContentCard key={item._id} item={item} />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-[#252B3A] bg-[#111722] p-10 text-center">
              <FileText
                size={32}
                className="mx-auto text-[#71809A]"
              />

              <h3 className="mt-4 font-semibold text-white">
                No content found
              </h3>

              <p className="mt-2 text-sm text-[#8491A8]">
                {searchQuery
                  ? "Try searching with a different keyword."
                  : "There is no content available in this category yet."}
              </p>
            </div>
          )}
        </>
      )}

    </div>
  );
}