import { useEffect, useRef, useState } from "react";
import { masterLookups } from "../../../data/personnelLookups";
import { Action, Field } from "./controls";

const lookupLabels = { courseName: "Course Name", clinicalField: "Clinical Field", clinicalDivision: "Clinical Division" };

export default function LookupPicker({ lookupKey, lookups, onSave, onClose }) {
  const dialog = useRef(null);
  const [picked, setPicked] = useState(() => lookups.picked[lookupKey] ?? []);
  const [custom, setCustom] = useState(() => lookups.custom[lookupKey] ?? []);
  const [query, setQuery] = useState("");
  const [label, setLabel] = useState("");
  const [longName, setLongName] = useState("");
  const [error, setError] = useState("");
  const entries = [...masterLookups[lookupKey], ...custom];

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  const toggle = (value) => setPicked((current) => current.includes(value)
    ? current.filter((item) => item !== value)
    : [...current, value]);
  const create = () => {
    const name = label.trim();
    if (!name || name.includes(";")) {
      setError("Enter a name without semicolons.");
      return;
    }
    if (entries.some(({ label }) => label.toLowerCase() === name.toLowerCase())) {
      setError("This name is already in the Master list. Select it above.");
      return;
    }
    setCustom([...custom, { label: name, ...(lookupKey === "courseName" ? { longName: longName.trim() || name } : {}) }]);
    setPicked([...picked, name]);
    setLabel("");
    setLongName("");
    setQuery("");
    setError("");
  };

  return (
    <dialog ref={dialog} aria-label={`Pick ${lookupLabels[lookupKey]}`} onCancel={onClose}
      className="m-auto max-h-[90dvh] w-[min(94vw,34rem)] overflow-auto rounded bg-white p-4 text-slate-900 shadow-xl backdrop:bg-slate-950/45">
      <h3 className="mb-2 font-bold">Pick {lookupLabels[lookupKey]}</h3>
      <Field label="Search Master list" editing value={query} onChange={setQuery} />
      <div className="my-2 max-h-48 space-y-1 overflow-auto rounded border border-slate-200 p-2">
        {entries.filter(({ label }) => label.toLowerCase().includes(query.trim().toLowerCase())).map(({ label }) => (
          <label className="flex items-center gap-2 text-xs" key={label}>
            <input type="checkbox" checked={picked.includes(label)} onChange={() => toggle(label)} /> {label}
          </label>
        ))}
      </div>
      <p className="mb-2 text-xs text-slate-600">{picked.length} selected for this hospital's dropdown.</p>
      <div className="grid gap-2 rounded border border-slate-200 p-2">
        <h4 className="text-sm font-semibold">Create in Pick</h4>
        <Field label="New item name" editing value={label} onChange={setLabel} />
        {lookupKey === "courseName" && <Field label="Course long name" editing value={longName} onChange={setLongName} />}
        <div><Action onClick={create}>Create item</Action></div>
      </div>
      {error && <p className="mt-2 text-xs text-red-700" role="alert">{error}</p>}
      <div className="mt-3 flex justify-end gap-2">
        <Action onClick={onClose}>Cancel</Action>
        <Action primary onClick={() => {
          try { onSave(picked, custom); }
          catch (error) { setError(error.message); }
        }}>Save picks</Action>
      </div>
    </dialog>
  );
}

