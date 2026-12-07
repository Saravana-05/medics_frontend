import { useState } from "react";
import { personnelDisciplines } from "../../../data/personnelMockData";
import { removePersonnelDocument, storePersonnelDocument } from "../../../services/personnelDocumentService";
import { Action, Field } from "./controls";
import HistoryDocument from "./HistoryDocument";
import { lookupEntries, pickedOptions } from "./lookupUtils";
import { dateFromDisplay, displayDate, sortHistory } from "./personnelUtils";

const appointmentTypes = ["Joined", "Appointed", "Promoted"];
const classifications = ["Doctor", "Medical Director", "Senior Nurse", "Nurse", "Allied Staff", "Admin", "Support"];
const qualificationFields = [
  ["discipline", "Qualified Discipline", personnelDisciplines],
  ["fieldOfStudy", "Field Of Study", ["General Medicine", "Surgery", "Paediatrics", "Nursing", "Dental Science", "Pharmacy", "Physiotherapy", "Hospital Management", "Other"]],
  ["courseLevel", "Course Level", ["Certificate", "Diploma", "Undergraduate", "Postgraduate", "Doctorate", "Fellowship"]],
  ["courseName", "Course Name"],
  ["courseLongName", "Course Long Name"],
  ["duration", "Course Duration", ["6 months", "1 year", "2 years", "3 years", "4 years", "4.5 years", "5 years", "5.5 years", "6 years"]],
  ["authority", "Regulatory Authority", ["National Medical Commission", "Indian Nursing Council", "Dental Council of India", "Pharmacy Council of India", "State Medical Council", "Other"]],
  ["institution", "Institution"],
];

const discardDocument = (reference) => {
  if (reference) removePersonnelDocument(reference).catch((error) => console.warn("Could not remove unused personnel document", error));
};

