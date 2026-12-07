export function Action({ children, primary, danger, type = "button", ...props }) {
  const color = primary ? "bg-teal-800 text-white border-teal-800" : danger
    ? "bg-white text-red-700 border-red-200" : "bg-white text-slate-800 border-slate-300";
  return (
    <button type={type} className={`inline-flex min-h-7 shrink-0 items-center justify-center gap-1 rounded border px-2 py-1 text-xs font-semibold hover:brightness-95 disabled:cursor-default disabled:opacity-50 ${color}`} {...props}>
      {children}
    </button>
  );
}

export function Field({ label, value = "", editing = false, options, onChange, ...props }) {
  const classes = `h-8 w-full min-w-0 rounded border border-slate-300 px-2 text-xs text-slate-900 ${editing ? "bg-white" : "bg-slate-100"}`;
  return (
    <label className="grid min-w-0 gap-1 text-xs font-medium text-slate-700">
      <span>{label}</span>
      {options ? (
        <select className={classes} value={value} disabled={!editing} onChange={(event) => onChange(event.target.value)} {...props}>
          <option value="">Select</option>
          {options.map((option) => {
            const { value, label, disabled } = typeof option === "string" ? { value: option, label: option } : option;
            return <option key={value} value={value} disabled={disabled}>{label}</option>;
          })}
        </select>
      ) : <input className={classes} value={value} readOnly={!editing} onChange={onChange && ((event) => onChange(event.target.value))} {...props} />}
    </label>
  );
}

export function Section({ title, action, children }) {
  return (
    <section className="min-w-0 rounded border border-slate-200">
      <header className="flex min-h-8 items-center justify-between gap-2 border-b border-teal-100 bg-teal-50 px-2 py-1">
        <h3 className="text-xs font-bold text-teal-900">{title}</h3>
        {action}
      </header>
      <div className="grid gap-2 p-2">{children}</div>
    </section>
  );
}
