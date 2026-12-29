
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Loader2,
  Building2,
} from "lucide-react";

import { importCompanyContents } from "../../services/companyContentService";

const initialForm = {
  type: "service",
  title: "",
  text: "",
  sourceName: "",
  sourceUrl: "",
};

export default function AddCompanyContent() {
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const inputClass =
    "w-full rounded-lg border border-[#252B3A] bg-[#191E2B] px-4 py-3 text-sm text-white outline-none placeholder:text-[#71809A] transition focus:border-[#47536B]";

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.title.trim() || !form.text.trim()) {
      setError("Title and description are required.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        type: form.type,
        title: form.title.trim(),
        text: form.text.trim(),
        sourceName: form.sourceName.trim() || "Manually Added",
        sourceUrl: form.sourceUrl.trim(),
        imageRefs: [],
      };

      const result = await importCompanyContents([payload]);

      // Check for record-level failures if the API reports them.
      if (result?.failed?.length > 0 && !result.created && !result.updated) {
        throw new Error(
          result.failed[0]?.message || "Company information could not be saved."
        );
      }

      navigate("/dashboard/company-content");
    } catch (err) {
      setError(
        err.message || "Failed to add company information."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl">

      {/* Page Header */}
      <div className="mb-8">

        <button
          type="button"
          onClick={() => navigate("/dashboard/company-content")}
          className="mb-5 flex items-center gap-2 text-sm font-medium text-[#8491A8] transition hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to Company Data
        </button>

        <div className="flex items-start gap-3">
          <div className="rounded-xl border border-purple-500/20 bg-purple-500/10 p-3">
            <Building2 size={23} className="text-purple-400" />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-white">
              Add Company Information
            </h1>

            <p className="mt-2 text-sm leading-6 text-[#8491A8]">
              Add company details, services, projects and other
              information to your company knowledge base.
            </p>
          </div>
        </div>
      </div>

      {/* Main Form Section */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#252B3A] bg-[#111722] p-5 sm:p-8"
      >

        {/* Section Heading */}
        <div className="mb-7 border-b border-[#252B3A] pb-5">
          <h2 className="text-base font-semibold text-white">
            Basic Information
          </h2>

          <p className="mt-1 text-sm text-[#8491A8]">
            Enter the information that will be used as a reference
            for AI-generated marketing content.
          </p>
        </div>

        <div className="space-y-6">

          {/* Information Type */}
          <div>
            <label
              htmlFor="type"
              className="mb-2 block text-sm font-medium text-white"
            >
              Information Type <span className="text-red-400">*</span>
            </label>

            <select
              id="type"
              name="type"
              value={form.type}
              onChange={handleChange}
              required
              className={inputClass}
            >
              <option value="profile">Company Profile</option>
              <option value="service">Service</option>
              <option value="project">Project</option>
              <option value="blog">Blog</option>
              <option value="other">Other</option>
            </select>

            <p className="mt-2 text-xs text-[#71809A]">
              Select the category that best describes this information.
            </p>
          </div>

          {/* Title */}
          <div>
            <label
              htmlFor="title"
              className="mb-2 block text-sm font-medium text-white"
            >
              Title <span className="text-red-400">*</span>
            </label>

            <input
              id="title"
              type="text"
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="e.g. Web Development Services"
              maxLength={200}
              required
              className={inputClass}
            />
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="text"
              className="mb-2 block text-sm font-medium text-white"
            >
              Description <span className="text-red-400">*</span>
            </label>

            <textarea
              id="text"
              name="text"
              value={form.text}
              onChange={handleChange}
              placeholder="Enter detailed information about your company, service or project..."
              rows={7}
              required
              className={`${inputClass} resize-y`}
            />

            <p className="mt-2 text-xs text-[#71809A]">
              Provide accurate and detailed information for better AI content generation.
            </p>
          </div>

        </div>

        {/* Source Information */}
        <div className="mb-7 mt-9 border-b border-[#252B3A] pb-5">
          <h2 className="text-base font-semibold text-white">
            Source Information
          </h2>

          <p className="mt-1 text-sm text-[#8491A8]">
            Provide the source of this information for reference.
          </p>
        </div>

        <div className="space-y-6">

          {/* Source Name */}
          <div>
            <label
              htmlFor="sourceName"
              className="mb-2 block text-sm font-medium text-white"
            >
              Source Name
            </label>

            <input
              id="sourceName"
              type="text"
              name="sourceName"
              value={form.sourceName}
              onChange={handleChange}
              placeholder="e.g. Nex Minds Official Website"
              className={inputClass}
            />
          </div>

          {/* Source URL */}
          <div>
            <label
              htmlFor="sourceUrl"
              className="mb-2 block text-sm font-medium text-white"
            >
              Source URL
            </label>

            <input
              id="sourceUrl"
              type="url"
              name="sourceUrl"
              value={form.sourceUrl}
              onChange={handleChange}
              placeholder="https://thenexminds.in/"
              className={inputClass}
            />
          </div>

        </div>

        {/* Approval Information */}
        <div className="mt-8 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-amber-400" />

            <div>
              <h3 className="text-sm font-semibold text-amber-400">
                Pending Approval
              </h3>

              <p className="mt-1 text-sm leading-6 text-[#A2AEC2]">
                Newly added information will be submitted for
                administrator review. It can only be used for
                AI content generation after approval.
              </p>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/5 p-4">
            <p className="text-sm text-red-400">
              {error}
            </p>
          </div>
        )}

        {/* Form Actions */}
        <div className="mt-8 flex flex-col-reverse justify-end gap-3 border-t border-[#252B3A] pt-6 sm:flex-row">

          <button
            type="button"
            onClick={() => navigate("/dashboard/company-content")}
            disabled={saving}
            className="rounded-lg border border-[#252B3A] bg-[#111722] px-5 py-2.5 text-sm font-medium text-[#A2AEC2] transition hover:bg-[#1B2637] hover:text-white disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving}
            className="flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#090A0E] transition-all duration-200 ease-in-out hover:bg-[#D1D5DB] hover:shadow-lg hover:shadow-white/10 active:scale-[0.98]"
          >
            {saving ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Plus size={16} />
                Save content
              </>
            )}
          </button>

        </div>

      </form>
    </div>
  );
}
