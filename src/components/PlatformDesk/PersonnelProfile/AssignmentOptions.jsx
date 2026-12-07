import { assignmentFields } from "../../../data/personnelMockData";
import { assignmentSlots } from "../../../data/personnelAssignments";
import { Action, Field } from "./controls";
import { assignmentDropdown, pickableAssignments } from "./assignmentUtils";

export default function AssignmentOptions({ profile, editing, hasSelection, changeAssignment, lookups, openPicker, onModify, onSave, onCancel }) {
  return (
    <div className="grid gap-2">
      <div className="flex justify-end gap-1">
        {editing ? <>
          <Action primary onClick={onSave}>Save</Action>
          <Action onClick={onCancel}>Cancel</Action>
        </> : <Action disabled={!hasSelection} onClick={onModify}>Modify</Action>}
      </div>
      <div className="overflow-auto rounded border border-slate-200">
        <table className="w-full min-w-72 table-fixed text-left text-xs">
          <thead className="bg-rose-50 text-rose-900">
            <tr>{["Work Assignment", "Option-2", "Option-3"].map((heading) => <th key={heading} scope="col" className="px-2 py-2">{heading}</th>)}</tr>
          </thead>
          <tbody>{assignmentFields.map(([key, label, options]) => (
            <tr className="border-t border-slate-200" key={key}>
              <th scope="row" className="bg-slate-50 px-2 py-2 font-medium">
                {label}
                {pickableAssignments.has(key) && <div className="mt-1"><Action onClick={() => openPicker(key)}>Pick</Action></div>}
              </th>
              {[1, 2].map((slot) => (
                <td className="p-1" key={slot}>
                  <Field aria-label={`${label}, Option-${slot + 1}`} value={assignmentSlots(profile[key])[slot]}
                    options={assignmentDropdown(profile, key, options, slot, lookups)} editing={editing}
                    onChange={(value) => changeAssignment(key, slot, value)} />
                </td>
              ))}
            </tr>
          ))}</tbody>
        </table>
      </div>
      <p className="text-xs text-slate-600">Option-1 is in Personnel Profile. Up to three distinct values per field are saved together, separated by semicolons (;).</p>
    </div>
  );
}
