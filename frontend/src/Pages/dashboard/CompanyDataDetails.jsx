import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  ExternalLink,
  RefreshCw,
  Image as ImageIcon,
  FileText,
} from "lucide-react";

import { getCompanyContentById } from "../../services/companyContentService";
import CompanyContentActions from "../../components/companyData/CompanyContentActions";

export default function CompanyDataDetails() {
  const { id } = useParams();
  // Saved by Login.jsx. This only controls what is shown.
  const isAdmin = JSON.parse(localStorage.getItem("user") || "{}").role === "admin";

  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch selected company content
  useEffect(() => {
    const fetchContent = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getCompanyContentById(id);

        if (!data) {
          throw new Error("Company content not found.");
        }

        setContent(data);
      } catch (err) {
        setError(err.message || "Failed to fetch company content.");
      } finally {
        setLoading(false);
      }
    };

    fetchContent();
  }, [id]);

  // Format dates
  const formatDate = (date) => {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not available";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  // Resolve image URLs from supported image reference formats
  const getImageUrl = (image) => {
    if (typeof image === "string") return image;

    if (image && typeof image === "object") {
      return image.url || image.imageUrl || image.src || "";
    }

    return "";
  };

  const statusStyles = {
    approved: "bg-emerald-500/10 text-emerald-400",
    pending: "bg-amber-500/10 text-amber-400",
    rejected: "bg-red-500/10 text-red-400",
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-[#A2AEC2]">
          <RefreshCw size={20} className="animate-spin" />
          Loading company content...
        </div>
      </div>
    );
  }

  if (error || !content) {
    return (
      <div className="rounded-xl border border-red-500/20 bg-[#111722] p-8 text-center">
        <p className="text-red-400">
          {error || "Company content not found."}
        </p>

        <Link
          to="/dashboard/company-content"
          className="mt-5 inline-flex items-center gap-2 text-sm text-white hover:text-[#A2AEC2]"
        >
          <ArrowLeft size={16} />
          Back to Company Data
        </Link>
      </div>
    );
  }

  const images = (content.imageRefs || [])
    .map(getImageUrl)
    .filter(Boolean);

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div>
        <Link
          to="/dashboard/company-content"
          className="mb-2 inline-flex items-center gap-2 text-sm text-[#8491A8] transition hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to Company Data
        </Link>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[3fr_2fr]">

        {/* LEFT: Content Information */}
        <div className="space-y-6 rounded-xl border border-[#252B3A] bg-[#111722] p-6">

          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-white">
                {content.title || "Untitled Content"}
              </h2>
            </div>

            <span
              className={`rounded-full px-4 py-2 text-sm font-medium capitalize ${
                statusStyles[content.status] ||
                "bg-[#1B2637] text-[#A2AEC2]"
              }`}
            >
              {content.status || "Unknown"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-md bg-[#1B2637] px-3 py-1.5 text-xs capitalize text-[#A2AEC2]">
              {content.type || "Other"}
            </span>
          </div>

          {/* Content Description */}
          <div className="border-t border-[#252B3A] pt-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
              <FileText size={17} />
              Content Description
            </h3>

            <p className="whitespace-pre-wrap text-sm leading-7 text-[#A2AEC2]">
              {content.text || "No description available."}
            </p>
          </div>

          {/* Source Information */}
          <div className="border-t border-[#252B3A] pt-5">
            <h3 className="mb-4 text-sm font-semibold text-white">
              Source Information
            </h3>

            <div className="space-y-4">
              <div>
                <p className="text-xs text-[#71809A]">
                  Source Name
                </p>

                <p className="mt-1 text-sm text-[#A2AEC2]">
                  {content.sourceName || "Unknown source"}
                </p>
              </div>

              <div>
                <p className="text-xs text-[#71809A]">
                  Source URL
                </p>

                {content.sourceUrl ? (
                  <a
                    href={content.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-2 break-all text-sm text-blue-400 hover:text-blue-300"
                  >
                    {content.sourceUrl}
                    <ExternalLink size={14} />
                  </a>
                ) : (
                  <p className="mt-1 text-sm text-[#A2AEC2]">
                    Not available
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Approval actions for admins, a notice for editors */}
          {content.status === "pending" && !isAdmin && (
            <p className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-400">
              You cannot use this content until an admin approves it.
            </p>
          )}

          {content.status === "pending" && isAdmin && (
            <div className="rounded-xl border border-[#252B3A] bg-[#0C0F17] p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Review Company Content
                  </h3>

                  <p className="mt-1 text-xs text-[#8491A8]">
                    Review this information before approving it for AI content generation.
                  </p>
                </div>

                <CompanyContentActions
                  contentId={content._id}
                  status={content.status}
                  onStatusChange={(newStatus) => {
                    setContent((prev) => ({
                      ...prev,
                      status: newStatus,
                    }));
                  }}
                />
              </div>
            </div>
          )}

          {/* Record Information */}
          <div className="border-t border-[#252B3A] pt-5">
            <h3 className="mb-4 text-sm font-semibold text-white">
              Record Information
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

              <div>
                <p className="text-xs text-[#71809A]">
                  Created At
                </p>
                <p className="mt-1 text-sm text-[#A2AEC2]">
                  {formatDate(content.createdAt)}
                </p>
              </div>

              <div>
                <p className="text-xs text-[#71809A]">
                  Last Updated
                </p>
                <p className="mt-1 text-sm text-[#A2AEC2]">
                  {formatDate(content.updatedAt)}
                </p>
              </div>

              <div>
                <p className="text-xs text-[#71809A]">
                  Last Synced
                </p>
                <p className="mt-1 text-sm text-[#A2AEC2]">
                  {formatDate(content.lastSyncedAt)}
                </p>
              </div>

              <div>
                <p className="text-xs text-[#71809A]">
                  Edited By Admin
                </p>
                <p className="mt-1 text-sm text-[#A2AEC2]">
                  {content.editedByAdmin ? "Yes" : "No"}
                </p>
              </div>

            </div>
          </div>
        </div>

        {/* RIGHT: Images */}
        <div className="rounded-xl border border-[#252B3A] bg-[#111722] p-6">

          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Content Images
              </h2>

              <p className="mt-1 text-xs text-[#8491A8]">
                Images associated with this record
              </p>
            </div>

            <span className="rounded-md bg-[#1B2637] px-2.5 py-1 text-xs text-[#A2AEC2]">
              {images.length} Images
            </span>
          </div>

          {images.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
              {images.map((image, index) => (
                <div
                  key={`${image}-${index}`}
                  className="overflow-hidden rounded-lg border border-[#252B3A] bg-[#0C0F17]"
                >
                  <img
                    src={image}
                    alt={`${content.title || "Company content"} - Image ${index + 1}`}
                    className="h-48 w-full object-cover transition duration-300 hover:scale-105"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex min-h-[280px] flex-col items-center justify-center rounded-lg border border-dashed border-[#30394B] bg-[#0C0F17] px-4 text-center">
              <div className="mb-3 rounded-full bg-[#1B2637] p-4">
                <ImageIcon size={28} className="text-[#8491A8]" />
              </div>

              <h3 className="text-sm font-medium text-white">
                No Images Available
              </h3>

              <p className="mt-2 max-w-xs text-xs leading-5 text-[#71809A]">
                There are currently no images associated with this company content.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}