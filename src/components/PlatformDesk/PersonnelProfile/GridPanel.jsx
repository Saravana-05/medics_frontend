import { useState } from "react";
import { Activity, BriefcaseBusiness, Cross, LayoutGrid, Pill, Search, Stethoscope, Wrench } from "lucide-react";
import { personnelDisciplines, workStatuses } from "../../../data/personnelMockData";
import { latestDesignation, searchPersonnel } from "./personnelUtils";

const tiles = [
  [LayoutGrid, "bg-teal-50 text-teal-800"], [Stethoscope, "bg-emerald-50 text-emerald-800"],
  [Cross, "bg-rose-50 text-rose-800"], [Activity, "bg-violet-50 text-violet-800"],
  [Stethoscope, "bg-blue-50 text-blue-800"], [Pill, "bg-amber-50 text-amber-800"],
  [BriefcaseBusiness, "bg-slate-100 text-slate-700"], [Wrench, "bg-sky-50 text-sky-900"],
];
const disciplines = ["All Discipline", ...personnelDisciplines];
const columns = ["S.No.", "Name", "Initial", "Designation", "Qualified Discipline", "Staff ID", "Work Status", "Assigned To", "Phone-1"];

export default function GridPanel({ profiles, selectedId, editing, selectProfile, closeControl }) {
  const [discipline, setDiscipline] = useState(disciplines[0]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const results = profiles.filter((profile) => (discipline === disciplines[0] || profile.discipline === discipline)
    && (!status || profile.workStatus === status)
    && (searchPersonnel(profile, query) || latestDesignation(profile).toLowerCase().includes(query.trim().toLowerCase())));

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col rounded border border-slate-300 bg-white">
      <header className="flex flex-wrap items-center justify-between gap-2 rounded-t bg-[#669ab7] px-3 py-2">
        <h2 className="font-bold text-slate-950">Grid Data</h2>
        <div className="flex min-w-0 flex-wrap items-center gap-1">
          <select aria-label="Filter by work status" className="h-7 max-w-full rounded bg-white px-1 text-xs" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">Filter</option>
            {workStatuses.map((option) => <option key={option}>{option}</option>)}
          </select>
          <label className="flex h-7 items-center gap-1 rounded bg-white px-1.5">
            <Search size={13} aria-hidden="true" />
            <input className="w-24 text-xs" aria-label="Search Entries" placeholder="Search Entries" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          {closeControl}
        </div>
      </header>
      <div className="border-b border-slate-200 p-2">
        <h3 className="mb-1 text-xs font-bold">Qualified Discipline</h3>
        <div className="flex gap-1 overflow-x-auto pb-1">
          {disciplines.map((label, index) => {
            const [Icon, color] = tiles[index];
            const count = index === 0 ? profiles.length : profiles.filter((entry) => entry.discipline === label).length;
            return (
              <button type="button" key={label} aria-pressed={discipline === label} onClick={() => setDiscipline(label)}
                className={`grid min-h-21 w-17 shrink-0 place-items-center gap-0.5 rounded border px-1 py-1 text-center text-[10px] leading-tight ${color} ${discipline === label ? "border-current ring-1 ring-inset" : "border-slate-200 hover:brightness-95"}`}>
                <Icon size={19} aria-hidden="true" /><span>{label}</span><strong>{count}</strong>
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex justify-between gap-2 border-b border-slate-200 bg-slate-50 px-2 py-2 text-xs">
        <h3 className="font-bold">Staff Profile - Records</h3>
        <span aria-live="polite">{results.length} / {profiles.length}</span>
      </div>
      {editing && <p className="border-b border-amber-100 bg-amber-50 px-2 py-1 text-xs text-amber-900">Save or cancel changes to select another record.</p>}
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full border-collapse whitespace-nowrap text-left text-xs">
          <thead className="sticky top-0 bg-slate-200 text-slate-800">
            <tr>{columns.map((column) => <th scope="col" key={column} className="px-2 py-2">{column}</th>)}</tr>
          </thead>
          <tbody>
            {results.map((profile, index) => (
              <tr key={profile.staffId} aria-selected={selectedId === profile.staffId}
                onClick={editing ? undefined : () => selectProfile(profile.staffId)}
                className={`border-b border-slate-200 ${editing ? "" : "cursor-pointer hover:bg-teal-50"} ${selectedId === profile.staffId ? "bg-teal-100" : "even:bg-slate-50"}`}>
                <td className="px-2 py-2">{index + 1}</td>
                <td className="px-2 py-2">
                  <button type="button" disabled={editing} className="text-left font-medium" onClick={(event) => {
                    event.stopPropagation();
                    selectProfile(profile.staffId);
                  }}>{profile.name}</button>
                </td>
                {[profile.initial, latestDesignation(profile), profile.discipline, profile.staffId, profile.workStatus, profile.assignedTo, profile.phone1]
                  .map((value, position) => <td key={columns[position + 2]} className="px-2 py-2">{value || "-"}</td>)}
              </tr>
            ))}
            {results.length === 0 && <tr><td colSpan={columns.length} className="p-3 text-slate-600">No matching personnel records.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
