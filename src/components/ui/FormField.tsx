export function Field({
  label,
  name,
  type = "text",
  required = false,
  placeholder,
  defaultValue,
  inputMode,
  maxLength,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
  defaultValue?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  maxLength?: number;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-adm-ink">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      <input
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        defaultValue={defaultValue}
        inputMode={inputMode}
        maxLength={maxLength}
        className="h-11 w-full rounded-xl border border-[#d3dae4] bg-white px-3.5 text-[15px] text-adm-ink placeholder:text-[#8f9aab] transition-colors hover:border-[#b4bfce] focus:border-adm-blue focus:outline-none focus:ring-3 focus:ring-adm-blue/15"
      />
    </label>
  );
}

export function SelectField({
  label,
  name,
  options,
  required = false,
  defaultValue,
  onChange,
}: {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  required?: boolean;
  defaultValue?: string;
  onChange?: React.ChangeEventHandler<HTMLSelectElement>;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-adm-ink">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      <select
        name={name}
        required={required}
        defaultValue={defaultValue}
        onChange={onChange}
        className="h-11 w-full rounded-xl border border-[#d3dae4] bg-white px-3.5 text-[15px] text-adm-ink placeholder:text-[#8f9aab] transition-colors hover:border-[#b4bfce] focus:border-adm-blue focus:outline-none focus:ring-3 focus:ring-adm-blue/15"
      >
        <option value="">เลือก...</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function CheckboxField({
  label,
  name,
  required = false,
  defaultChecked = false,
}: {
  label: string;
  name: string;
  required?: boolean;
  defaultChecked?: boolean;
}) {
  return (
    <label className="flex items-center gap-2 text-sm font-medium text-adm-ink">
      <input
        type="checkbox"
        name={name}
        required={required}
        defaultChecked={defaultChecked}
        className="h-4 w-4 rounded border-slate-300 accent-adm-blue"
      />
      {label}
      {required && <span className="text-red-500">*</span>}
    </label>
  );
}
