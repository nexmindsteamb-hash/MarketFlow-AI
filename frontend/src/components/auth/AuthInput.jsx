
export default function AuthInput({
  label,
  type = "text",
  name,
  placeholder,
  value,
  onChange,
  required = true,
  error,
}) {
  return (
    <div>
      {label && (
        <label
          htmlFor={name}
          className="mb-1.5 block text-sm font-medium text-white"
        >
          {label}
        </label>
      )}

      <input
        id={name}
        type={type}
        name={name}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        required={required}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-lg border bg-[#0B0F17] px-3.5 py-2 text-sm text-white outline-none transition placeholder:text-[#8491A8]/60 focus:border-[#3B82F6]/60 ${
          error ? "border-red-500" : "border-[#252B3A]"
        }`}
      />

      {error && (
        <p className="mt-1 text-xs text-red-400">{error}</p>
      )}
    </div>
  );
}
