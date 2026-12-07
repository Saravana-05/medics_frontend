import AssignmentOptions from "./AssignmentOptions";
import HistoryEditor from "./HistoryEditor";
import { fullName } from "./personnelUtils";

const historyTabs = [
  ["designation", "Designation History"],
  ["qualification", "Qualification History"],
  ["assignment", "Work Assignment Options"],
];

export default function HistoryPanel({
  profile, tab, setTab, closeControl, editing, hasSelection, saveHistory, lookups, openPicker, assignment,
}) {
  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col rounded border border-slate-300 bg-white">
      <header className="flex items-center justify-between gap-2 rounded-t bg-[#ef655e] px-3 py-2">
        <h2 className="text-sm font-bold text-slate-950">Profile History &amp; Work Assignment Options</h2>
        {closeControl}
      </header>
      <div role="group" aria-label="Profile history views" className="grid grid-cols-3 border-b border-slate-200">
        {historyTabs.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}
            className={`border-b-2 px-1 py-2 text-xs font-semibold ${tab === key ? "border-[#e6655e] bg-rose-50 text-rose-900" : "border-transparent bg-slate-50 text-slate-700 hover:bg-slate-100"}`}>
            {label}
          </button>
        ))}
      </div>
      <div className="min-h-0 overflow-auto p-2">
        {profile.name && <p className="mb-2 text-xs font-semibold text-slate-600">{fullName(profile)} · {profile.staffId}</p>}
        {historyTabs.slice(0, 2).map(([kind]) => (
          <div key={kind} hidden={tab !== kind}>
            <HistoryEditor key={`${profile.staffId}-${editing}`} kind={kind} profile={profile}
              canEdit={hasSelection && !editing} saveHistory={saveHistory} lookups={lookups} openPicker={openPicker} />
          </div>
        ))}
        {tab === "assignment" && <AssignmentOptions profile={profile} editing={editing}
          hasSelection={hasSelection} lookups={lookups} openPicker={openPicker} {...assignment} />}
      </div>
    </section>
  );
}