export default function HistoryEditor({ kind, profile, canEdit, saveHistory, lookups, openPicker }) {
  const designation = kind === "designation";
  const historyKey = designation ? "designationHistory" : "qualificationHistory";
  const sequenceKey = designation ? "appointmentDocumentSequence" : "qualificationDocumentSequence";
  const titleKey = designation ? "designation" : "qualification";
  const title = designation ? "Designation" : "Qualification";
  const dateLabel = designation ? "Appt. Date" : "Qualified Date";
  const entries = profile[historyKey];
  const sorted = sortHistory(entries);
  const [activeIndex, setActiveIndex] = useState(null);
  const [editor, setEditor] = useState(null);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const selectedIndex = activeIndex === -1 || (activeIndex != null && entries[activeIndex]) ? activeIndex : sorted[0]?.index;
  const selected = entries[selectedIndex];
  const record = editor ?? selected ?? {};
  const editing = Boolean(editor) && canEdit;
  const isNew = editor && selectedIndex === -1;
  const documentSequence = (!isNew && selected?.document?.sequence)
    || 1 + Math.max(profile[sequenceKey] ?? 0, ...entries.map(({ document }) => document?.sequence ?? 0));
  const standardizedFilename = `${profile.staffId.replace(/[^\w-]/g, "_")}_${designation ? "APPT" : "QUAL"}_${String(documentSequence).padStart(2, "0")}.pdf`;
  const update = (key, value) => setEditor((current) => ({ ...current, [key]: value }));

  const start = (create) => {
    setFile(null);
    setError("");
    setActiveIndex(create ? -1 : selectedIndex);
    setEditor(create
      ? (designation ? { type: "Appointed" } : { discipline: profile.discipline })
      : { ...selected, date: displayDate(selected.date) });
  };

  const cancel = () => {
    setActiveIndex((index) => index === -1 ? null : index);
    setEditor(null);
    setFile(null);
    setError("");
  };

  const save = async (event) => {
    event.preventDefault();
    if (!editing || busy) return;
    const date = dateFromDisplay(editor.date ?? "");
    const name = editor[titleKey]?.trim();
    if (!name || !date || (designation ? !editor.roleClassification || !editor.type : !editor.discipline)) {
      setError(`Enter ${title}, a valid ${dateLabel} in DD-MM-YYYY format, and ${designation ? "Role Classification and Appt. Type." : "Qualified Discipline."}`);
      return;
    }
    setBusy(true);
    setError("");
    let attachment;
    try {
      if (file) attachment = await storePersonnelDocument(file, standardizedFilename, documentSequence);
      const next = { ...editor, [titleKey]: name, date, ...(attachment ? { document: attachment } : {}) };
      const updated = [...entries];
      const index = isNew ? updated.length : selectedIndex;
      updated[index] = next;
      saveHistory(profile.staffId, historyKey, entries, updated, attachment ? {
        [sequenceKey]: Math.max(profile[sequenceKey] ?? 0, documentSequence),
      } : {});
      if (attachment && !isNew) discardDocument(selected?.document);
      setActiveIndex(index);
      cancel();
    } catch (error) {
      discardDocument(attachment);
      setError(error.message || "The history record could not be saved.");
    } finally {
      setBusy(false);
    }
  };

  const remove = () => {
    if (!selected || !window.confirm(`Delete this ${title.toLowerCase()} history record?`)) return;
    try {
      saveHistory(profile.staffId, historyKey, entries, entries.filter((_, index) => index !== selectedIndex));
      discardDocument(selected.document);
      setActiveIndex(null);
      setError("");
    } catch (error) {
      setError(error.message || "The history record could not be deleted.");
    }
  };

  const field = (key, label, props) => (
    <Field label={label} value={key === "date" && !editing ? displayDate(record.date) : record[key]}
      editing={editing && !busy} onChange={(value) => update(key, value)} {...props} />
  );
  const courseEntries = designation ? [] : lookupEntries(lookups, "courseName");
  const courseNames = designation ? [] : pickedOptions(lookups, "courseName", record.courseName);
  const longNames = [...new Set(courseEntries.filter(({ label }) => courseNames.includes(label))
    .map(({ longName }) => longName).concat(record.courseLongName).filter(Boolean))];

  const headers = designation
    ? ["Designation", "Role Classification", "Appt. Type", "Appt. Date", "Appt. Doc"]
    : ["Qualification", "Qualified Date", "Qualified Discipline", "Field Of Study", "Course Level", "Course Name", "Course Long Name", "Course Duration", "Regulatory Authority", "Institution", "Qualified Doc", "Note"];

  return (
    <div className="grid min-w-0 gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 bg-slate-50 p-2">
        <span className="text-xs text-slate-600">{entries.length} {entries.length === 1 ? "record" : "records"}</span>
        <div className="flex flex-wrap gap-1">
          <Action disabled={!canEdit || editing} onClick={() => start(true)}>+ New</Action>
          <Action disabled={!canEdit || editing || !selected} onClick={() => start(false)}>Modify</Action>
          <Action disabled={!canEdit || editing || !selected} onClick={remove} danger>Delete</Action>
        </div>
      </div>
      {!canEdit && <p className="text-xs text-slate-600">Save or close the Personnel Profile form to edit history.</p>}
      <form onSubmit={save} className="grid min-w-0 gap-2 rounded border border-slate-200 p-2">
        {field(titleKey, title, { required: editing })}
        {designation && field("roleClassification", "Role Classification", { options: classifications, required: editing })}
        {field("date", dateLabel, { placeholder: "DD-MM-YYYY", maxLength: 10, required: editing })}
        {!designation && qualificationFields.map(([key, label, options]) => key === "courseName" ? (
          <div key={key} className="flex items-end gap-1">
            <div className="min-w-0 flex-1">{field(key, label, {
              options: courseNames,
              onChange: (value) => setEditor((current) => ({
                ...current, courseName: value,
                courseLongName: courseEntries.find(({ label }) => label === value)?.longName ?? "",
              })),
            })}</div>
            <Action disabled={busy} onClick={() => openPicker("courseName")}>Pick</Action>
          </div>
        ) : <div key={key}>{field(key, label, { options: key === "courseLongName" ? longNames : options, required: editing && key === "discipline" })}</div>)}
        <HistoryDocument key={selectedIndex ?? "none"} label={designation ? "Appt. Doc" : "Qualified Doc"}
          reference={record.document} file={file} filename={standardizedFilename} editing={editing} disabled={busy} onFile={setFile} onError={setError} />
        {designation && field("type", "Appt. Type", { options: appointmentTypes, required: editing })}
        {!designation && (
          <label className="grid gap-1 text-xs font-medium text-slate-700">
            Note
            <textarea rows={2} readOnly={!editing || busy} value={record.note ?? ""} onChange={(event) => update("note", event.target.value)}
              className="rounded border border-slate-300 px-2 py-1 read-only:bg-slate-100" />
          </label>
        )}
        {error && <p className="text-xs text-red-700" role="alert">{error}</p>}
        {editing && (
          <div className="flex justify-end gap-1">
            <Action type="submit" primary disabled={busy}>{busy ? "Saving…" : "Save"}</Action>
            <Action disabled={busy} onClick={cancel}>Cancel</Action>
          </div>
        )}
      </form>
      <div className="overflow-auto rounded border border-slate-200">
        <table className="w-full whitespace-nowrap text-left text-xs">
          <thead className="bg-slate-200">
            <tr>{["S.No.", ...headers].map((column) => <th key={column} scope="col" className="px-2 py-2">{column}</th>)}</tr>
          </thead>
          <tbody>
            {sorted.map(({ entry, index }, position) => {
              const cells = designation ? [entry.roleClassification, entry.type, displayDate(entry.date), entry.document?.filename]
                : [displayDate(entry.date), ...qualificationFields.map(([key]) => entry[key]), entry.document?.filename, entry.note];
              return (
                <tr key={index} onClick={editing ? undefined : () => { setActiveIndex(index); setError(""); }}
                  className={`border-t border-slate-200 ${editing ? "" : "cursor-pointer"} ${index === selectedIndex ? "bg-teal-50" : "even:bg-slate-50"}`}>
                  <td className="px-2 py-2">{position + 1}</td>
                  <td className="px-2 py-2"><button type="button" disabled={editing} aria-pressed={index === selectedIndex}
                    onClick={(event) => { event.stopPropagation(); setActiveIndex(index); setError(""); }}>{entry[titleKey]}</button></td>
                  {cells.map((cell, column) => <td key={headers[column + 1]} className="px-2 py-2">{cell || "-"}</td>)}
                </tr>
              );
            })}
            {!entries.length && <tr><td colSpan={headers.length + 1} className="p-3 text-slate-600">No saved records.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

