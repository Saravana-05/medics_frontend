import { useState } from "react";
import { localDateValue, prescriptionDuration, dateAfterDays, daysUntilDate } from "../followUpDate";

export default function FollowUpField({ drugs, fieldStyle, patient, onUpdate }) {
  const [editable, setEditable] = useState(patient?.followUpDays != null);
  const [manualDays, setManualDays] = useState(patient?.followUpDays ?? 0);
  const patientMessage = Boolean(patient?.followUpMessage);
  const today = localDateValue();
  const defaultDays = prescriptionDuration(drugs);
  const days = editable ? manualDays : defaultDays;
  const date = dateAfterDays(today, days);
  const inputClass = "min-w-0 h-[34px] px-1 text-[11px] tabular-nums border shadow-sm focus:outline-2 focus:outline-offset-1";

  return <div className="grid grid-cols-[50px_38px_minmax(0,1fr)] items-center gap-1 min-w-0">
    <label className="flex min-w-0 flex-col items-start gap-0.5">
    <span className="whitespace-nowrap text-[10px]" style={{ color: "var(--color-text-muted)" }}>Follow Up</span>
    <span className="flex items-center" style={{ gap: "15px" }}>
      <input type="checkbox" aria-label="Edit follow up" title="Prescription printing" checked={editable}
        onChange={event => {
          setManualDays(patient?.followUpDays ?? defaultDays);
          setEditable(event.target.checked);
          if (!event.target.checked && patient) onUpdate?.({ followUpDays: null, followUpDate: null });
        }}
        className="shrink-0" />
      <input type="checkbox" aria-label="Patient message" title="Hospital to patient message" checked={patientMessage}
        disabled={!patient} onChange={event => onUpdate?.({ followUpMessage: event.target.checked })}
        className="shrink-0" />
    </span>
    </label>
    <input type="number" min="0" max="36500" step="1" aria-label="Follow up days" title="Follow up days"
      value={days} readOnly={!editable || !patient}
      onBlur={() => { if (editable && patient) onUpdate?.({ followUpDays: days, followUpDate: date }); }}
      onChange={event => {
        if (!editable) return;
        const next = Number(event.target.value);
        if (Number.isInteger(next) && next >= 0 && next <= 36500) setManualDays(next);
      }} className={`${inputClass} w-full`} style={fieldStyle} />
    <input type="date" aria-label="Follow up date" min={today} max={dateAfterDays(today, 36500)}
      value={date} readOnly={!editable || !patient}
      onBlur={() => { if (editable && patient) onUpdate?.({ followUpDays: days, followUpDate: date }); }}
      onChange={event => {
        if (!editable) return;
        const next = daysUntilDate(today, event.target.value);
        if (Number.isInteger(next) && next >= 0 && next <= 36500) setManualDays(next);
      }} className={`${inputClass} w-full`} style={fieldStyle} />
  </div>;
}