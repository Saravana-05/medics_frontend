import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import FileManagementShell from "../Home/FileManagementShell";
import { Check, GripVertical, MoreHorizontal, Pencil, Plus, RotateCcw, Save, Trash2, UserRound, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import appointmentMock from "../../data/opAppointmentMock.json";
import "./OPAppointmentsScreen.css";
import { BOOKS_API_BASE_URL } from "../../config/apiConfig";
import { readActiveBook } from "../../services/bookService";

function fetchAppointment(path, options = {}) {
  const headers = new Headers(options.headers);
  headers.set("X-Book-Code", readActiveBook()?.book_code ?? "");
  return fetch(BOOKS_API_BASE_URL.replace(/\/+$/, "") + "/api/v1/op-appointments/" + path, { ...options, headers });
}

const TABS = appointmentMock.tabs;
const APPOINTMENT_SESSIONS = [1, 2, 3, 4, 5].map(number => `Session ${number}`);
const APPOINTMENT_CLOCK = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true,
});
const DAYS = appointmentMock.days;
const DOCTORS = appointmentMock.doctors;
const DOCTOR_TEMPLATES = appointmentMock.doctorTemplates;
const PATIENTS = appointmentMock.patientMasterRecords.map(record => ({
  id: record.patientId,
  name: record.patient,
  phone: record.patientPhone,
  messageType: record.patientMsgType,
  age: record.age,
  dob: record.dob,
  gender: record.gender,
  lifeStage: record.lifeStage,
  blood: record.blood,
  attendant: record.attendant,
  relationship: record.relationship,
  attendantPhone: record.attendantPhone,
  attendantMsgType: record.attendantMsgType,
  address: [record.address1, record.address2, record.address3].filter(Boolean).join("\n"),
}));
const CHECKUP_PATIENT_PROFILES = {
  "Rohit Nair": { gender: "Male", stage: "Infant", blood: "O-", dob: "22/03/2026", age: "5m 19d", phone: "9001793233", attendant: "Karthikeyan Nair", relationship: "Father", attendantPhone: "9102519621", address: "12, Valluvar Street\nAnna Nagar, Madurai, Madurai - 625020", initials: "RN" },
  "Arjun Menon": { gender: "Male", stage: "Adult", blood: "O+", dob: "13/08/1992", age: "34y", phone: "9001793201", attendant: "Kavitha Menon", relationship: "Wife", attendantPhone: "9102519601", address: "12, Valluvar Street\nAnna Nagar, Madurai, Madurai - 625020", initials: "AM" },
  "Priya Nair": { gender: "Female", stage: "Adult", blood: "A+", dob: "31/01/1995", age: "31y", phone: "9001793202", attendant: "Suresh Nair", relationship: "Husband", attendantPhone: "9102519602", address: "44/2, Salai Road\nWoraiyur, Tiruchirappalli - 620003", initials: "PN" },
  "Aditya Verma": { gender: "Male", stage: "Adult", blood: "B+", dob: "18/02/1994", age: "32y", phone: "9001793211", attendant: "Anitha Verma", relationship: "Wife", attendantPhone: "9102519611", address: "21, Gandhi Road\nAnna Nagar, Chennai - 600040", initials: "AV" },
};
const PREVIOUS_VISITS = appointmentMock.previousVisits;
const REPORTED_TIME_BY_TOKEN = {
  1: ["08:55 AM", "09:00 AM"],
  2: ["09:10 AM", "09:15 AM"],
  3: ["09:22 AM", "09:24 AM"],
  4: ["09:39 AM", "09:44 AM"],
  5: ["09:51 AM", "09:53 AM"],
  6: ["10:05 AM", "10:08 AM"],
  7: ["10:21 AM", "10:25 AM"],
  8: ["10:37 AM", "10:41 AM"],
  9: ["10:51 AM", "10:56 AM"],
  10: ["11:10 AM", "11:15 AM"],
  11: ["11:25 AM", "11:30 AM"],
  13: ["11:50 AM", "11:53 AM"],
};
const dateForDisplay = value => {
  const [year, month, day] = String(value || "").split("-");
  return year && month && day ? `${day}-${month}-${year}` : "";
};
const dateForInput = value => String(value || "").slice(0, 10);
const timeForInput = value => String(value || "").slice(11, 16);
const bookingDateDisplay = value => {
  const [year, month, day] = dateForInput(value).split("-");
  return year && month && day ? `${month}/${day}/${year}` : "";
};
const createInitialBooking = () => {
  const now = new Date();
  const localTime = new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  return { ...appointmentMock.defaultBooking, requestedAt: localTime, date: dateForInput(localTime), requestHow: "" };
};
const createAppointmentDraft = () => ({
  ...createInitialBooking(),
  date: "",
  requestHow: "Direct",
});
const patientInitials = name => name
  .replace(/^(Mr\.|Mrs\.|Ms\.|Master|Baby)\s*/i, "")
  .split(/\s+/)
  .filter(Boolean)
  .slice(0, 2)
  .map(part => part[0])
  .join("")
  .toUpperCase();

function PatientPortrait({ patient }) {
  const female = patient.gender === "Female";
  const [, recordNumber] = patient.id?.match(/(\d+)$/) || [];
  const index = Math.max(0, (Number(recordNumber) || 1) - 1);
  const skin = ["#c98d62", "#d6a079", "#b9784f", "#e0ae86"][index % 4];
  const hair = ["#2f241f", "#3d2d24", "#241f1b"][index % 3];
  return (
    <svg className="opa-patient-avatar" viewBox="0 0 96 112" preserveAspectRatio="none" aria-hidden="true">
      <rect width="96" height="112" fill={female ? "#fbe4ef" : "#e2eefb"} />
      <circle cx="48" cy="42" r="26" fill={hair} />
      <ellipse cx="48" cy="48" rx="21" ry="24" fill={skin} />
      <path d="M29 38c4-18 14-23 24-22 10 1 16 7 19 19-12-6-27-7-43 3z" fill={hair} />
      <circle cx="40" cy="48" r="2" fill="#231f20" />
      <circle cx="56" cy="48" r="2" fill="#231f20" />
      <path d="M42 59q6 5 12 0" fill="none" stroke="#7f4b43" strokeWidth="2" strokeLinecap="round" />
      <path d="M16 112c3-27 17-40 32-40s29 13 32 40" fill={female ? "#b83280" : "#2f6fc2"} />
      <text x="48" y="103" textAnchor="middle" fontFamily="Arial" fontSize="10" fontWeight="700" fill="#fff">{patientInitials(patient.name)}</text>
    </svg>
  );
}

const toMinutes = value => {
  const [hour, minute] = String(value || "00:00").split(":").map(Number);
  return hour * 60 + minute;
};
const fromMinutes = value => {
  const hour = Math.floor(value / 60) % 24;
  const minute = value % 60;
  return `${String(hour % 12 || 12).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
};
const compactTime = value => String(value || "").replace(" AM", "AM").replace(" PM", "PM");
const dateLabel = value => {
  if (!value) return "Select Date";
  const date = new Date(`${value}T12:00:00`);
  return date.toLocaleDateString(undefined, { weekday: "long", day: "2-digit", month: "short", year: "numeric" });
};
const makeSlots = ({ start, end, duration }, patientName = "", seedSlotTypes = true) => {
  const startMins = toMinutes(start), endMins = toMinutes(end), step = Math.max(1, Number(duration) || 15);
  return Array.from({ length: Math.max(0, Math.floor((endMins - startMins) / step)) }, (_, index) => ({
    token: index + 1,
    time: fromMinutes(startMins + index * step),
    status: seedSlotTypes && index === 4 ? "break" : seedSlotTypes && index === 8 ? "buffer" : index === 1 && patientName ? "booked" : "free",
    patient: index === 1 ? patientName : "",
    session: "",
  }));
};

function Panel({ title, subtitle, tone = "light", actions, children, className = "" }) {
  return (
    <section className={`opa-panel ${className}`}>
      <div className={`opa-panel-title ${tone}`}>
        <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
        {actions && <div className="opa-panel-actions">{actions}</div>}
      </div>
      <div className="opa-panel-body">{children}</div>
    </section>
  );
}
function Section({ title, actions, children }) {
  return <article className="opa-section"><div className="opa-section-head"><span>{title}</span>{actions && <div className="opa-section-actions">{actions}</div>}</div><div className="opa-section-body">{children}</div></article>;
}
function Field({ label, children }) {
  return <label className="opa-field"><span>{label}</span>{children}</label>;
}
function SummaryCell({ label, value, tone }) {
  return <div className="opa-summary-cell"><span>{label}</span><strong style={tone ? { color: tone } : undefined}>{value || "-"}</strong></div>;
}
function IconButton({ title, children, onClick, danger = false, disabled = false, actionIcon, active = false }) {
  return <button type="button" title={title} aria-label={title} aria-disabled={disabled ? "true" : undefined} data-opa-label={title} data-opa-icon={actionIcon} disabled={disabled} onClick={onClick} className={`opa-icon-button${active ? " action-active" : ""}`} data-danger={danger || undefined}><span aria-hidden="true">{children}</span></button>;
}

function SlotGrid({ slots, selectedToken, onSelect, onStatus, onPatient, actionMenu, setActionMenu, onMovePatient, allowEdit = true }) {
  const [dragToken, setDragToken] = useState(null);
  const drop = token => {
    if (!dragToken || dragToken === token) return;
    onMovePatient?.(dragToken, token);
    setDragToken(null);
  };
  return (
    <div className="opa-slot-grid">
      <div className="opa-slot-head"><span>Token</span><span>Time</span><span>Status</span><span>Patient / Info</span><span>Action</span></div>
      <div className="opa-slot-rows">
        {slots.map(slot => (
          <div key={slot.token} className={`opa-slot-row ${slot.status} ${selectedToken === slot.token ? "selected" : ""}`} draggable={Boolean(slot.patient)} onDragStart={() => setDragToken(slot.token)} onDragOver={event => event.preventDefault()} onDrop={() => drop(slot.token)} onClick={() => onSelect?.(slot)}>
            <div className="opa-token"><GripVertical size={13} />{slot.token}</div>
            <div>{slot.time}</div>
            <div><span className={`opa-status-chip ${slot.status}`}>{slot.statusLabel || slot.status}</span></div>
            <div><input value={slot.patient} disabled={!allowEdit || ["break", "buffer"].includes(slot.status)} placeholder={slot.status === "break" ? "Tea Break" : slot.status === "buffer" ? "Buffer time" : slot.status === "hold" ? "On hold" : "--"} onClick={event => event.stopPropagation()} onChange={event => onPatient?.(slot.token, event.target.value)} /></div>
            <div className="opa-slot-action-cell">
              <IconButton title={`Actions for token ${slot.token}`} actionIcon="25_Options_3B" active={actionMenu === slot.token} onClick={event => { event.stopPropagation(); setActionMenu?.(actionMenu === slot.token ? null : slot.token); }}><MoreHorizontal size={16} /></IconButton>
              {actionMenu === slot.token && (
                <div className="opa-popover" onClick={event => event.stopPropagation()}>
                  <button type="button" onClick={() => onStatus?.(slot.token, "booked")}>Book / Change Patient</button>
                  <button type="button" onClick={() => onStatus?.(slot.token, "hold")}>{slot.status === "hold" ? "Release Hold" : "Place on Hold"}</button>
                  <hr />
                  <button type="button" onClick={() => onStatus?.(slot.token, "break")}>{slot.status === "break" ? "Remove Break" : "Add Break"}</button>
                  <button type="button" onClick={() => onStatus?.(slot.token, "buffer")}>{slot.status === "buffer" ? "Remove Buffer" : "Add Buffer"}</button>
                  <button type="button" className="danger" onClick={() => onStatus?.(slot.token, "free")}>Clear Slot</button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PreviousInformationPanel({ compact = false }) {
  const [query, setQuery] = useState("");
  const filtered = PREVIOUS_VISITS.filter(row => row.join(" ").toLowerCase().includes(query.toLowerCase()));
  return (
    <Panel title="Previous Information" subtitle={`${filtered.length} record(s)`} className={compact ? "opa-previous compact" : "opa-previous"} actions={<input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search" />}>
      <div className="opa-prev-grid">
        <div className="opa-prev-head">{["Date", "Type", "Doctor", "Diagnosis", "Medicine", "Advice", "Status"].map(label => <span key={label}>{label}</span>)}</div>
        {filtered.map((row, index) => <div className="opa-prev-row" key={index}>{row.map((cell, cellIndex) => <span key={cellIndex}>{cell}</span>)}</div>)}
      </div>
    </Panel>
  );
}

function PatientMasterInfo({ patient }) {
  if (!patient) return null;
  return (
    <div className="opa-patient-master-card">
      <div className="opa-patient-master-title">
        <strong>{patient.name}</strong>
        <span>{patient.id}</span>
      </div>
      <div className="opa-patient-master-grid">
        <span>Gender</span><strong>{patient.gender}</strong>
        <span>DOB / Age</span><strong>{patient.dob} / {patient.age}</strong>
        <span>Stage</span><strong>{patient.lifeStage}</strong>
        <span>Blood</span><strong>{patient.blood}</strong>
        <span>Phone</span><strong>{patient.phone} ({patient.messageType})</strong>
        <span>Attendant</span><strong>{patient.attendant}</strong>
        <span>Relation</span><strong>{patient.relationship}</strong>
        <span>Att. Phone</span><strong>{patient.attendantPhone} ({patient.attendantMsgType})</strong>
      </div>
      <div className="opa-patient-master-address">{patient.address}</div>
    </div>
  );
}

function PatientConfirmationBlock({ patient, patientChoices, slotOptions, selectedToken, onPatientChange, onSlotChange, disabled, isLookup, editing, onDetailsChange }) {
  if (!patient) return (
    <>
      <label>Patient</label>
      <select className="opa-danger-select opa-patient-select" value="" onChange={onPatientChange} disabled={disabled}>
        <option value="">{isLookup ? "Select Appointment Patient" : "Select Patient from Patient Masters"}</option>
        {patientChoices.map(item => <option key={item.id} value={item.id}>{item.label ?? item.name}</option>)}
      </select>
      <div className="opa-patient-demo-inline"></div>
      <label>Slot#-Time</label>
      <select className="opa-danger-select opa-slot-select" value={selectedToken || ""} onChange={onSlotChange} disabled={!slotOptions.length || disabled}>
        <option value="">Select Appointment Slot#</option>
        {slotOptions.map(slot => <option key={slot.token} value={slot.token}>{slot.token} - {slot.time}</option>)}
      </select>
    </>
  );
  const demographics = [patient.gender, patient.lifeStage, patient.blood].filter(Boolean).join(" | ");
  const birthDetails = [`DOB: ${patient.dob || "—"}`, patient.age].filter(Boolean).join(" | ");
  return (
    <>
      <label>Patient</label>
      <select className="opa-danger-select opa-patient-select" value={patient.id} onChange={onPatientChange} disabled={disabled}>
        <option value="">Select Patient from Patient Master</option>
        {patientChoices.map(item => <option key={item.id} value={item.id}>{item.label ?? `${item.name} (${item.id})`}</option>)}
      </select>
      <div className="opa-patient-demo-inline">
        {demographics && <div>{demographics}</div>}
        <div>{birthDetails}</div>
      </div>
      <label>Slot#-Time</label>
      <select className="opa-danger-select opa-slot-select" value={selectedToken || ""} onChange={onSlotChange} disabled={!slotOptions.length || disabled}>
        <option value="">Select Appointment Slot#</option>
        {slotOptions.map(slot => <option key={slot.token} value={slot.token}>{slot.token} - {slot.time}</option>)}
      </select>
      <label className="opa-phone-msg-label">Phone-Msg</label>
      <div className="opa-inline-pair opa-phone-msg-pair">
        <input aria-label="Patient phone" value={patient.phone ?? ""} readOnly={!editing} onChange={event => onDetailsChange("phone", event.target.value)} />
        <select aria-label="Patient message method" value={patient.messageType ?? ""} disabled={!editing} onChange={event => onDetailsChange("messageType", event.target.value)}><option value=""></option><option>Phone</option><option>WApp</option></select>
      </div>
      <div className="opa-patient-photo-card">
        <PatientPortrait patient={patient} />
        <strong>{patient.name}</strong>
      </div>
      {editing ? <textarea className="opa-master-address" aria-label="Patient address" value={patient.address ?? ""} onChange={event => onDetailsChange("address", event.target.value)} /> : <div className="opa-master-address" aria-label="Patient address">{patient.address ?? ""}</div>}
    </>
  );
}

function AppointmentSlotsPanel({ doctor, date, slots, selectedToken, onSelect, onAction }) {
  const [activeSession, setSession] = useState("all");
  const [clock, setClock] = useState(() => APPOINTMENT_CLOCK.format(new Date()));
  useEffect(() => {
    const timer = window.setInterval(() => setClock(APPOINTMENT_CLOCK.format(new Date())), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const firstSession = slots.find(slot => slot.session)?.session;
  const visibleSlots = activeSession === "all"
    ? slots
    : slots.filter(slot => (slot.session || (!firstSession && APPOINTMENT_SESSIONS[0])) === activeSession);
  const weekday = new Intl.DateTimeFormat("en-IN", { weekday: "long", timeZone: "UTC" }).format(new Date(dateForInput(date)));
  const dateText = `${dateForDisplay(date).replaceAll("-", "/")} - ${weekday} ${clock}`;
  return (
    <section className="opa-flow-panel opa-slots-panel">
      <div className="opa-flow-title"><h2>Appointment Slots</h2></div>
      <div className="opa-slots-meta">
        <strong>Doctor:</strong><span>{doctor}</span>
        <strong>Date:</strong><span>{dateText}</span>
        <label htmlFor="opa-appointment-session"><strong>Session#:</strong></label>
        <select id="opa-appointment-session" value={activeSession} onChange={event => setSession(event.target.value)}>
          <option value="all">&lt;All Sessions&gt;</option>
          {APPOINTMENT_SESSIONS.map(name => <option key={name} value={name}>{name.replace(" ", "-")}</option>)}
        </select>
      </div>
      <div className="opa-appointment-grid-wrap">
        <div className="opa-appointment-grid">
          <div className="opa-appointment-grid-head">
            <span>Slot#</span><span>Time</span><span>Status</span><span>Patient Name</span><span>Reported<br />Time</span><span>Checkup<br />Time</span><span>Previous<br />Time</span><span>Actions</span>
          </div>
          {visibleSlots.map(slot => {
            const reported = REPORTED_TIME_BY_TOKEN[slot.token]?.[0] || "";
            const checkup = REPORTED_TIME_BY_TOKEN[slot.token]?.[1] || "";
            const selected = Number(selectedToken) === slot.token;
            return (
              <Fragment key={slot.token}>
              <div role="button" tabIndex={0} className={`opa-appointment-grid-row ${slot.status} ${selected ? "selected" : ""}`} onClick={() => onSelect(slot)} onKeyDown={event => event.key === "Enter" && event.target === event.currentTarget && onSelect(slot)}>
                <span className="slot-no">{slot.token}<i /></span>
                <span className="slot-time">{slot.time}</span>
                <span className="slot-status">{slot.statusLabel || slot.status}</span>
                <span className="slot-patient">{slot.patient}</span>
                <span>{reported}</span>
                <span>{checkup}</span>
                <span></span>
                <span className="slot-actions">
                  <button type="button" title="Cancel slot" aria-label="Cancel slot" data-opa-label="Cancel slot" data-opa-icon="09_Cancel_2D" disabled={!slot.patient} aria-disabled={!slot.patient ? "true" : undefined} onClick={event => { event.stopPropagation(); onAction(slot, "cancelled"); }}>⊘</button>
                  <button type="button" title="Mark absent" aria-label="Mark absent" data-opa-label="Mark absent" data-opa-icon="12_Close_2E" disabled={!slot.patient} aria-disabled={!slot.patient ? "true" : undefined} onClick={event => { event.stopPropagation(); onAction(slot, "absent"); }}>×</button>
                  <button type="button" title={slot.status === "unavailable" ? "Release unavailable time" : "Insert unavailable slot time"} data-opa-label={slot.status === "unavailable" ? "Release unavailable time" : "Insert unavailable slot time"} data-opa-icon="07_Modify_2H" onClick={event => { event.stopPropagation(); onAction(slot, "unavailable"); }}><Pencil size={11} /></button>
                  <button type="button" title="Edit slot" aria-label="Edit slot" data-opa-label="Edit slot" data-opa-icon="07_Modify_2H" onClick={event => { event.stopPropagation(); onAction(slot, "edit"); }}>+</button>
                </span>
              </div>
              {slot.history?.map((entry, index) => (
                <div key={index} className="opa-appointment-grid-row opa-slot-history">
                  <span className="slot-no">{slot.token}<i /></span>
                  <span className="slot-time">{entry.time}</span>
                  <span className="slot-status">{entry.status}</span>
                  <span className="slot-patient">{entry.patient}</span>
                  <span>{slot.time}</span>
                  <span></span><span></span>
                  <span className="slot-actions" aria-hidden="true">
                    <span>⊘</span><span>×</span><span><Pencil size={10} /></span><span>+</span>
                  </span>
                </div>
              ))}
              </Fragment>
            );
          })}
          {visibleSlots.length === 0 && <div className="opa-empty-session">No slots in this session</div>}
        </div>
      </div>
    </section>
  );
}

function PreviousInformationExact({ patient }) {
  if (!patient) return null;
  const rows = [
    ["10071", "16/01/2024 10:55", "3908- OP-DP", "—"],
    ["10072", "02/01/2024 10:55", "3908- OP-LP-R", "02/01/2024 14:30"],
    ["10073", "19/12/2023 10:55", "3908- OP-DP", "—"],
  ];
  return (
    <section className="opa-flow-panel opa-previous-panel">
      <div className="opa-flow-title">
        <div><h2>Previous Information</h2><p>3 Entries Recorded</p></div>
        <div className="opa-prev-buttons"><button type="button" title="Filter" aria-label="Filter" data-opa-label="Filter" data-opa-icon="25_Options_3B">☷ Filter</button><button type="button" title="Search Entries" aria-label="Search Entries" data-opa-label="Search Entries" data-opa-icon="17_Search_3A">⌕ Search Entries</button></div>
      </div>
      <div className="opa-prev-patient-line"><strong>Patient:</strong> {patient.name}</div>
      <div className="opa-prev-grid-exact">
        <div className="opa-prev-grid-head"><span>No. ↕</span><span>Entry ↕</span><span>Module ↕</span><span>Report ↕</span></div>
        {rows.map(row => <div className="opa-prev-grid-row" key={row[0]}>{row.map(cell => <span key={cell}>{cell}</span>)}</div>)}
        {Array.from({ length: 12 }).map((_, index) => <div className="opa-prev-grid-row blank" key={index}><span></span><span></span><span></span><span></span></div>)}
      </div>
      <div className="opa-prev-footer"><span><i /> OP Visit</span><span><i /> IP Visit</span><em>Showing 3/3</em></div>
    </section>
  );
}

function AppointmentTab({ booking, setBooking, patient, setPatient, slots, setSlots, selectedToken, setSelectedToken, structures, confirmAppointment }) {
  const [mode, setMode] = useState(() => booking.status === "booked" ? "select" : "idle");
  const [additionalOpen, setAdditionalOpen] = useState(false);
  const [showPreviousNotes, setShowPreviousNotes] = useState(false);
  const slotRequest = useRef(null);
  const [bookingPending, setBookingPending] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [slotLoading, setSlotLoading] = useState(false);
  const [slotError, setSlotError] = useState("");
  useEffect(() => () => slotRequest.current?.abort(), []);
  const clearSlotRequest = () => {
    slotRequest.current?.abort();
    setSlotLoading(false);
    setSlotError("");
  };
  const doctorSelectRef = useRef(null);
  const requestStaffRef = useRef(null);
  const canEdit = mode === "new" || mode === "modify";
  const isLookup = mode === "lookup";
  const canChooseSchedule = (canEdit || isLookup) && !bookingPending;
  useEffect(() => {
    if (isLookup) doctorSelectRef.current?.focus({ preventScroll: true });
    if (mode === "new") requestStaffRef.current?.focus({ preventScroll: true });
  }, [isLookup, mode]);
  const selectedSlot = slots.find(slot => slot.token === Number(selectedToken));
  const canModify = (isLookup || mode === "select") && Boolean(
    booking.doctor && selectedSlot?.patient && !bookingPending
  );
  const requestDate = booking.requestedAt
    ? `${bookingDateDisplay(booking.requestedAt)} ${new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit" }).format(new Date(booking.requestedAt))}`
    : "";
  const slotOptions = slots.filter(slot => ["free", "buffer"].includes(slot.status)
    || (isLookup && slot.patient && !["cancelled", "absent"].includes(slot.status))
    || slot === selectedSlot);
  const patientChoices = isLookup ? slotOptions.filter(slot => slot.patient).map(slot => {
    const profile = PATIENTS.find(item => item.name === slot.patient);
    return {
      ...CHECKUP_PATIENT_PROFILES[slot.patient],
      ...appointmentMock.appointmentPatientProfiles[slot.patient],
      ...profile,
      ...slot.contact,
      id: `slot-${slot.token}`,
      name: slot.patient,
      label: `${slot.patient} (${slot.token} - ${slot.time})`,
      slotToken: slot.token,
    };
  }) : patient && !PATIENTS.some(item => item.id === patient.id) ? [patient, ...PATIENTS] : PATIENTS;
  const showSlots = Boolean(booking.doctor && slots.length);
  const showPatientFlow = Boolean(showSlots && patient?.id);
  const reportedTime = patient?.reportedTime ?? (booking.doctor === "Dr. Anand"
    ? REPORTED_TIME_BY_TOKEN[selectedSlot?.token]?.[0] ?? ""
    : "");

  const updateBooking = patch => {
    setBooking(current => ({ ...current, ...patch }));
  };
  const loadSlotsIfReady = async ({ doctor = booking.doctor, date = booking.date } = {}) => {
    clearSlotRequest();
    setSlots([]);
    setSelectedToken("");
    if (!doctor || !date) return;

    const controller = new AbortController();
    slotRequest.current = controller;
    setSlotLoading(true);
    let nextSlots;
    try {
      const query = new URLSearchParams({ doctor, appointment_date: date });
      const response = await fetchAppointment(`slots?${query}`, {
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("Unable to load appointment slots.");
      const { slots: apiSlots, source } = await response.json();
      if (controller.signal.aborted) return;
      const template = structures.find(item => item.doctor === doctor);
      const builtIn = createBuiltInStructures().find(item => item.id === template?.id);
      const customized = source !== "assigned+bookings" && doctor !== "Dr. Anand" && template
        && JSON.stringify(template) !== JSON.stringify(builtIn);
      nextSlots = customized ? template.slots.map(slot => ({
        ...slot,
        time: compactTime(slot.time),
        statusLabel: String(slot.status || "free").replace(/^\w/, char => char.toUpperCase()),
      })) : apiSlots;
    } catch {
      if (!controller.signal.aborted) setSlotError("Unable to load appointment slots. Try again.");
      return;
    } finally {
      if (!controller.signal.aborted) setSlotLoading(false);
    }
    setSlots(nextSlots);
    if (mode === "lookup") {
      setSelectedToken("");
      return;
    }
    const firstSession = nextSlots.find(slot => slot.session)?.session;
    const firstFree = nextSlots.find(slot => slot.session === firstSession && ["free", "buffer"].includes(slot.status))
      || nextSlots.find(slot => slot.status === "free")
      || nextSlots.find(slot => !["break", "buffer", "block", "hold"].includes(slot.status));
    setSelectedToken(firstFree?.token || "");
    setBooking(current => ({ ...current, doctor, date, token: firstFree?.token || "", time: firstFree?.time || "" }));
  };
  const startNew = () => {
    clearSlotRequest();
    const initial = createAppointmentDraft();
    setMode("new");
    setSelectedToken("");
    setSlots([]);
    setPatient(null);
    setAdditionalOpen(false);
    setBooking(current => ({
      ...current,
      requestedAt: initial.requestedAt,
      requestStaff: "",
      requestHow: initial.requestHow,
      date: initial.date,
      doctor: "",
      token: "",
      time: "",
      status: "draft",
      bookingId: null,
    }));
  };
  const startSelect = () => {
    clearSlotRequest();
    setMode("lookup");
    setBooking(current => ({ ...current, doctor: "", date: "", bookingId: null, requestedAt: "", requestStaff: "", requestHow: "", token: "", time: "" }));
    setSlots([]);
    setSelectedToken("");
    setPatient(null);
  };
  const startModify = () => {
    if (!canModify) return;
    updateBooking({ bookingId: selectedSlot.bookingId ?? null });
    setMode("modify");
  };
  const sendBookingAction = async (path, payload) => {
    setBookingError("");
    setBookingPending(true);
    try {
      const response = await fetchAppointment(`bookings${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(typeof result.detail === "string" ? result.detail : "Check the appointment details.");
      }
      return result;
    } catch (error) {
      setBookingError(error.message || "The appointment request failed.");
      return null;
    } finally {
      setBookingPending(false);
    }
  };
  const cancel = () => {
    setBookingError("");
    clearSlotRequest();
    setMode("idle");
    setSlots([]);
    setSelectedToken("");
    setPatient(null);
    setAdditionalOpen(false);
    setBooking(current => ({ ...current, ...createInitialBooking(), requestStaff: "", bookingId: null }));
  };
  const addSlots = () => {
    loadSlotsIfReady();
  };
  const selectSlot = slot => {
    if (!slot || ["break", "block", "hold", "unavailable", "cancelled", "absent"].includes(slot.status)) return;
    setSelectedToken(slot.token);
    const slotPatient = isLookup ? patientChoices.find(item => item.slotToken === slot.token) : null;
    if (isLookup) setPatient(slotPatient ?? null);
    setBooking(current => ({
      ...current,
      token: slot.token,
      time: slot.time,
      ...(isLookup && {
        requestedAt: slotPatient?.requestedAt ?? "",
        requestStaff: slotPatient?.requestStaff ?? "",
        requestHow: slotPatient?.requestHow ?? "",
      }),
    }));
  };
  const updateSlotAction = async (slot, action) => {
    if (!slot || bookingPending) return;
    if (action === "edit") {
      if (!["break", "block", "hold", "unavailable", "cancelled", "absent"].includes(slot.status)) {
        selectSlot(slot);
      }
      return;
    }
    const releasePatient = slot.patient && (action === "cancelled" || action === "absent");
    if (releasePatient) {
      if (action === "cancelled" && slot.bookingId) {
        const result = await sendBookingAction("/cancel", { booking_id: slot.bookingId });
        if (!result) return;
      }
      const time = new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit", hour12: true }).format(new Date());
      const entry = { time, patient: slot.patient, status: action === "cancelled" ? "Cancelled" : "Absent" };
      setSlots(current => current.map(item => item.token === slot.token
        ? { ...item, status: "free", statusLabel: "Free", patient: "", bookingId: null, contact: undefined, history: [...(item.history || []), entry] }
        : item));
      return;
    }
    const next = action === "unavailable"
      ? (slot.status === "unavailable" ? { status: "free", statusLabel: "Free", patient: "" } : { status: "unavailable", statusLabel: "Unavailable", patient: "" })
      : action === "cancelled"
        ? { status: "cancelled", statusLabel: "Cancelled", patient: slot.patient }
        : { status: "absent", statusLabel: "Absent", patient: slot.patient };
    setSlots(current => current.map(item => item.token === slot.token ? { ...item, ...next } : item));
    if (selectedToken === slot.token || ["unavailable", "cancelled", "absent"].includes(next.status)) {
      setSelectedToken("");
      setBooking(current => ({ ...current, token: "", time: "" }));
    }
  };
  const selectPatient = patientId => {
    const selectedPatient = patientChoices.find(item => item.id === patientId) ?? null;
    if (isLookup) {
      if (selectedPatient) selectSlot(slots.find(slot => slot.token === selectedPatient.slotToken));
      else {
        setPatient(null);
        setSelectedToken("");
        updateBooking({ token: "", time: "", requestedAt: "", requestStaff: "", requestHow: "" });
      }
      return;
    }
    setPatient(selectedPatient);
    if (!selectedPatient) return;
    const preferredSlot = slotOptions.find(slot => slot.token === Number(selectedToken)) || slotOptions[0];
    if (preferredSlot) {
      setSelectedToken(preferredSlot.token);
      setBooking(current => ({ ...current, token: preferredSlot.token, time: preferredSlot.time }));
    }
  };
  const save = async () => {
    const patientName = patient?.name || selectedSlot?.patient;
    if (!booking.doctor || !booking.date || !selectedSlot || !patientName) {
      setBookingError("Select a doctor, date, patient, and slot before saving.");
      return;
    }
    const contact = { phone: patient?.phone ?? "", messageType: patient?.messageType ?? "", address: patient?.address ?? "" };
    const result = await sendBookingAction("", {
      contact,
      booking_id: mode === "modify" ? booking.bookingId : null,
      doctor: booking.doctor,
      appointment_date: booking.date,
      token: selectedSlot.token,
      slot_time: selectedSlot.time,
      patient_name: patientName,
    });
    if (!result) return;
    setSlots(current => current.map(slot => slot.token === selectedSlot.token
      ? { ...slot, status: "booked", statusLabel: "Booked", patient: patientName, bookingId: result.bookingId, contact }
      : slot));
    setMode("select");
    confirmAppointment?.({ token: selectedSlot.token, time: selectedSlot.time, bookingId: result.bookingId });
  };
  return (
    <div className={`opa-appointment-flow ${showPatientFlow ? "with-previous" : showSlots ? "" : isLookup ? "lookup-pending" : "booking-only"}`}>
      <section className="opa-booking-card" data-mode={mode}>
        <div className="opa-booking-head">
          <h2>Booking</h2>
          <div className="opa-booking-actions">
            <button type="button" className={mode === "idle" ? "active" : ""} title="New" aria-label="New" data-opa-label="New" data-opa-icon="01_New_2G" onClick={startNew} disabled={mode !== "idle"}>New</button>
            <button type="button" className={mode === "idle" ? "active" : ""} title="Select" aria-label="Select" data-opa-label="Select" data-opa-icon="05_Select_2C" onClick={startSelect} disabled={mode !== "idle"}>Select</button>
            <button type="button" className="opa-modify-button" title="Modify" aria-label="Modify" data-opa-label="Modify" data-opa-icon="07_Modify_2H" aria-pressed={mode === "modify"} onClick={startModify} disabled={!canModify}>Modify</button>
            <button type="button" className="opa-cancel-button" title="Cancel" aria-label="Cancel" data-opa-label="Cancel" data-opa-icon="09_Cancel_2D" onClick={cancel} disabled={mode === "idle" || bookingPending}>Cancel</button>
            <button type="button" title="Save" aria-label="Save" data-opa-label="Save" data-opa-icon="10_Save_2A" onClick={save} disabled={!canEdit || bookingPending}>Save</button>
            <button type="button" className="add" title="Add appointment slots" aria-label="Add appointment slots" data-opa-label="Add appointment slots" data-opa-icon="02_Add_2G" onClick={addSlots}><Plus size={15} /></button>
          </div>
        </div>
        {bookingPending && <p role="status">Updating appointment…</p>}
        {bookingError && <p role="alert">{bookingError}</p>}
        {slotLoading && <p role="status">Loading appointment slots…</p>}
        {slotError && <p role="alert">{slotError} <button type="button" onClick={addSlots}>Retry</button></p>}
        <div className="opa-request-box">
          <div className="opa-request-title">
            <strong>Request</strong>
            <select
              ref={requestStaffRef}
              aria-label="Request staff"
              value={booking.requestStaff || ""}
              onChange={event => updateBooking({ requestStaff: event.target.value })}
              disabled={!canEdit}
            >
              <option value="">&lt;None&gt;</option>
              <option>Mrs. Stella</option>
              <option>Mr. Aravind</option>
              <option>Ms. Lydia</option>
            </select>
          </div>
          <div className="opa-request-grid">
            <label htmlFor="opa-booking-request-time">Req. Dt-Time</label>
            <input id="opa-booking-request-time" type={canEdit ? "datetime-local" : "text"} value={canEdit ? booking.requestedAt : requestDate} placeholder={isLookup ? "mm/dd/yyyy --:--" : undefined} onChange={event => updateBooking({ requestedAt: event.target.value })} readOnly={!canEdit} />
            <label htmlFor="opa-booking-doctor">Doctor</label>
            <select ref={doctorSelectRef} id="opa-booking-doctor" value={booking.doctor || "<None>"} onChange={event => {
              const doctor = event.target.value === "<None>" ? "" : event.target.value;
              updateBooking({ doctor, token: "", time: "", ...(isLookup && { requestedAt: "", requestStaff: "", requestHow: "" }) });
              setPatient(null);
              loadSlotsIfReady({ doctor });
            }} disabled={!canChooseSchedule}>
              <option>&lt;None&gt;</option>
              {DOCTORS.map(name => <option key={name}>{name}</option>)}
            </select>
            <label>Req. How</label>
            <select value={booking.requestHow || ""} onChange={event => updateBooking({ requestHow: event.target.value })} disabled={!canEdit}>
              <option value=""></option>
              <option>Direct</option>
              <option>By Phone</option>
              <option>By Doctor</option>
            </select>
            <label htmlFor="opa-booking-date">Appt. Date</label>
            <input id="opa-booking-date" type={canChooseSchedule ? "date" : "text"} value={canChooseSchedule ? dateForInput(booking.date) : bookingDateDisplay(booking.date)} onChange={event => {
              const date = event.target.value;
              updateBooking({ date, token: "", time: "", ...(isLookup && { requestedAt: "", requestStaff: "", requestHow: "" }) });
              setPatient(null);
              loadSlotsIfReady({ date });
            }} readOnly={!canChooseSchedule} />
            {showSlots && (
              <PatientConfirmationBlock
                patient={patient}
                patientChoices={patientChoices}
                isLookup={isLookup}
                slotOptions={slotOptions}
                selectedToken={selectedToken}
                disabled={!canChooseSchedule}
                editing={canEdit}
                onDetailsChange={(field, value) => setPatient(current => ({ ...current, [field]: value }))}
                onPatientChange={event => selectPatient(event.target.value)}
                onSlotChange={event => selectSlot(slots.find(slot => slot.token === Number(event.target.value)))}
              />
            )}
          </div>
        </div>
        {showPatientFlow && (
          <>
            <div className="opa-reporting-box">
              <div className="opa-reporting-head"><strong>Reporting</strong><select aria-label="Reporting staff" disabled><option>{booking.requestStaff}</option></select></div>
              <div className="opa-reporting-row">
                <label>Reported Time</label>{canEdit ? <input type="time" step="1" /> : <input value={reportedTime} readOnly />}<button type="button" disabled={!canEdit}>&lt;None&gt;</button>
                <label>Report How</label><select value={(isLookup ? patient?.reportHow : booking.reportHow) || "<None>"} onChange={event => updateBooking({ reportHow: event.target.value })} disabled={!canEdit}><option>&lt;None&gt;</option><option>In Time</option><option>Early</option><option>Late</option></select>
              </div>
            </div>
            <div className="opa-additional-box">
              <label><input type="checkbox" checked={additionalOpen} onChange={event => setAdditionalOpen(event.target.checked)} /> Additional Information</label>
              {additionalOpen && (
                <div className="opa-additional-body" key={patient.id}>
                  <label htmlFor="opa-booking-attendant">Attendant</label><input id="opa-booking-attendant" defaultValue={patient.attendant ?? ""} readOnly={!canEdit} />
                  <label htmlFor="opa-booking-relationship">Relationship</label><input id="opa-booking-relationship" defaultValue={patient.relationship ?? ""} readOnly={!canEdit} />
                  <label htmlFor="opa-booking-attendant-phone">Phone-Msg</label>
                  <div className="opa-inline-pair">
                    <input id="opa-booking-attendant-phone" defaultValue={patient.attendantPhone ?? ""} readOnly={!canEdit} />
                    <select aria-label="Attendant message method" defaultValue={patient.attendantMsgType ?? ""} disabled={!canEdit}><option value=""></option><option>Phone</option><option>WApp</option></select>
                  </div>
                  <div className="opa-notes-tabs">
                    <button type="button" aria-pressed={!showPreviousNotes} onClick={() => setShowPreviousNotes(false)}>Notes</button>
                    <button type="button" aria-pressed={showPreviousNotes} onClick={() => setShowPreviousNotes(true)}>Previous Notes</button>
                    <textarea aria-label={showPreviousNotes ? "Previous Notes" : "Notes"} value={showPreviousNotes ? patient.previousNotes ?? "" : isLookup && selectedSlot ? `Appointment confirmed: ${dateForDisplay(booking.date).replaceAll("-", "/")} ${selectedSlot.time}` : ""} readOnly />
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </section>
      {showSlots && <AppointmentSlotsPanel key={`${booking.doctor}:${booking.date}`} doctor={booking.doctor} date={booking.date} slots={slots} selectedToken={selectedToken} onSelect={selectSlot} onAction={updateSlotAction} />}
      {isLookup && !showSlots && <section className="opa-flow-panel opa-lookup-workspace" aria-label="Appointment workspace" />}
      {showPatientFlow && <PreviousInformationExact patient={patient} />}
    </div>
  );
}

function PreliminaryCheckupTab({ booking, setBooking }) {
  const seedPatients = [
    { token: 1, time: "09:00 AM", status: "Treated", patient: "Arjun Menon", reportedTime: "08:55 AM", checkupTime: "09:00 AM", reportedHow: "Late" },
    { token: 2, time: "09:15 AM", status: "Treated", patient: "Priya Nair", reportedTime: "09:10 AM", checkupTime: "09:15 AM", reportedHow: "Late" },
    { token: 3, time: "09:30 AM", status: "Treated", patient: "Karthik Raman", reportedTime: "09:22 AM", checkupTime: "09:24 AM", reportedHow: "Late" },
    { token: 4, time: "09:45 AM", status: "Parked", patient: "Meera Iyer", reportedTime: "09:39 AM", checkupTime: "09:44 AM", reportedHow: "Late" },
    { token: 5, time: "10:00 AM", status: "Treated", patient: "Rahul Shah", reportedTime: "09:51 AM", checkupTime: "09:53 AM", reportedHow: "Late" },
    { token: 6, time: "10:15 AM", status: "Parked", patient: "Ananya Rao", reportedTime: "10:05 AM", checkupTime: "10:08 AM", reportedHow: "Late" },
    { token: 7, time: "10:30 AM", status: "Ready", patient: "Vikram Kumar", reportedTime: "10:21 AM", checkupTime: "10:25 AM", reportedHow: "Late" },
    { token: 8, time: "10:45 AM", status: "Ready", patient: "Lakshmi Menon", reportedTime: "10:37 AM", checkupTime: "10:41 AM", reportedHow: "Late" },
    { token: 9, time: "11:00 AM", status: "Ready", patient: "Suresh Babu", reportedTime: "10:51 AM", checkupTime: "10:56 AM", reportedHow: "Late" },
    { token: 10, time: "11:15 AM", status: "Ready", patient: "Divya Krishnan", reportedTime: "11:10 AM", checkupTime: "11:15 AM", reportedHow: "Late" },
    { token: 11, time: "11:30 AM", status: "Reported", patient: "Aditya Verma", reportedTime: "11:25 AM", checkupTime: "11:30 AM", reportedHow: "Late" },
    { token: 12, time: "11:45 AM", status: "Buffer", patient: "", reportedTime: "", checkupTime: "", reportedHow: "" },
    { token: 13, time: "12:00 PM", status: "Ready", patient: "Rohit Nair", reportedTime: "11:50 AM", checkupTime: "05:09 PM", reportedHow: "Late" },
    { token: 14, time: "12:15 PM", status: "Booked", patient: "Kavya Reddy", reportedTime: "", checkupTime: "", reportedHow: "" },
    { token: 15, time: "12:30 PM", status: "Booked", patient: "Manoj Kumar", reportedTime: "", checkupTime: "", reportedHow: "" },
    { token: 16, time: "12:45 PM", status: "Booked", patient: "Sneha Iyer", reportedTime: "", checkupTime: "", reportedHow: "" },
    { token: 17, time: "01:00 PM", status: "Block", patient: "", reportedTime: "", checkupTime: "", reportedHow: "" },
    { token: 18, time: "01:15 PM", status: "Block", patient: "", reportedTime: "", checkupTime: "", reportedHow: "" },
    { token: 19, time: "01:30 PM", status: "Block", patient: "", reportedTime: "", checkupTime: "", reportedHow: "" },
    { token: 20, time: "01:45 PM", status: "Block", patient: "", reportedTime: "", checkupTime: "", reportedHow: "" },
    { token: 21, time: "02:00 PM", status: "Booked", patient: "Rakesh Krishnan", reportedTime: "", checkupTime: "", reportedHow: "" },
    { token: 22, time: "02:15 PM", status: "Booked", patient: "Neha Verma", reportedTime: "", checkupTime: "", reportedHow: "" },
    { token: 23, time: "02:30 PM", status: "Booked", patient: "Sanjay Patel", reportedTime: "", checkupTime: "", reportedHow: "" },
    { token: 24, time: "02:45 PM", status: "Buffer", patient: "", reportedTime: "", checkupTime: "", reportedHow: "" },
    { token: 25, time: "03:00 PM", status: "Free", patient: "", reportedTime: "", checkupTime: "", reportedHow: "" },
    { token: 26, time: "03:15 PM", status: "Free", patient: "", reportedTime: "", checkupTime: "", reportedHow: "" },
  ];
  const makeInitialPrelim = name => ({
    whatFor: "New Instance", priority: "Normal", billing: "Self", referral: "<None>", pregnancy: false,
    contact: {
      phone: "", phoneMethod: name ? "Phone" : "", attendant: "", relationship: "",
      attendantPhone: "", attendantMethod: name ? "WApp" : "", address: "",
      ...CHECKUP_PATIENT_PROFILES[name],
    },
    pregnancyStatus: "", notes: name ? `${name} reported for preliminary checkup.` : "",
    complaint: name ? "Fever with body pain" : "", observation: name ? "Vitals stable on reporting" : "",
    vitals: {
      bp: { checked: false, value: "N.A." },
      temp: { checked: false, value: "N.A." },
      pulse: { checked: false, value: "N.A." },
      spo2: { checked: false, value: "N.A." },
      height: { checked: false, value: "N.A." },
      weight: { checked: false, value: "N.A." },
    },
  });
  const [mode, setMode] = useState("idle");
  const [rows, setRows] = useState([]);
  const [selectedToken, setSelectedToken] = useState("");
  const [draft, setDraft] = useState(makeInitialPrelim);

  const [doctor, setDoctor] = useState("");
  const [appointmentDay] = useState(() => createInitialBooking().date);
  const [pending, setPending] = useState(false);
  const [apiError, setApiError] = useState("");
  const [options, setOptions] = useState(null);
  const [optionsError, setOptionsError] = useState("");
  const [optionsAttempt, setOptionsAttempt] = useState(0);
  const checkupFormOpen = mode !== "idle";

  useEffect(() => {
    if (!checkupFormOpen) return;
    const controller = new AbortController();
    setOptions(null);
    setOptionsError("");
    fetchAppointment("checkups/options", { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Unable to load doctors and medic staff.");
        const choices = await response.json();
        if (!controller.signal.aborted) setOptions(choices);
      })
      .catch(error => {
        if (!controller.signal.aborted) setOptionsError(error.message);
      });
    return () => controller.abort();
  }, [checkupFormOpen, optionsAttempt]);

  useEffect(() => {
    setRows([]);
    setApiError("");
    if (!checkupFormOpen || !doctor) {
      setPending(false);
      return;
    }
    const controller = new AbortController();
    setPending(true);
    const query = new URLSearchParams({ doctor, appointment_date: appointmentDay });
    fetchAppointment("checkups?" + query, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Unable to load preliminary checkups.");
        const result = await response.json();
        if (controller.signal.aborted) return;
        setRows(result.slots.map(slot => {
          const original = doctor === "Dr. Anand"
            ? seedPatients.find(row => row.token === slot.token && row.patient === slot.patient)
            : undefined;
          const initial = makeInitialPrelim(slot.patient);
          return {
            ...original,
            ...slot,
            status: slot.checkup ? "Ready" : slot.statusLabel,
            reportedHow: slot.checkup?.reported_how ?? original?.reportedHow ?? "",
            checkupTime: slot.checkup?.checkup_time ?? original?.checkupTime ?? "",
            prelim: slot.checkup?.prelim ?? {
              ...initial,
              contact: { ...initial.contact, ...slot.contact, phoneMethod: slot.contact?.messageType ?? initial.contact.phoneMethod },
            },
          };
        }));
      })
      .catch(error => {
        if (!controller.signal.aborted) setApiError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setPending(false);
      });
    return () => controller.abort();
  }, [checkupFormOpen, doctor, appointmentDay]);
  const changeDoctor = value => {
    const next = value === "<None>" ? "" : value;
    setDoctor(next);
    loadRow(null, next);
  };

  const selectedRow = rows.find(row => row.token === Number(selectedToken));
  const showDetails = Boolean(mode !== "idle" && doctor && booking.medicStaff);
  const selectedProfile = CHECKUP_PATIENT_PROFILES[selectedRow?.patient] ?? {};
  const canEdit = mode === "new" || mode === "editing";
  const canEditVitals = canEdit && Boolean(selectedRow?.patient);
  const canModify = showDetails && Boolean(selectedRow?.patient) && mode === "selecting" && !pending;
  const canEditContact = canEditVitals && !pending;
  const updateContact = (field, value) => {
    setDraft(current => ({ ...current, contact: { ...current.contact, [field]: value } }));
  };
  const reportedRows = rows.filter(row => row.patient && (mode !== "new" || !row.checkup));
  const setVital = (key, patch) => setDraft(current => ({ ...current, vitals: { ...current.vitals, [key]: { ...current.vitals[key], ...patch } } }));
  const loadRow = (row, doctorOverride = doctor) => {
    setSelectedToken(row?.token ?? "");
    setDraft(row?.prelim ?? makeInitialPrelim(row?.patient));
    setBooking(current => ({ ...current, doctor: doctorOverride, reportHow: row?.reportedHow ?? "", slotTime: row ? `${row.token} - ${row.time}` : "" }));
  };
  const startNew = () => {
    setMode("new");
    setDoctor("");
    loadRow(null, "");
    setBooking(current => ({ ...current, medicStaff: "" }));
  };
  const startSelect = () => {
    setMode("selecting");
    loadRow(null);
  };
  const startModify = () => {
    if (!canModify) return;
    setMode("editing");
  };
  const cancel = () => {
    setMode("idle");
    if (selectedRow) setDraft(selectedRow.prelim || makeInitialPrelim(selectedRow.patient));
  };
  const save = async () => {
    if (!selectedRow?.patient || !canEdit || pending) return;
    const normalizedVitals = Object.fromEntries(Object.entries(draft.vitals).map(([key, vital]) => [key, vital.checked && vital.value ? vital : { checked: false, value: "N.A." }]));
    const savedDraft = { ...draft, vitals: normalizedVitals };
    const now = new Date();
    const checkupTime = `${String(now.getHours() % 12 || 12).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")} ${now.getHours() >= 12 ? "PM" : "AM"}`;
    setApiError("");
    setPending(true);
    try {
      const response = await fetchAppointment("checkups", {
        method: selectedRow.checkup ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctor, appointment_date: appointmentDay, token: selectedRow.token,
          patient: selectedRow.patient, medic_staff: booking.medicStaff, checkup_time: checkupTime,
          reported_how: booking.reportHow || "", prelim: savedDraft,
        }),
      });
      const checkup = await response.json();
      if (!response.ok) throw new Error(typeof checkup.detail === "string" ? checkup.detail : "Unable to save the checkup.");
      setRows(current => current.map(row => row.token === selectedRow.token
        ? { ...row, status: "Ready", checkupTime, reportedHow: checkup.reported_how, prelim: checkup.prelim, checkup }
        : row));
      setDraft(checkup.prelim);
      setMode("selecting");
    } catch (error) {
      setApiError(error.message);
    } finally {
      setPending(false);
    }
  };
  const [history, setHistory] = useState(null);
  const [historyError, setHistoryError] = useState("");
  const [historySearchOpen, setHistorySearchOpen] = useState(false);
  const [historyQuery, setHistoryQuery] = useState("");
  const historyToken = selectedRow?.patient ? selectedRow.token : null;
  const savedCheckup = selectedRow?.checkup;

  useEffect(() => {
    setHistory(null);
    setHistoryError("");
    setHistoryQuery("");
    setHistorySearchOpen(false);
    if (!doctor || !historyToken || mode === "idle") return;
    const controller = new AbortController();
    const query = new URLSearchParams({ doctor, appointment_date: appointmentDay, token: historyToken });
    fetchAppointment("checkups/history?" + query, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Unable to load previous information.");
        const result = await response.json();
        if (!controller.signal.aborted) setHistory(result);
      })
      .catch(error => {
        if (!controller.signal.aborted) setHistoryError(error.message);
      });
    return () => controller.abort();
  }, [doctor, appointmentDay, historyToken, savedCheckup, mode === "idle"]);

  const entries = history?.entries ?? [];
  const previousRows = entries.map(entry => ({
    id: entry.id,
    cells: [
      entry.token, [entry.date, entry.time].filter(Boolean).join(" "), entry.module,
      entry.report, entry.complaint,
      Object.entries(entry.vitals).map(([name, value]) => name.toUpperCase() + " " + value).join(", "),
      entry.seen_by, entry.next_visit,
    ],
  })).filter(row => row.cells.some(cell => String(cell ?? "").toLowerCase().includes(historyQuery.trim().toLowerCase())));
  const today = new Date();
  const appointmentDate = new Intl.DateTimeFormat("en-US", { month: "2-digit", day: "2-digit", year: "numeric" }).format(today);
  const slotsDate = `${new Intl.DateTimeFormat("en-GB").format(today)} - ${new Intl.DateTimeFormat("en-GB", { weekday: "long" }).format(today)} ${APPOINTMENT_CLOCK.format(today)}`;
  const height = draft.vitals.height.checked ? Number(draft.vitals.height.value) : 0;
  const weight = draft.vitals.weight.checked ? Number(draft.vitals.weight.value) : 0;
  const bmi = height > 0 && weight > 0 ? (weight / (height / 100) ** 2).toFixed(1) : "";
  return (
    <div data-mode={mode} className={`opa-prelim-layout preliminary-checkup-app ${showDetails ? "" : "no-doctor"}`}>
      <section className="opa-medical-card">
        <div className="opa-medical-head"><h2>Medical Checkup</h2></div>
        <div className="opa-reported-box" aria-busy={pending}>
          <div className="opa-reported-head">
            <strong>Reported Info</strong>
            <div className="opa-reported-actions">
              <button type="button" className={mode === "idle" ? "active" : undefined} title="New" aria-label="New" data-opa-label="New" data-opa-icon="01_New_2G" onClick={startNew} disabled={mode !== "idle"}>New</button>
              <button type="button" className={mode === "idle" ? "active" : undefined} title="Select" aria-label="Select" data-opa-label="Select" data-opa-icon="05_Select_2C" onClick={startSelect} disabled={mode !== "idle"}>Select</button>
              <button type="button" className="opa-modify-button" title="Modify" aria-label="Modify" data-opa-label="Modify" data-opa-icon="07_Modify_2H" aria-pressed={mode === "editing"} onClick={startModify} disabled={!canModify}>Modify</button>
              <button type="button" className="opa-cancel-button" title="Cancel" aria-label="Cancel" data-opa-label="Cancel" data-opa-icon="09_Cancel_2D" onClick={cancel} disabled={mode === "idle" || pending}>Cancel</button>
              <button type="button" title="Save" aria-label="Save" data-opa-label="Save" data-opa-icon="10_Save_2A" onClick={save} disabled={pending || !showDetails || !canEdit || !selectedRow?.patient}>Save</button>
            </div>
          </div>

          {apiError && <p role="alert">{apiError}</p>}
          {checkupFormOpen && !options && !optionsError && <p role="status">Loading doctors and medic staff…</p>}
          {checkupFormOpen && optionsError && (
            <p role="alert">{optionsError} <button type="button" onClick={() => setOptionsAttempt(attempt => attempt + 1)}>Retry</button></p>
          )}
          <div className="opa-reported-grid" data-mode={mode}>
            {mode !== "idle" && (
              <>
                <label htmlFor="opa-prelim-staff">Medic Staff</label>
                <select id="opa-prelim-staff" disabled={pending || !options} className="opa-staff-select" autoFocus={mode === "new"} value={booking.medicStaff || ""} onChange={event => {
                  const medicStaff = event.target.value;
                  loadRow(null);
                  setBooking(current => ({ ...current, medicStaff }));
                }}>
                  <option value="">&lt;None&gt;</option>
                  {options?.medic_staff.map(name => <option key={name}>{name}</option>)}
                </select>
              </>
            )}
              <label htmlFor="opa-prelim-doctor">Doctor</label>
              <select id="opa-prelim-doctor" disabled={pending || !options} value={doctor} onChange={event => changeDoctor(event.target.value)}>
                <option value="">&lt;None&gt;</option>
                {options?.doctors.map(name => <option key={name}>{name}</option>)}
              </select>
              <label htmlFor="opa-prelim-date">Appt. Date</label>
              <input id="opa-prelim-date" value={appointmentDate} readOnly />
              {showDetails && selectedRow && (
                <>
                  <label htmlFor="opa-prelim-reported-time">Reported Time</label>
                  <output id="opa-prelim-reported-time" className="opa-prelim-reported-time">{appointmentDate} {selectedRow.reportedTime}</output>
                  <label htmlFor="opa-prelim-report-how">Report How</label>
                  <select id="opa-prelim-report-how" value={booking.reportHow || ""} disabled={!canEdit} onChange={event => setBooking(current => ({ ...current, reportHow: event.target.value }))}>
                    <option value="">&lt;None&gt;</option>
                    <option>In Time</option><option>Early</option><option>Late</option>
                  </select>
                </>
              )}
              <label htmlFor="opa-prelim-slot">Slot#-Time</label>
              <select id="opa-prelim-slot" className="opa-invalid-select" value={selectedToken} disabled={pending || mode === "idle" || !doctor || !booking.medicStaff} onChange={event => loadRow(rows.find(row => row.token === Number(event.target.value)))}>
                <option value="">{mode !== "idle" && doctor && booking.medicStaff ? "Select Reported Slot#" : ""}</option>
                {(selectedRow?.patient && !reportedRows.includes(selectedRow) ? [...reportedRows, selectedRow] : reportedRows).map(row => <option key={row.token} value={row.token}>{row.token} - {row.time}</option>)}
              </select>
            </div>

          {showDetails && (
            <div className="opa-patient-detail-grid">
              <label>Patient</label>
              <select className="danger" disabled={pending} value={selectedRow?.patient || ""} onChange={event => loadRow(rows.find(row => row.patient === event.target.value))}>
                <option value="">Select Reported Patient</option>
                {(selectedRow?.patient && !reportedRows.includes(selectedRow) ? [...reportedRows, selectedRow] : reportedRows).map(row => <option key={row.token} value={row.patient}>{row.patient} ({row.token} - {row.time})</option>)}
              </select>
              <div className="opa-demo-line">{selectedProfile.gender} <span>|</span> {selectedProfile.stage} <span>|</span> {selectedProfile.blood}<br />DOB: {selectedProfile.dob} <span>|</span> {selectedProfile.age}</div>
              <label>Phone-Msg</label>{canEditContact ? <input value={draft.contact.phone} onChange={event => updateContact("phone", event.target.value)} /> : <span className="opa-contact-preview">{draft.contact.phone}</span>}{canEditContact ? <select value={draft.contact.phoneMethod} onChange={event => updateContact("phoneMethod", event.target.value)}><option value=""></option><option>Phone</option><option>WApp</option></select> : <span className="opa-contact-preview">{draft.contact.phoneMethod}</span>}
              <label>Attendant</label>{canEditContact ? <input className="span2" value={draft.contact.attendant} onChange={event => updateContact("attendant", event.target.value)} /> : <span className="opa-contact-preview span2">{draft.contact.attendant}</span>}
              <label>Relationship</label>{canEditContact ? <input className="span2" value={draft.contact.relationship} onChange={event => updateContact("relationship", event.target.value)} /> : <span className="opa-contact-preview span2">{draft.contact.relationship}</span>}
              <label>Phone-Msg</label>{canEditContact ? <input value={draft.contact.attendantPhone} onChange={event => updateContact("attendantPhone", event.target.value)} /> : <span className="opa-contact-preview">{draft.contact.attendantPhone}</span>}{canEditContact ? <select value={draft.contact.attendantMethod} onChange={event => updateContact("attendantMethod", event.target.value)}><option value=""></option><option>Phone</option><option>WApp</option></select> : <span className="opa-contact-preview">{draft.contact.attendantMethod}</span>}
              {canEditContact ? <textarea className="opa-address-box" value={draft.contact.address} onChange={event => updateContact("address", event.target.value)} /> : <div className="opa-address-box opa-contact-preview" aria-label="Patient address">{draft.contact.address}</div>}
              <div className="opa-photo-card">{selectedRow?.patient && <><PatientPortrait patient={{ name: selectedRow.patient, gender: selectedProfile.gender }} /><strong>{selectedRow.patient}</strong></>}</div>
            </div>
          )}
        </div>

        {showDetails && (
          <div className="opa-prelim-patient-box">
            <div className="opa-prelim-patient-head"><strong>Vitals</strong></div>
            <div className="opa-prelim-form">
              <label>What For<select value={draft.whatFor} disabled={!canEditVitals} onChange={event => setDraft({ ...draft, whatFor: event.target.value })}><option>New Instance</option><option>Follow-Up</option><option>First Visit</option></select></label>
              <label>Priority<select value={draft.priority} disabled={!canEditVitals} onChange={event => setDraft({ ...draft, priority: event.target.value })}><option>Normal</option><option>Urgent</option></select></label>
              <label>Billing<select value={draft.billing} disabled={!canEditVitals} onChange={event => setDraft({ ...draft, billing: event.target.value })}><option>Self</option><option>Company</option><option>Insurance</option></select></label>
              <label>Referral From<select value={draft.referral} disabled={!canEditVitals} onChange={event => setDraft({ ...draft, referral: event.target.value })}><option>&lt;None&gt;</option><option>Dr. Sushila</option><option>Dr. Robert</option></select></label>
              <label>Pregnancy<input value={draft.pregnancyStatus} disabled={!canEditVitals} onChange={event => setDraft({ ...draft, pregnancyStatus: event.target.value })} /></label>
              <div className="opa-note-tabs"><button type="button">Notes</button><button type="button">Previous Notes</button><textarea value={selectedRow ? `Appointment confirmed: ${appointmentDate} ${selectedRow.time}` : ""} readOnly /></div>
            </div>
            <div className="opa-vitals-strip">
              {Object.entries({ bp: "BP", temp: "Temp", pulse: "Pulse", spo2: "SpO₂", height: "Height", weight: "Weight" }).map(([key, label]) => (
                <label key={key}><span><input type="checkbox" checked={draft.vitals[key].checked} disabled={!canEditVitals} onChange={event => setVital(key, { checked: event.target.checked, value: event.target.checked ? "" : "N.A." })} />{label}</span><input aria-label={key === "height" ? "Height in centimeters" : key === "weight" ? "Weight in kilograms" : label} value={draft.vitals[key].value} disabled={!canEditVitals || !draft.vitals[key].checked} onChange={event => setVital(key, { value: event.target.value })} /></label>
              ))}
              <label><span>BMI</span><input value={bmi} readOnly /></label>
            </div>
            <div className="opa-prelim-textareas">
              <label>Complaint<textarea value={draft.complaint} disabled={!canEditVitals} maxLength={150} onChange={event => setDraft({ ...draft, complaint: event.target.value })} /></label>
              <label>Observation<textarea value={draft.observation} disabled={!canEditVitals} maxLength={150} onChange={event => setDraft({ ...draft, observation: event.target.value })} /></label>
            </div>
          </div>
        )}
      </section>

      {showDetails && (
        <>
          <section className="opa-prelim-blank" aria-label="Preliminary checkup workspace">
            <div className="opa-slots-head">
              <h2>Appointment Slots</h2>
              <div className="opa-slot-meta">
                <div><strong>Doctor:</strong><span>{doctor}</span></div>
                <div><strong>Date:</strong><span>{slotsDate}</span></div>
                <label><strong>Session#:</strong><select defaultValue="All"><option value="All">&lt;All Sessions&gt;</option></select></label>
              </div>
            </div>
            <div className="opa-prelim-slot-grid">
              <div className="opa-prelim-slot-head"><span>Slot#</span><span>Time</span><span>Status</span><span>Patient Name</span><span>Reported Time</span><span>Checkup Time</span><span>Previous Time</span><span>Actions</span></div>
              {rows.map(row => (
                <div className="opa-prelim-slot-entry" key={row.token}>
                  <button type="button" className={`opa-prelim-slot-row ${selectedToken === row.token ? "active" : ""} ${row.status.toLowerCase()}`} onClick={() => loadRow(row)} disabled={pending || mode === "editing" || !row.patient || (mode === "new" && Boolean(row.checkup))}>
                    <span>{row.token}<i></i></span><span>{row.time}</span><span>{row.status}</span><span>{row.patient || ""}</span><span>{row.reportedTime || ""}</span><span>{row.checkupTime || ""}</span><span></span><span aria-hidden="true"></span>
                  </button>
                  <button
                    type="button"
                    className="opa-prelim-slot-edit"
                    aria-label={"Edit checkup for " + (row.patient || "empty slot")}
                    disabled={pending || mode !== "selecting" || !row.patient}
                    onClick={() => {
                      loadRow(row);
                      setMode("editing");
                    }}
                  >
                    <Pencil className="opa-prelim-slot-icon" size={15} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </section>

        </>
      )}
          <section className="opa-prev-info-exact opa-prelim-previous" aria-busy={Boolean(historyToken && !history && !historyError)}>
            <div className="opa-prev-exact-head">
              <div><h2>Previous Information</h2><p>{entries.length} Entries Recorded</p></div>
              <div className="opa-prev-exact-actions"><button type="button" title="Search Entries" aria-label="Search Entries" data-opa-label="Search Entries" data-opa-icon="17_Search_3A" disabled={!entries.length} aria-expanded={historySearchOpen} onClick={() => { setHistorySearchOpen(!historySearchOpen); setHistoryQuery(""); }}>Search Entries</button></div>
            </div>
            <div className="opa-prev-patient">Patient: <span>{selectedRow?.patient || "—"}</span></div>
            {historySearchOpen && <input type="search" aria-label="Search previous information" value={historyQuery} onChange={event => setHistoryQuery(event.target.value)} />}
            {historyError && <p role="alert">{historyError}</p>}
            {historyToken && entries.length > 0 && previousRows.length === 0 && <p>No matching entries.</p>}
            <div className="opa-prev-exact-scroll">
              <div className="opa-prev-exact-grid">
                <div className="opa-prev-exact-table-head">{["No.", "Entry", "Module", "Report", "Complaint", "Vitals", "Seen By", "Next Visit"].map(label => <span key={label}>{label}</span>)}</div>
                {previousRows.map(row => <div className="opa-prev-exact-row" key={row.id}>{row.cells.map((cell, index) => <span key={index}>{cell || "—"}</span>)}</div>)}
                {Array.from({ length: 12 }, (_, index) => <div className="opa-prev-exact-row blank" key={index} aria-hidden="true" />)}
              </div>
            </div>
            <div className="opa-prev-footer"><span><i /> OP Visit</span><span><i /> IP Visit</span><em>Showing {previousRows.length}/{entries.length}</em></div>
          </section>
    </div>
  );
}

const NEW_SLOT_FORM = { doctor: "", days: DAYS.slice(0, 6), start: "09:00", end: "21:00", duration: 6 };
const DEFAULT_SLOT_FORM = { ...NEW_SLOT_FORM, doctor: DOCTORS[0] };
const EMPTY_SLOT_SESSION = { session: 1, from: "", to: "" };
const EXTENDED_STRUCTURE_ID = "seed-dr-anand-extended";

const structureWeekdays = days => DAYS.slice(0, 6).every((day, index) => days[index] === day) && days.length === 6
  ? "Mon-Sat"
  : days.join(",");

function createBuiltInStructures() {
  const timing = { start: "09:00", end: "16:30", duration: 15 };
  const sessions = [{ session: 1, from: 1, to: 16 }, { session: 2, from: 21, to: 30 }];
  const slots = makeSlots(timing, "", false).map(slot => ({
    ...slot,
    status: slot.token >= 17 && slot.token <= 20 ? "break" : [12, 16, 24, 28].includes(slot.token) ? "buffer" : "free",
    session: slot.token <= 16 ? "Session 1" : slot.token >= 21 ? "Session 2" : "",
  }));
  const extendedTiming = { start: "09:00", end: "21:00", duration: 6 };
  return [
    { id: "seed-dr-anand", doctor: "Dr. Anand", days: DAYS.slice(0, 6) },
    { id: "seed-dr-chandrasekar", doctor: "Dr. Chandrasekar", days: ["Mon", "Wed", "Fri"] },
    { id: "seed-dr-sharmila", doctor: "Dr.Sharmila", days: ["Tue", "Thu", "Sat"] },
    { id: "seed-dr-chandrasekar-weekdays", doctor: "Dr. Chandrasekar", days: DAYS.slice(0, 5) },
  ].map(item => ({ ...item, ...timing, sessions, slots })).concat({
    id: EXTENDED_STRUCTURE_ID,
    doctor: "Dr. Anand",
    days: DAYS.slice(0, 6),
    ...extendedTiming,
    sessions: [],
    slots: makeSlots(extendedTiming, "", false),
  });
}

function mergeSlotStructures(data) {
  const saved = new Map(data.structures.map(item => [item.id, item]));
  const builtIns = createBuiltInStructures();
  const builtInIds = new Set(builtIns.map(item => item.id));
  return [
    ...data.structures.filter(item => !builtInIds.has(item.id)),
    ...builtIns.filter(item => !data.deletedIds.includes(item.id)).map(item => saved.get(item.id) ?? item),
  ];
}

async function slotSettingsRequest(path, method = "GET", data, signal) {
  const response = await fetchAppointment(path, {
    method, signal,
    ...(data && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }),
  });
  if (response.status === 204) return;
  const result = await response.json();
  if (!response.ok) throw new Error(typeof result.detail === "string" ? result.detail : "Check the slot settings and try again.");
  return result;
}

function SlotStructureTab({ structures, setStructures, operations, setOperations }) {
  const defaultStructure = structures.find(item => item.id === "seed-dr-anand");
  const [form, setForm] = useState(() => defaultStructure
    ? { doctor: defaultStructure.doctor, days: defaultStructure.days, start: defaultStructure.start, end: defaultStructure.end, duration: defaultStructure.duration }
    : DEFAULT_SLOT_FORM);
  const [slots, setSlots] = useState(() => defaultStructure?.slots ?? makeSlots(DEFAULT_SLOT_FORM, "", false));
  const [selectedId, setSelectedId] = useState(() => defaultStructure?.id ?? "");
  const [sessions, setSessions] = useState(() => defaultStructure?.sessions ?? []);
  const [draft, setDraft] = useState(EMPTY_SLOT_SESSION);
  const [mode, setMode] = useState("idle");
  const [previousStructureId, setPreviousStructureId] = useState("");
  const [candidateStructureId, setCandidateStructureId] = useState("");
  const [structureShown, setStructureShown] = useState(false);
  const structureSelect = useRef(null);
  const structureStartTime = useRef(null);
  const cancelDialog = useRef(null);
  const [slotPickMode, setSlotPickMode] = useState("");
  const [breakConfirmed, setBreakConfirmed] = useState(() => slots.some(slot => slot.status === "break"));
  const [bufferConfirmed, setBufferConfirmed] = useState(() => slots.some(slot => slot.status === "buffer"));
  const [reportedDuration, setReportedDuration] = useState(operations.reportedDuration ?? "00:15:00");
  const [reminders, setReminders] = useState(operations.reminders ?? ["00:00:01", "07:00:00", "00:01:00", "00:30:00", "00:00:01"]);
  const patientAppEnabled = operations.patientAppEnabled ?? true;
  const [messages, setMessages] = useState(operations.messages ?? ["", "", "", "", ""]);
  const [messageEditor, setMessageEditor] = useState(null);
  const [saving, setSaving] = useState(false);
  const [doctorOptions, setDoctorOptions] = useState(DOCTORS);
  const [slotError, setSlotError] = useState("");
  const [slotNotice, setSlotNotice] = useState("");
  const [operationsNotice, setOperationsNotice] = useState("");
  const [operationsError, setOperationsError] = useState("");
  const persist = async (path, method, data, apply, notice) => {
    const isOperation = path === "slot-operations";
    const setError = isOperation ? setOperationsError : setSlotError;
    const setNotice = isOperation ? setOperationsNotice : setSlotNotice;
    if (saving) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      apply(await slotSettingsRequest(path, method, data));
      setNotice(notice);
    } catch (error) {
      setError(error.message);
    } finally {
      setSaving(false);
    }
  };
  const saveOperations = (data, notice) => persist(
    "slot-operations", "PUT", data,
    saved => setOperations(current => ({ ...current, ...saved })), notice,
  );
  const changeMessage = (index, value) => {
    setMessages(current => current.map((item, position) => position === index ? value : item));
  };
  const workingMinutes = (toMinutes(form.end) - toMinutes(form.start) + 1440) % 1440;
  const counts = useMemo(() => ({ total: slots.length, break: slots.filter(s => s.status === "break").length, buffer: slots.filter(s => s.status === "buffer").length, free: slots.filter(s => s.status === "free").length }), [slots]);
  const isNew = mode === "new";
  const isSelecting = mode === "select";
  const isModifying = mode === "modify";
  const canEditStructure = isModifying || (!selectedId && !isSelecting);
  const showStructureDetails = !isSelecting || structureShown;
  const candidateStructure = structures.find(item => item.id === candidateStructureId);
  const savedStructureIndex = structures.findIndex(item => item.id === selectedId);
  const savedStructure = structures[savedStructureIndex];
  const isPickingBuffer = slotPickMode === "buffer";
  const canStartBuffer = counts.total > 0 && !slotPickMode && Boolean(selectedId || breakConfirmed) && (!isNew || !bufferConfirmed);
  const isReadyForSessions = isNew && breakConfirmed && bufferConfirmed;
  const pendingStructureName = counts.total && form.doctor
    ? `1. ${form.doctor}: (${form.days.length === 6 && DAYS.slice(0, 6).every(day => form.days.includes(day)) ? "Mon-Sat" : form.days.join("-")})`
    : "";
  const slotColumns = useMemo(() => {
    const columns = [];
    for (let index = 0; index < slots.length; index += 30) columns.push(slots.slice(index, index + 30));
    return columns;
  }, [slots]);
  const load = (id, choices = structures) => {
    const item = choices.find(s => s.id === id);
    if (!item) return;
    setSelectedId(id); setForm({ doctor: item.doctor, days: item.days, start: item.start, end: item.end, duration: item.duration }); setSlots(item.slots); setSessions(item.sessions || []);
    setBreakConfirmed(item.slots.some(slot => slot.status === "break"));
    setBufferConfirmed(item.slots.some(slot => slot.status === "buffer"));
  };
  const resetDraft = (defaults = NEW_SLOT_FORM) => {
    setSelectedId("");
    setMode("new");
    setSlotPickMode("");
    setBreakConfirmed(false);
    setBufferConfirmed(false);
    setSessions([]);
    setDraft(EMPTY_SLOT_SESSION);
    setForm(defaults);
    setSlots([]);
  };
  const startNew = async () => {
    if (saving) return;
    setSaving(true);
    setSlotError("");
    setSlotNotice("");
    try {
      const options = await slotSettingsRequest("slot-structures/options");
      setDoctorOptions(options.doctors);
      setPreviousStructureId(selectedId);
      setStructureShown(false);
      resetDraft(options.defaults);
    } catch (error) {
      setSlotError(error.message);
    } finally {
      setSaving(false);
    }
  };
  const refreshStructures = async () => {
    if (saving) return null;
    setSaving(true);
    setSlotError("");
    setSlotNotice("");
    try {
      const choices = mergeSlotStructures(await slotSettingsRequest("slot-structures"));
      setStructures(choices);
      return choices;
    } catch (error) {
      setSlotError(error.message);
      return null;
    } finally {
      setSaving(false);
    }
  };
  const startSelect = async () => {
    const choices = await refreshStructures();
    if (!choices) return;
    if (!choices.length) {
      setSlotNotice("No saved slot structures.");
      return;
    }
    if (mode !== "new") setPreviousStructureId(selectedId);
    const preferred = choices.find(item => item.id === selectedId)
      ?? choices.find(item => item.doctor === form.doctor) ?? choices[0];
    setCandidateStructureId(preferred.id);
    setStructureShown(false);
    setMode("select");
  };
  const showStructure = async () => {
    if (!candidateStructure) return;
    const id = candidateStructure.id;
    const choices = await refreshStructures();
    if (!choices) return;
    if (!choices.some(item => item.id === id)) {
      setCandidateStructureId("");
      setSlotError("This slot structure is no longer available.");
      return;
    }
    load(id, choices);
    setStructureShown(true);
  };
  const hideStructure = async () => {
    const choices = await refreshStructures();
    if (!choices) return;
    setCandidateStructureId(current => choices.some(item => item.id === current) ? current : "");
    setStructureShown(false);
    requestAnimationFrame(() => structureSelect.current?.focus());
  };
  const startModify = async () => {
    if (saving || !isSelecting || !structureShown || !selectedId) return;
    const id = selectedId;
    const choices = await refreshStructures();
    if (!choices) return;
    if (!choices.some(item => item.id === id)) {
      setStructureShown(false);
      setSelectedId("");
      setCandidateStructureId("");
      setSlotError("This slot structure is no longer available.");
      return;
    }
    load(id, choices);
    setMode("modify");
  };
  useEffect(() => {
    if (mode === "select") structureSelect.current?.focus();
    if (mode === "modify") structureStartTime.current?.focus();
  }, [mode]);
  const cancel = () => {
    cancelDialog.current?.close();
    setMode("idle");
    setStructureShown(false);
    setSlotPickMode("");
    setDraft(EMPTY_SLOT_SESSION);
    const restoreId = mode === "select" || mode === "new" ? previousStructureId : selectedId;
    if (restoreId) load(restoreId);
    else {
      setSelectedId("");
      setForm(DEFAULT_SLOT_FORM);
      setSlots(makeSlots(DEFAULT_SLOT_FORM, "", false));
      setSessions([]);
      setBreakConfirmed(false);
      setBufferConfirmed(false);
    }
    setPreviousStructureId("");
  };
  const removeSelected = () => {
    if (!selectedId) return;
    persist("slot-structures/" + encodeURIComponent(selectedId), "DELETE", undefined, () => {
      setStructures(current => current.filter(item => item.id !== selectedId));
      resetDraft();
    }, "Slot structure deleted.");
  };
  const generate = () => {
    const { start, end, duration } = form;
    persist("slot-structures/generate", "POST", { start, end, duration }, result => {
      setSlots(result.slots);
      setSessions([]);
      setDraft(EMPTY_SLOT_SESSION);
      setBreakConfirmed(false);
      setBufferConfirmed(false);
      setSlotPickMode("");
    }, "Time slots generated.");
  };
  const toggleSlot = token => {
    if (!slotPickMode) return;
    setSlots(current => current.map(slot => {
      if (slot.token !== token) return slot;
      if (slot.status === slotPickMode) return { ...slot, status: "free", patient: "" };
      if (slot.status !== "free") return slot;
      return { ...slot, status: slotPickMode, patient: slotPickMode === "break" ? "Tea Break" : "Buffer time" };
    }));
  };
  const startBreakSelection = () => {
    if (!selectedId && mode !== "new") setMode("new");
    setBreakConfirmed(false);
    setSlotPickMode("break");
    setDraft(current => ({ ...current, from: current.from || slots[0].token }));
  };
  const confirmSlotSelection = kind => {
    persist("slot-structures/confirm/" + kind, "POST", { slots }, result => {
      setSlots(result.slots);
      if (kind === "break") setBreakConfirmed(true);
      else {
        setBufferConfirmed(true);
        if (isNew) setDraft(current => ({ ...current, from: result.slots[0]?.token || "", to: "" }));
      }
      setSlotPickMode("");
    }, kind === "break" ? "Break slots confirmed." : "Buffer slots confirmed.");
  };
  const changeSession = selection => {
    persist("slot-structures/session", "POST", {
      slots, sessions, session: Number(draft.session), selection,
    }, result => {
      setSlots(result.slots);
      setSessions(result.sessions);
    }, selection ? "Session configured." : "Session cleared.");
  };
  const createSession = () => {
    if (!draft.from || !draft.to) return;
    changeSession({ session: Number(draft.session), from: Number(draft.from), to: Number(draft.to) });
  };
  const deleteSession = () => changeSession(null);
  const save = () => {
    if (!form.doctor || !form.days.length || !slots.length) {
      setSlotError("Choose a doctor and working days, then generate the slots.");
      return;
    }
    const id = selectedId || "structure-" + crypto.randomUUID();
    const path = selectedId ? "slot-structures/" + encodeURIComponent(id) : "slot-structures";
    persist(path, selectedId ? "PUT" : "POST", { id, ...form, slots, sessions }, saved => {
      setStructures(current => current.some(item => item.id === id)
        ? current.map(item => item.id === id ? saved : item)
        : [saved, ...current]);
      setSelectedId(id);
      setPreviousStructureId("");
      setStructureShown(false);
      setMode("idle");
    }, "Slot structure saved.");
  };
  return (
    <div className={`slot-options-app opa-slot-structure ${isNew ? "slot-options-new" : ""}`} data-slot-pick={slotPickMode || undefined} data-break-confirmed={isNew && breakConfirmed ? "true" : undefined} data-session-ready={isReadyForSessions ? "true" : undefined}>
      <section className="slot-options-panel">
        <header className="slot-options-head"><h2>Slot Options</h2><div><button type="button" title="New" aria-label="New" data-opa-label="New" data-opa-icon="01_New_2G" disabled={saving || isNew || isSelecting || isModifying} onClick={startNew}>New</button><button type="button" title="Select" aria-label="Select" data-opa-label="Select" data-opa-icon="05_Select_2C" disabled={saving || isSelecting || isModifying || Boolean(slotPickMode)} onClick={startSelect}>Select</button><button type="button" title="Modify" aria-label="Modify" data-opa-label="Modify" data-opa-icon="07_Modify_2H" aria-pressed={isModifying} disabled={saving || isModifying || !isSelecting || !structureShown || !selectedId} onClick={startModify}>Modify</button><button type="button" title="Delete" aria-label="Delete" data-opa-label="Delete" data-opa-icon="08_Delete_2E" disabled={saving || !isSelecting || !structureShown || !selectedId} onClick={removeSelected}>Delete</button><button type="button" title="Cancel" aria-label="Cancel" data-opa-label="Cancel" data-opa-icon="09_Cancel_2D" disabled={saving || (mode === "idle" && !slotPickMode)} onClick={() => cancelDialog.current?.showModal()}>Cancel</button></div></header>
        <div className="slot-options-body">
          {slotError && <p role="alert">{slotError}</p>}
          {slotNotice && <p role="status">{slotNotice}</p>}
          <section className="slot-options-section"><h3>Doctor & Slot Structure</h3><div className="slot-options-grid">
            <label>Doctor Name</label><select value={form.doctor} disabled={isSelecting} onChange={e => setForm({ ...form, doctor: e.target.value })}><option value=""></option><option>&lt;ALL&gt;</option>{doctorOptions.map(name => <option key={name}>{name}</option>)}</select>
            <label htmlFor="opa-slot-structure">Structure Name</label><div className="slot-structure-row"><select ref={structureSelect} id="opa-slot-structure" value={isSelecting ? candidateStructureId : selectedId} disabled={saving || !isSelecting || structureShown} onChange={e => setCandidateStructureId(e.target.value)}><option value="">{isNew ? pendingStructureName : "Select Structure"}</option>{structures.map((item, index) => <option key={item.id} value={item.id}>{index + 1}. {item.doctor}: ({structureWeekdays(item.days)})</option>)}</select><button type="button" disabled={saving || !isSelecting || !candidateStructure || structureShown} onClick={showStructure}>Show</button></div>
            {showStructureDetails && <><label>Week-Days</label><div className="slot-day-grid">{DAYS.map(day => <label key={day} className="slot-day"><input type="checkbox" disabled={!canEditStructure} checked={form.days.includes(day)} onChange={() => setForm(current => ({ ...current, days: current.days.includes(day) ? current.days.filter(item => item !== day) : [...current.days, day] }))} />{day}</label>)}{isSelecting && structureShown && <button type="button" className="slot-hide-preview" disabled={saving} onClick={hideStructure}>Hide</button>}</div></>}
          </div></section>
          {showStructureDetails && <fieldset className="opa-slot-edit-fields" disabled={!canEditStructure}>
          <section className="slot-options-section"><h3>OP Timing</h3><div className="slot-timing-grid">
            <label htmlFor="opa-slot-start-time">OP Start Time</label><input ref={structureStartTime} id="opa-slot-start-time" type="time" value={form.start} onChange={e => setForm({ ...form, start: e.target.value })} />
            <label>OP End Time</label><input type="time" value={form.end} onChange={e => setForm({ ...form, end: e.target.value })} />
            <div className="slot-working-period"><span>OP Working Period</span><strong>{Math.floor(workingMinutes / 60)} Hrs. {String(workingMinutes % 60).padStart(2, "0")} Mts.</strong></div>
            <label>Single OP Duration</label><div><input type="number" min="1" value={form.duration} onChange={e => setForm({ ...form, duration: e.target.value })} /> Mts.<button type="button" disabled={saving} onClick={generate}>Generate</button></div>
          </div></section>
          <section className="slot-options-section"><h3>Generated Structure</h3><div className="slot-generated-grid">
            <span>Total Slots</span><strong>{counts.total}</strong>
            <span>Break Slots</span><div><button type="button" className="break" disabled={!counts.total || Boolean(slotPickMode) || (isNew && breakConfirmed)} onClick={startBreakSelection}>Start</button><button type="button" className="break" disabled={saving || slotPickMode !== "break"} onClick={() => confirmSlotSelection("break")}>Confirm</button>{breakConfirmed && <span className="slot-confirmed break">Confirmed</span>}{counts.total > 0 && (!isNew || breakConfirmed) && <b>{counts.break}</b>}</div>
            <span>Buffer Slots</span>
            <div>
              <button type="button" className="buffer" disabled={!canStartBuffer} onClick={() => { setBufferConfirmed(false); setSlotPickMode("buffer"); }}>Start</button>
              <button type="button" className="buffer" disabled={saving || !isPickingBuffer} onClick={() => confirmSlotSelection("buffer")}>Confirm</button>
              {bufferConfirmed && <span className="slot-confirmed buffer">Confirmed</span>}
              {counts.total > 0 && (!isNew || bufferConfirmed) && <b className="buffer">{counts.buffer}</b>}
            </div>
            <span>Available Slots</span>{counts.total > 0 && (!isNew || (breakConfirmed && bufferConfirmed)) ? <strong className="available">{counts.free}</strong> : <div />}
            <span>Create Session</span><div className="slot-session-controls"><select value={draft.session} onChange={e => { const session = Number(e.target.value); setDraft(current => isReadyForSessions && session === 1 ? { session, from: slots[0].token, to: EMPTY_SLOT_SESSION.to } : { ...current, session }); }}>{[1, 2, 3, 4, 5].map(n => <option key={n}>{n}</option>)}</select><select value={draft.from} disabled={!counts.total || (isReadyForSessions && Number(draft.session) === 1)} onChange={e => setDraft(current => ({ ...current, from: e.target.value, to: Number(current.to) >= Number(e.target.value) ? current.to : "" }))}><option value="">No Slot</option>{slots.map(slot => <option key={slot.token} value={slot.token}>{slot.time.replace(/^0/, "")}</option>)}</select><select value={draft.to} disabled={!draft.from || !counts.total} onChange={e => setDraft({ ...draft, to: e.target.value })}><option value="">To Slot</option>{slots.filter(slot => slot.token >= Number(draft.from)).map(slot => <option key={slot.token} value={slot.token}>{slot.token}. {slot.time.replace(/^0/, "")}</option>)}</select><button type="button" disabled={saving || !draft.from || !draft.to} onClick={createSession}>Go</button><button type="button" disabled={saving || !sessions.some(item => Number(item.session) === Number(draft.session))} onClick={deleteSession}>x</button></div>
          </div><footer>{slotPickMode === "break" ? <span className="slot-pick-instruction">Select slots in the Time-Slots Grid and then click ‘Confirm’.</span> : isNew && breakConfirmed && !bufferConfirmed ? <span className="slot-pick-instruction">Click ‘Start’ to select Time-Slots in the right panel. Then click ‘Confirm’.</span> : isReadyForSessions && <span className="slot-pick-instruction">Create Sessions (1-Morning, 2-Evening) by selecting ‘To Slot’ and clicking ‘Go’</span>}<button type="button" disabled={saving} onClick={save}>Save Structure</button></footer></section>
          </fieldset>}
          <section className="slot-options-section saved"><h3>Saved Structures</h3><div><span>Structure Saved As</span><input value={savedStructure ? `${savedStructureIndex + 1}. ${savedStructure.doctor}: (${structureWeekdays(savedStructure.days)})` : ""} readOnly /></div></section>
        </div>
      </section>
      <section className="time-slots-panel">
        <header><h2>Time Slots</h2><span aria-live="polite">{slotPickMode === "break" ? "Select Break slots, then Confirm" : slotPickMode ? "Select buffer slots" : "Select slots after choosing Fix"}</span></header>
        <div className="time-slot-columns">
          {showStructureDetails && slotColumns.map(column => (
            <div className="time-slot-column" key={column[0].token}>
              <div className="time-slot-head"><span>Slot#</span><span>Time</span></div>
              {column.map(slot => (
                <label key={slot.token} className={`time-slot-row ${slot.status}`} title={slot.session || ""}>
                  <input
                    type="checkbox"
                    checked={slot.status === "break" || slot.status === "buffer"}
                    disabled={saving || !slotPickMode || (slot.status !== "free" && slot.status !== slotPickMode)}
                    onChange={() => toggleSlot(slot.token)}
                  />
                  <span>{slot.token}</span><strong>{slot.time.replace(/^0/, "")}</strong>
                </label>
              ))}
            </div>
          ))}
        </div>
      </section>
      <section className="slot-operations-panel-react"><header><h2>Slot Operations</h2></header><div className="slot-operations-body-react">
        {operationsError && <p role="alert">{operationsError}</p>}
        {operationsNotice && <p role="status">{operationsNotice}</p>}
        <section><h3>Reported Time <button type="button" title="Save" aria-label="Save reported time" data-opa-label="Save reported time" data-opa-icon="10_Save_2A" disabled={saving} onClick={() => saveOperations({ reportedDuration }, "Reported time saved.")}>Set</button></h3><div className="reported-duration"><span>Reported Time Duration<small>(Minutes before Appointment Time)</small></span><input aria-label="Reported time duration" value={reportedDuration} disabled={saving} onChange={event => setReportedDuration(event.target.value)} /></div></section>
        <section>
          <h3>Reminders to Patient <button type="button" title="Save" aria-label="Save reminders" data-opa-label="Save reminders" data-opa-icon="10_Save_2A" disabled={saving} onClick={() => saveOperations({ reminders, messages }, "Reminders saved.")}>Save</button></h3>
          <div className="reminder-grid">
            <div className="reminder-row reminder-head"><span></span><span>At</span><span>When</span><span>Message Actions</span></div>
            {["Immediately on Confirmation", "On the Appointment Day morning", "Before Reported Time", "Before Reported Time", "Immediately after Reporting"].map((label, index) => (
              <div className="reminder-row" key={label + index}>
                <span>Reminder-{index + 1}</span>
                <input aria-label={`Reminder ${index + 1} time`} value={reminders[index]} disabled={saving} onChange={event => setReminders(current => current.map((item, itemIndex) => itemIndex === index ? event.target.value : item))} />
                <b>{label}</b>
                <em><button type="button" title="Create reminder message" aria-label="Create reminder message" data-opa-label="Create reminder message" data-opa-icon="02_Add_2G" onClick={() => setMessageEditor({ index, editing: true })}>+</button><button type="button" title="View reminder message" aria-label="View reminder message" data-opa-label="View reminder message" data-opa-icon="06_View_2F" onClick={() => setMessageEditor({ index, editing: false })}>◎</button><button type="button" title="Modify reminder message" aria-label="Modify reminder message" data-opa-label="Modify reminder message" data-opa-icon="07_Modify_2H" onClick={() => setMessageEditor({ index, editing: true })}><Pencil size={12} /></button><button type="button" title="Clear reminder message" aria-label="Clear reminder message" data-opa-label="Clear reminder message" data-opa-icon="24_Clear_1H" onClick={() => { changeMessage(index, ""); setMessageEditor(null); }}>×</button></em>
              </div>
            ))}
          </div>
          <div className="reminder-message-head"><strong>Select Reminder</strong><strong>Select a Message Action</strong></div>
          {messageEditor ? <>
            <textarea className="message-box" aria-label="Reminder message" maxLength={250} value={messages[messageEditor.index]} readOnly={!messageEditor.editing || saving} onChange={event => changeMessage(messageEditor.index, event.target.value)} />
            <p>{messages[messageEditor.index].length} / 250 Characters</p>
          </> : <div className="message-box">Select a reminder action</div>}
        </section>
        <section><h3>Patient App Interaction</h3><div className="patient-app-row-react"><span>Include Patient Interaction in <u>MedicForMe</u> App</span><button type="button" role="switch" aria-checked={patientAppEnabled} aria-label="Patient App Interaction" className={patientAppEnabled ? "enabled" : "disabled"} disabled={saving} onClick={() => saveOperations({ patientAppEnabled: !patientAppEnabled }, "Patient app setting saved.")}>{patientAppEnabled ? "Enabled" : "Disabled"}</button></div></section>
      </div></section>
      <dialog ref={cancelDialog} className="opa-slot-cancel-dialog" aria-labelledby="opa-slot-cancel-title" aria-describedby="opa-slot-cancel-description">
        <h2 id="opa-slot-cancel-title">Cancel Current Interaction</h2>
        <p id="opa-slot-cancel-description">Abort the current Slot Options interaction without saving?</p>
        <footer><button type="button" onClick={cancel}>Yes</button><button type="button" autoFocus onClick={() => cancelDialog.current?.close()}>No</button></footer>
      </dialog>
    </div>
  );
}

function DatedAppointmentGrid({ slots, archived }) {
  return (
    <div className="opa-dated-slot-body">
      <div className="opa-appointment-grid opa-dated-appointment-grid" role="table" aria-label="Dated appointment slots">
        <div className="opa-appointment-grid-head" role="row">
          {["Slot#", "Time", "Status", "Patient Name"].map(label => <span key={label} role="columnheader">{label}</span>)}
          {["Reported", "Checkup", "Previous"].map(label => <span key={label} role="columnheader">{`${label}\nTime`}</span>)}
        </div>
        {slots.map(slot => {
          const status = slot.status === "break" ? "block" : slot.status;
          const { reportedTime: reported, checkupTime: checkup } = slot;
          return (
            <div key={slot.token} role="row" className={`opa-appointment-grid-row ${status} ${slot.session === "Session 2" ? "late-session" : ""}`}>
              <span role="cell" className="slot-no">{slot.token}<i /></span>
              <span role="cell" className="slot-time">{slot.time}</span>
              <span role="cell" className="slot-status">{slot.statusLabel || status.replace(/^./, char => char.toUpperCase())}</span>
              <span role="cell" className="slot-patient">{status === "block" || status === "buffer" ? "" : slot.patient}</span>
              <span role="cell">{slot.reportedTime ?? reported}</span>
              <span role="cell">{slot.checkupTime ?? checkup}</span>
              <span role="cell">{slot.previousTime}</span>
            </div>
          );
        })}
      </div>
      {archived && <span className="opa-dated-watermark" aria-hidden="true">Archived</span>}
    </div>
  );
}

function FixDateToDoctorTab({ structures, setStructures }) {
  const today = createInitialBooking().date;
  const preferredStructure = (doctorName = "<ALL>") => {
    const matching = structures.filter(item => doctorName === "<ALL>" || item.doctor === doctorName);
    return matching.find(item => item.id === EXTENDED_STRUCTURE_ID) || matching[0];
  };
  const defaultStructure = preferredStructure();
  const [selecting, setSelecting] = useState(false);
  const [doctor, setDoctor] = useState("<ALL>");
  const [structureId, setStructureId] = useState(defaultStructure?.id || "");
  const [autoCreate, setAutoCreate] = useState(true);
  const [days, setDays] = useState("2");
  const [startDate, setStartDate] = useState(today);
  const [preview, setPreview] = useState([]);
  const [includedDates, setIncludedDates] = useState([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [datedSlots, setDatedSlots] = useState({});
  const [assignments, setAssignments] = useState([]);
  const [requestPending, setRequestPending] = useState(false);
  const [dateError, setDateError] = useState("");
  const [dateNotice, setDateNotice] = useState("");
  const [showTemplate, setShowTemplate] = useState(false);
  const choices = structures.filter(item => doctor === "<ALL>" || item.doctor === doctor);
  const structure = choices.find(item => item.id === structureId) || preferredStructure(doctor);
  const dayCount = Math.min(366, Math.max(0, Math.trunc(Number(days)) || 0));
  const bookingDates = [];
  const startTime = Date.parse(startDate);
  const workingDays = DAYS.filter(day => structure?.days.includes(day));
  if (Number.isFinite(startTime) && workingDays.length) {
    for (let offset = 0; bookingDates.length < dayCount; offset += 1) {
      const date = new Date(startTime + offset * 86_400_000);
      const day = DAYS[(date.getUTCDay() + 6) % 7];
      if (workingDays.includes(day)) bookingDates.push(date.toISOString().slice(0, 10));
    }
  }
  const endDate = bookingDates.at(-1) ?? "";
  const weekday = date => date ? new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" }).format(new Date(date)) : "";
  const formatDate = date => dateForDisplay(date).replaceAll("-", "/");
  const resolvedDoctor = structure?.doctor === "<ALL>" ? doctor : structure?.doctor;
  const assignmentFor = (name, date) => assignments.find(item => item.doctor === name && item.date === date);
  const isAssigned = (name, date) => Boolean(assignmentFor(name, date));
  const hasDifferentStructure = item => {
    const assignment = assignmentFor(item.doctor, item.date);
    return Boolean(assignment && assignment.structureId !== item.structureId);
  };
  const reportDateError = error => setDateError(error.message === "Slot settings are unavailable."
    ? "Unable to load date structures. Please try again."
    : error.message);
  const bookingStatus = (date, name = resolvedDoctor) => date < today ? "Archived" : isAssigned(name, date) ? "Fixed" : "Free";
  const row = preview.find(item => item.date === selectedDate);
  const apiSlots = row && datedSlots[row.doctor + ":" + row.date];
  const activeSlots = apiSlots;
  const selectedDoctor = row?.doctor;
  const selectedIsAssigned = Boolean(row && isAssigned(row.doctor, row.date));

  useEffect(() => {
    if (!selectedDate || !selectedDoctor || !selectedIsAssigned) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ doctor: selectedDoctor, appointment_date: selectedDate });
    slotSettingsRequest("slots?" + query, "GET", undefined, controller.signal)
      .then(result => {
        if (!controller.signal.aborted) {
          setDatedSlots(current => ({ ...current, [selectedDoctor + ":" + selectedDate]: result.slots }));
        }
      })
      .catch(error => {
        if (!controller.signal.aborted) reportDateError(error);
      });
    return () => controller.abort();
  }, [selectedDate, selectedDoctor, selectedIsAssigned]);
  const visibleDates = showTemplate && structure ? [{ date: "", doctor: structure.doctor, slots: structure.slots }] : preview;
  const toggleDate = date => {
    setIncludedDates(current => current.includes(date) ? current.filter(item => item !== date) : [...current, date]);
  };
  const resetPreview = () => {
    setPreview([]);
    setIncludedDates([]);
    setSelectedDate("");
    setShowTemplate(false);
  };
  const chooseStructure = id => {
    setStructureId(id);
    resetPreview();
  };
  const startDateSelection = async () => {
    setRequestPending(true);
    setDateError("");
    setDateNotice("");
    try {
      const [settings, dates, options] = await Promise.all([
        slotSettingsRequest("slot-structures"),
        slotSettingsRequest("dated-structures?from_date=" + encodeURIComponent(today)),
        slotSettingsRequest("dated-structures/options"),
      ]);
      setStructures(mergeSlotStructures(settings));
      setAssignments(dates.assignments);
      setAutoCreate(options.autoCreate);
      setSelecting(true);
    } catch (error) {
      reportDateError(error);
    } finally {
      setRequestPending(false);
    }
  };
  const mergeAssignments = incoming => {
    setAssignments(current => {
      const byDate = new Map(current.map(item => [item.doctor + ":" + item.date, item]));
      incoming.forEach(item => byDate.set(item.doctor + ":" + item.date, item));
      return [...byDate.values()];
    });
  };
  const showDateTemplate = async () => {
    if (!structure || requestPending) return;
    setRequestPending(true);
    setDateError("");
    try {
      const choices = mergeSlotStructures(await slotSettingsRequest("slot-structures"));
      setStructures(choices);
      if (!choices.some(item => item.id === structure.id)) {
        setShowTemplate(false);
        throw new Error("This slot structure is no longer available.");
      }
      setShowTemplate(true);
    } catch (error) {
      reportDateError(error);
    } finally {
      setRequestPending(false);
    }
  };
  const generatePreview = async () => {
    if (!structure || !startDate || !dayCount || !resolvedDoctor || resolvedDoctor === "<ALL>" || requestPending) return;
    setRequestPending(true);
    setDateError("");
    setDateNotice("");
    try {
      const result = await slotSettingsRequest("dated-structures/preview", "POST", {
        doctor: resolvedDoctor, structure, from_date: startDate, days: dayCount,
      });
      mergeAssignments(result.assignments);
      const dates = result.dates.map(item => ({ ...item, slots: result.slots }));
      setPreview(dates);
      setIncludedDates(dates.filter(item => !item.assignment || item.assignment.structureId === item.structureId).map(item => item.date));
      setSelectedDate(dates[0]?.date || "");
      setShowTemplate(false);
    } catch (error) {
      reportDateError(error);
    } finally {
      setRequestPending(false);
    }
  };
  const toggleAutoCreate = async () => {
    if (requestPending) return;
    setRequestPending(true);
    setDateError("");
    setDateNotice("");
    try {
      const options = await slotSettingsRequest("dated-structures/options", "PUT", { autoCreate: !autoCreate });
      setAutoCreate(options.autoCreate);
      setDateNotice("Auto-create setting saved.");
    } catch (error) {
      reportDateError(error);
    } finally {
      setRequestPending(false);
    }
  };
  const createStructures = async () => {
    if (!includedDates.length || !structure || requestPending) return;
    setRequestPending(true);
    setDateError("");
    setDateNotice("");
    try {
      const alreadySaved = includedDates.every(date => isAssigned(resolvedDoctor, date));
      const result = await slotSettingsRequest("dated-structures", "POST", {
        doctor: resolvedDoctor, structure, dates: includedDates,
      });
      mergeAssignments(result.assignments);
      setSelectedDate(current => includedDates.includes(current) ? current : includedDates[0]);
      setDateNotice(alreadySaved ? "Selected date structures are already saved." : "Date structures saved.");
    } catch (error) {
      reportDateError(error);
    } finally {
      setRequestPending(false);
    }
  };
  return (
    <div className="slot-options-app tab4-fix-date-app">
      <section className="slot-options-panel">
        <header className="slot-options-head"><h2>Date Options</h2><div>
          <button type="button" title="Select" aria-label="Select" data-opa-label="Select" data-opa-icon="05_Select_2C" disabled={selecting || requestPending} onClick={startDateSelection}>Select</button>
          <button type="button" title="Cancel" aria-label="Cancel" data-opa-label="Cancel" data-opa-icon="09_Cancel_2D" disabled={!selecting || requestPending} onClick={() => { setSelecting(false); setDateError(""); setDateNotice(""); setDoctor("<ALL>"); chooseStructure(defaultStructure?.id || ""); }}>Cancel</button>
        </div></header>
        <div className="slot-options-body">
          {dateError && <p role="alert">{dateError}</p>}
          {dateNotice && <p role="status">{dateNotice}</p>}
          <section className="slot-options-section">
            <h3>Doctor &amp; Slot Structure</h3>
            <div className="slot-options-grid">
              <label htmlFor="opa-date-doctor">Doctor Name</label>
              <select id="opa-date-doctor" disabled={!selecting || requestPending || preview.length > 0} value={doctor} onChange={event => { const next = event.target.value; setDoctor(next); chooseStructure(preferredStructure(next)?.id || ""); }}>
                <option>&lt;ALL&gt;</option>{DOCTORS.map(name => <option key={name}>{name}</option>)}
              </select>
              <label htmlFor="opa-date-structure">Structure Name</label>
              <div className="slot-structure-row">
                <select id="opa-date-structure" disabled={!selecting || requestPending || !choices.length || preview.length > 0} value={structure?.id || ""} onChange={event => chooseStructure(event.target.value)}>
                  {!choices.length && <option value=""></option>}
                  {choices.map(item => <option key={item.id} value={item.id}>{structures.indexOf(item) + 1}. {item.doctor}: ({structureWeekdays(item.days)})</option>)}
                </select>
                <button type="button" disabled={!selecting || requestPending || !structure || preview.length > 0} onClick={showDateTemplate}>Show</button>
              </div>
              <label>Week-Days</label>
              <div className="slot-day-grid">{DAYS.map(day => <label key={day} className="slot-day"><input type="checkbox" checked={Boolean(selecting && structure?.days.includes(day))} disabled readOnly />{day}</label>)}</div>
            </div>
          </section>
          <section className="slot-options-section opa-date-manager">
            <h3>Doctor-Slot-Date Manager</h3>
            <div className="opa-date-manager-fields">
              <span>Current Hospital Date</span><span>{dateForDisplay(today).replaceAll("-", "/")} - {weekday(today)}</span>
              <span>Auto-Create Date Structure<br />with Day-Closure Module</span>
              <div className="patient-app-row-react"><button type="button" role="switch" aria-label="Auto-create date structure" aria-checked={autoCreate} disabled={!selecting || requestPending} onClick={toggleAutoCreate}>{autoCreate ? "Enabled" : "Disabled"}</button></div>
              <label htmlFor="opa-date-days">Pre-Booking Days</label>
              <div><input id="opa-date-days" type="number" min="1" max="366" value={days} disabled={!selecting || requestPending} onChange={event => { setDays(event.target.value); resetPreview(); }} /> Days</div>
              <span>Pre-Booking Dates</span>
              <div className="opa-date-range">
                <label htmlFor="opa-date-from">From</label><input id="opa-date-from" type="date" value={startDate} disabled={!selecting || requestPending} onChange={event => { setStartDate(event.target.value); resetPreview(); }} /><small>{weekday(startDate)}</small>
                <label htmlFor="opa-date-to">To</label><input id="opa-date-to" type="date" value={endDate} readOnly /><small>{weekday(endDate)}</small>
                <button type="button" disabled={!selecting || requestPending || !bookingDates.length || resolvedDoctor === "<ALL>"} onClick={generatePreview}>Generate</button>
              </div>
            </div>
            <div className="opa-date-preview">
              <div className="opa-date-preview-head">{["No.", "Hospital Date", "Doctor", "Booking", "Active Appointment Date"].map(label => <span key={label}>{label}</span>)}</div>
              <div className="opa-date-preview-body">
                {preview.length ? preview.map((item, index) => (
                  <div key={item.date} className="opa-date-preview-row" data-status={bookingStatus(item.date)}>
                    <span><input type="checkbox" aria-label={`Include ${formatDate(item.date)}`} checked={includedDates.includes(item.date)} disabled={requestPending || hasDifferentStructure(item)} onChange={() => toggleDate(item.date)} />{index + 1}</span>
                    <span><button type="button" aria-pressed={selectedDate === item.date} onClick={() => setSelectedDate(item.date)}>{formatDate(item.date)} {weekday(item.date)}</button></span>
                    <span>{item.doctor}</span><span>{bookingStatus(item.date)}</span>
                    <span>{weekday(item.date)} {new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" }).format(new Date(item.date))}</span>
                  </div>
                )) : <p>Click Generate to prepare the Doctor-Slot-Date preview.</p>}
              </div>
              <footer><button type="button" disabled={requestPending || !includedDates.length} onClick={createStructures}>Create Structure</button></footer>
            </div>
          </section>
        </div>
      </section>
      <section className="time-slots-panel">
        <header><h2>Time Slots</h2>{visibleDates.length > 0 && <><span className="opa-dated-hospital-date">Hospital Date: {formatDate(today)} - {weekday(today)}</span><span className="opa-dated-doctor">{visibleDates[0].doctor}</span></>}</header>
        {visibleDates.length > 0 && (
          <div className="opa-dated-columns">
            {visibleDates.map(item => {
              const splitAt = Math.ceil(item.slots.length / 2);
              const columns = item.slots.length > 60 ? [item.slots.slice(0, splitAt), item.slots.slice(splitAt)] : [item.slots];
              return (
              <section className="opa-dated-column" key={item.date || item.doctor} data-status={bookingStatus(item.date)} data-split={columns.length > 1}>
                {item.date && <label className="opa-dated-column-head"><input type="checkbox" aria-label={`View appointment slots for ${formatDate(item.date)}`} checked={selectedDate === item.date} onChange={() => setSelectedDate(current => current === item.date ? "" : item.date)} />Pre-Booking Date: {formatDate(item.date)} - {weekday(item.date)}: <strong>{bookingStatus(item.date)}</strong></label>}
                <div className="opa-dated-time-grid" data-split={columns.length > 1}>
                  {columns.map((column, index) => (
                    <div className="time-slot-column" key={index}>
                      <div className="time-slot-head"><span>Slot#</span><span>Time</span></div>
                      {column.map(slot => {
                        const status = slot.status === "block" ? "break" : slot.status;
                        return <label key={slot.token} className={`time-slot-row ${status} ${slot.session === "Session 2" ? "late-session" : ""}`}><input type="checkbox" checked={status === "break" || status === "buffer"} disabled readOnly /><span>{slot.token}{slot.session && <i />}</span><strong>{slot.time.replace(/^0/, "")}</strong></label>;
                      })}
                    </div>
                  ))}
                </div>
                {columns.length === 1 && item.date && bookingStatus(item.date) === "Archived" && <span className="opa-dated-watermark" aria-hidden="true">Archived</span>}
              </section>
              );
            })}
          </div>
        )}
      </section>
      <section className="slot-operations-panel-react">
        <header><h2>Appointment Slots</h2>{row && <><span className="opa-dated-selected-date">{formatDate(row.date)} - {weekday(row.date)}</span><span className="opa-dated-selected-status" data-status={bookingStatus(row.date)}>{bookingStatus(row.date)}</span></>}</header>
        {activeSlots && <DatedAppointmentGrid slots={activeSlots} archived={bookingStatus(row.date) === "Archived"} />}
      </section>
    </div>
  );
}

export default function OPAppointmentsScreen() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("Appointment");
  const contentRef = useRef(null);
  const iconRootRef = useRef(null);
  const [patient, setPatient] = useState(null);
  const [booking, setBooking] = useState(createInitialBooking);
  const [slots, setSlots] = useState([]);
  const [selectedToken, setSelectedToken] = useState("");
  const [appointmentDialog, setAppointmentDialog] = useState(null);
  const [structures, setStructures] = useState(createBuiltInStructures);
  const [slotOperations, setSlotOperations] = useState(null);
  const [slotSettingsError, setSlotSettingsError] = useState("");
  const [slotSettingsAttempt, setSlotSettingsAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setSlotSettingsError("");
    Promise.all([
      slotSettingsRequest("slot-structures", "GET", undefined, controller.signal),
      slotSettingsRequest("slot-operations", "GET", undefined, controller.signal),
    ]).then(([data, operations]) => {
        if (controller.signal.aborted) return;
        setStructures(mergeSlotStructures(data));
        setSlotOperations(operations);
      })
      .catch(error => {
        if (!controller.signal.aborted) setSlotSettingsError(error.message);
      });
    return () => controller.abort();
  }, [slotSettingsAttempt]);
  const confirmAppointment = patch => { setBooking(current => ({ ...current, ...patch, status: "booked" })); setAppointmentDialog("confirmation"); };
  useEffect(() => {
    contentRef.current?.scrollTo({ top: 0, left: 0 });
  }, [activeTab]);

  useEffect(() => {
    const root = iconRootRef.current;
    if (!root) return undefined;

    let hoveredIcon = null;
    const hoverTarget = document.createElement("span");
    hoverTarget.hidden = true;
    hoverTarget.style.cssText = "position:fixed;z-index:30001;cursor:not-allowed;pointer-events:auto";
    hoverTarget.addEventListener("pointerleave", () => { hoverTarget.hidden = true; });
    document.body.appendChild(hoverTarget);

    function updateIconLabels() {
      for (const button of root.querySelectorAll("button[data-opa-icon]")) {
        const active = button.matches(".action-active, .active, [aria-pressed=\"true\"], [aria-selected=\"true\"], :enabled:active");
        const locked = button.disabled || button.closest("[inert]");
        const label = button.dataset.opaLabel + (active ? "-Active" : locked ? "-Disabled" : "");
        if (button.title !== label) button.title = label;
        if (button.getAttribute("aria-label") !== label) button.setAttribute("aria-label", label);
        button.toggleAttribute("data-opa-parent-dimmed", Boolean(button.parentElement?.closest(".is-locked, [aria-disabled=\"true\"], [inert]")));
      }
      if (!hoverTarget.hidden && (!hoveredIcon?.isConnected ||
          (!hoveredIcon.disabled && !hoveredIcon.closest("[inert]")) || !hoveredIcon.getClientRects().length)) {
        hoverTarget.hidden = true;
      }
      if (!hoverTarget.hidden) hoverTarget.title = hoveredIcon.title;
    }

    const observer = new MutationObserver(updateIconLabels);
    observer.observe(root, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["disabled", "inert", "class", "aria-disabled", "aria-pressed", "aria-selected", "title", "aria-label"],
    });
    updateIconLabels();

    const refreshLabels = () => queueMicrotask(updateIconLabels);
    for (const event of ["focusin", "focusout", "pointerdown", "pointerup", "pointercancel"]) {
      root.addEventListener(event, refreshLabels, true);
    }
    root.addEventListener("scroll", () => { hoverTarget.hidden = true; }, true);
    const showDisabledTooltip = event => {
      if (event.target === hoverTarget || event.target.closest?.("button")) return;
      for (const button of root.querySelectorAll("button[data-opa-icon]")) {
        if (!button.disabled && !button.closest("[inert]")) continue;
        const rect = button.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX >= rect.right ||
            event.clientY < rect.top || event.clientY >= rect.bottom) continue;
        hoveredIcon = button;
        hoverTarget.title = button.title;
        Object.assign(hoverTarget.style, {
          left: rect.left + "px",
          top: rect.top + "px",
          width: rect.width + "px",
          height: rect.height + "px",
        });
        hoverTarget.hidden = false;
        return;
      }
    };
    root.addEventListener("pointermove", showDisabledTooltip, true);

    return () => {
      observer.disconnect();
      for (const event of ["focusin", "focusout", "pointerdown", "pointerup", "pointercancel"]) {
        root.removeEventListener(event, refreshLabels, true);
      }
      root.removeEventListener("pointermove", showDisabledTooltip, true);
      hoverTarget.remove();
    };
  }, []);

  return (
    <FileManagementShell workspaceOnly isolatedWorkspace onMainMenu={() => navigate("/main-menu-2")}>
    <div ref={iconRootRef} style={{ flex: 1, minHeight: 0, height: "auto" }} className="op-appointments-screen opa-shared-shell opa-appointment-reference">
      <style>{styles}</style>
      <style>{appointmentFlowStyles}</style>
      <style>{preliminaryFlowStyles}</style>
      <style>{actionIconStyles}</style>
      <div className="opa-window">
        <nav className="opa-tabs" aria-label="Appointment sections">
          {TABS.map((tab, index) => (
            <button key={tab} type="button" className={activeTab === tab ? "active" : ""} aria-current={activeTab === tab ? "page" : undefined} onClick={() => setActiveTab(tab)}>
              {index + 1}. {tab}
            </button>
          ))}
        </nav>
        <div ref={contentRef} className="opa-content">
          {activeTab === "Appointment" && <AppointmentTab booking={booking} setBooking={setBooking} patient={patient} setPatient={setPatient} slots={slots} setSlots={setSlots} selectedToken={selectedToken} setSelectedToken={setSelectedToken} structures={structures} confirmAppointment={confirmAppointment} />}
          {activeTab === "Preliminary Checkup" && <PreliminaryCheckupTab booking={booking} setBooking={setBooking} />}
          {activeTab === "Slot Structure" && (slotOperations ? (
            <SlotStructureTab structures={structures} setStructures={setStructures} operations={slotOperations} setOperations={setSlotOperations} />
          ) : slotSettingsError ? (
            <p role="alert">{slotSettingsError} <button type="button" onClick={() => setSlotSettingsAttempt(attempt => attempt + 1)}>Retry</button></p>
          ) : <p role="status">Loading slot settings…</p>)}
          {activeTab === "Fix Date to Doctor" && <FixDateToDoctorTab structures={structures} setStructures={setStructures} />}
        </div>
      </div>
      {appointmentDialog && (
        <div className="opa-modal" role="dialog" aria-modal="true" aria-labelledby="opa-appointment-dialog-title">
          <section className="opa-confirm-card">
            <button type="button" className="opa-confirm-close" aria-label="Close appointment dialog" title="Close" data-opa-label="Close" data-opa-icon="12_Close_2E" onClick={() => setAppointmentDialog(null)}><X size={16} /></button>
            <div className="opa-confirm-head">
              {appointmentDialog === "confirmation" && <Check size={32} />}
              <div>
                <h2 id="opa-appointment-dialog-title">{appointmentDialog === "details" ? "Appointment Details" : "Appointment confirmed successfully"}</h2>
                {appointmentDialog === "confirmation" && <p>The selected token is booked.</p>}
              </div>
            </div>
            <div className="opa-confirm-summary">
              <span>Patient</span><strong>{patient?.name}</strong>
              <span>Doctor</span><strong>{booking.doctor}</strong>
              <span>Appointment Date</span><strong>{booking.date}</strong>
              <span>Token</span><strong>{booking.token}</strong>
              <span>Time Slot</span><strong>{booking.time}</strong>
              <span>Reporting Time</span><strong>{booking.reportingTime}</strong>
              {appointmentDialog === "details" && <>
                <span>Phone</span><strong>{patient?.phone || "—"}</strong>
                <span>Address</span><strong>{patient?.address || "—"}</strong>
              </>}
            </div>
            <footer className="opa-confirm-actions">
              {appointmentDialog === "details" ? (
                <button type="button" title="Close" aria-label="Close" data-opa-label="Close" data-opa-icon="12_Close_2E" onClick={() => setAppointmentDialog(null)}>Close</button>
              ) : (
                <>
                  <button type="button" title="View Appointment" aria-label="View Appointment" data-opa-label="View Appointment" data-opa-icon="06_View_2F" onClick={() => setAppointmentDialog("details")}>View Appointment</button>
                  <button type="button" className="primary" title="New Appointment" aria-label="New Appointment" data-opa-label="New Appointment" data-opa-icon="01_New_2G" onClick={() => {
                    setAppointmentDialog(null);
                    setPatient(null);
                    setSlots([]);
                    setSelectedToken("");
                    setBooking(createInitialBooking());
                  }}>New Appointment</button>
                </>
              )}
            </footer>
          </section>
        </div>
      )}
    </div>
    </FileManagementShell>
  );
}

const styles = `
.opa-confirm-card{position:relative}.opa-confirm-close{position:absolute;right:10px;top:10px;z-index:1;width:28px;height:28px;border:1px solid #b8d7c8;border-radius:4px;background:#fff;color:#176c58;display:grid;place-items:center;padding:0;cursor:pointer}.opa-confirm-close:hover{background:#f0faf5}.opa-confirm-card .opa-confirm-head{padding-right:56px}
.slot-options-app{height:100%;display:grid;grid-template-columns:545px minmax(520px,1.35fr) 545px;gap:14px;align-items:start}.slot-options-panel,.time-slots-panel,.slot-operations-panel-react{height:768px;border:1px solid #cfd8e3;border-radius:7px;background:#fff;overflow:hidden}.slot-options-head,.time-slots-panel>header,.slot-operations-panel-react>header{height:43px;display:flex;align-items:center;justify-content:space-between;background:#eef1f4;border-bottom:1px solid #cfd8e3;padding:0 13px}.slot-options-head h2,.time-slots-panel h2,.slot-operations-panel-react h2{margin:0;color:#102b42;font-size:18px;font-weight:800}.slot-options-head div{display:flex;gap:6px}.slot-options-head button,.slot-options-section button,.slot-operations-body-react button{height:26px;border:1px solid #23864d;border-radius:4px;background:#2f9b57;color:#fff;padding:0 10px;font-size:11px;font-weight:700}.slot-options-head button:disabled,.slot-options-section button:disabled{background:#c7d2cc;border-color:#c7d2cc;color:#fff}.slot-options-body{height:calc(100% - 43px);padding:10px 12px;overflow:auto}.slot-options-section{border:1px solid #d2dae3;border-radius:6px;background:#fff;margin-bottom:10px;overflow:hidden}.slot-options-section h3{height:30px;margin:0;display:flex;align-items:center;background:#f5f6f8;border-bottom:1px solid #d2dae3;padding:0 10px;color:#445163;font-size:12px;font-weight:800}.slot-options-grid,.slot-timing-grid,.slot-generated-grid{display:grid;grid-template-columns:165px minmax(0,1fr);align-items:center}.slot-options-grid>label,.slot-timing-grid>label,.slot-generated-grid>span,.slot-options-section.saved span{min-height:38px;display:flex;align-items:center;background:#e6e7e9;border-bottom:1px solid #fff;padding:0 10px;color:#1f2937;font-size:12px}.slot-options-grid select,.slot-timing-grid input,.slot-generated-grid select,.slot-generated-grid input,.slot-options-section.saved input{height:29px;border:1px solid #cbd5df;border-radius:4px;background:#fff;padding:0 8px;font:12px Inter;color:#111827}.slot-options-grid>select,.slot-options-grid>.slot-structure-row,.slot-day-grid,.slot-timing-grid>input,.slot-timing-grid>div:not(.slot-working-period),.slot-generated-grid>div,.slot-generated-grid>strong,.slot-options-section.saved div{min-height:38px;display:flex;align-items:center;gap:7px;border-bottom:1px solid #eef1f3;padding:4px 8px}.slot-structure-row select{flex:1}.slot-structure-row button{background:#f6dddd;border-color:#e9c2c2;color:#b85858}.slot-day-grid{flex-wrap:wrap}.slot-day{height:25px;display:inline-flex;align-items:center;gap:4px;background:#dbeafe;border:1px solid #bed7f8;border-radius:5px;padding:0 7px;font-size:11px}.slot-timing-grid{position:relative;grid-template-columns:165px 118px 1fr}.slot-working-period{grid-column:3;grid-row:1 / span 2;align-self:stretch;display:grid;grid-template-rows:1fr 1fr;border-left:1px solid #cfd8e3}.slot-working-period span{display:grid;place-items:center;background:#e6e7e9;font-size:12px}.slot-working-period strong{display:grid;place-items:center;font-size:12px;font-weight:500}.slot-timing-grid label:nth-of-type(3){grid-column:1}.slot-timing-grid label:nth-of-type(3)+div{grid-column:2 / span 2}.slot-timing-grid input[type=number]{width:64px}.slot-timing-grid button{margin-left:auto;background:#b99bd0;border-color:#a883c4;color:#291c36}.slot-generated-grid strong{justify-content:flex-end;font-size:18px}.slot-generated-grid button.break{background:#e58f8f;border-color:#df8181}.slot-generated-grid button.buffer{background:#78b88f;border-color:#68ad81}.slot-generated-grid b{margin-left:auto;color:#d93636}.slot-generated-grid .available{color:#245ec2}.slot-session-controls{width:100%;display:flex}.slot-session-controls select{width:78px}.slot-session-controls button:last-child{background:#fff;border-color:#e4c0c0;color:#b93636}.slot-options-section footer{display:flex;justify-content:flex-end;padding:8px}.slot-options-section footer button{background:#b99bd0;border-color:#a883c4;color:#291c36}.slot-options-section.saved div{display:grid;grid-template-columns:165px 1fr;padding:0}.slot-options-section.saved input{margin:5px 8px}.time-slots-panel>header span{font-size:11px;color:#667085}.time-slot-columns{height:calc(100% - 43px);display:flex;align-items:flex-start;gap:0;padding:8px;overflow:auto}.time-slot-column{width:180px;border-right:1px solid #cfd8e3}.time-slot-head,.time-slot-row{display:grid;grid-template-columns:30px 52px 1fr;align-items:center}.time-slot-head{height:30px;background:#d7e6f5;color:#083b64;font-size:12px;font-weight:800}.time-slot-head span:first-child{grid-column:1 / span 2;text-align:center}.time-slot-row{height:24px;border-bottom:1px solid #edf0f3;color:#004b8d;font-size:12px}.time-slot-row input{margin-left:7px}.time-slot-row strong{font-weight:500;color:#004b8d}.time-slot-row.break{background:#fbe5e5}.time-slot-row.break strong{color:#e51b2b;font-weight:800}.time-slot-row.buffer{background:#e4f3df}.time-slot-row.buffer strong{color:#0a9d31;font-weight:800}.slot-operations-body-react{height:calc(100% - 43px);padding:10px 12px;overflow:auto}.slot-operations-body-react section{border:1px solid #cfd8e3;background:#fff;margin-bottom:14px}.slot-operations-body-react h3{height:32px;margin:0;display:flex;align-items:center;justify-content:space-between;background:#e6e7e9;border-bottom:1px solid #cfd8e3;padding:0 10px;font-size:13px}.slot-operations-body-react h3 button{background:#dff2e3;border-color:#9dd6ad;color:#176c3a}.reported-duration{display:grid;grid-template-columns:210px 1fr;min-height:50px}.reported-duration span{display:flex;flex-direction:column;justify-content:center;background:#e6e7e9;padding:0 10px;font-size:12px}.reported-duration small{font-size:9px;color:#667085}.reported-duration input{width:72px;height:29px;margin:10px;border:1px solid #cbd5df;border-radius:4px;text-align:center}.reminder-grid{display:grid}.reminder-row{display:grid;grid-template-columns:90px 86px minmax(0,1fr) 118px;align-items:center;min-height:34px;border-bottom:1px solid #dbe3eb;font-size:12px}.reminder-row span{padding-left:10px}.reminder-row input{width:70px;height:26px;border:1px solid #cbd5df;border-radius:4px;text-align:center}.reminder-row b{font-weight:500}.reminder-row em{display:flex;gap:5px;justify-content:center;font-style:normal;color:#102b42}.reminder-row em button{width:22px;height:22px;padding:0;background:#fff;border-color:#cbd5df;color:#102b42}.message-box{height:148px;margin:10px;border:1px solid #cbd5df;border-radius:4px;background:#f8fafc;color:#667085;padding:10px;font-size:11px}.slot-operations-body-react p{text-align:right;margin:0 10px 8px;color:#4b5563;font-size:11px}.patient-app-row-react{display:grid;grid-template-columns:1fr 120px;align-items:center;min-height:50px}.patient-app-row-react span{padding:0 10px}.patient-app-row-react button{justify-self:center;border-radius:999px;padding:6px 14px}.patient-app-row-react button.enabled{background:#2f9b57;border-color:#2f9b57;color:#fff}.patient-app-row-react button.disabled{background:#e5e7eb;border-color:#cbd5df;color:#475569}
.op-appointments-screen{height:100vh;min-width:1180px;background:#e9edf2;color:#1f2937;font:13px Inter;overflow:hidden}.op-appointments-screen *{box-sizing:border-box}.opa-window{height:100%;display:flex;flex-direction:column;background:#fff}.opa-tabs{height:52px;background:#fff;border-bottom:1px solid #d7dde5;display:flex;align-items:flex-end;padding:0 18px;gap:22px;box-shadow:0 1px 2px rgba(15,23,42,.04)}.opa-tabs button{position:relative;height:52px;padding:0 2px;border:0;background:transparent;color:#64748b;font-size:14px;font-weight:650;cursor:pointer;transition:color .2s ease,transform .2s ease}.opa-tabs button::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:3px;border-radius:999px 999px 0 0;background:#0f8587;transform:scaleX(0);transform-origin:center;transition:transform .24s ease}.opa-tabs button:hover{color:#0f5f6f;transform:translateY(-1px)}.opa-tabs button.active{color:#0f3443;font-weight:800}.opa-tabs button.active::after{transform:scaleX(1)}.opa-content{flex:1;min-height:0;background:#fff;padding:14px;overflow:auto}.opa-appointment-minimal{height:100%;display:grid;grid-template-columns:545px 724px;gap:14px;align-items:start}.opa-booking-card{height:768px;border:1px solid #d2dae3;background:#fff}.opa-booking-head{height:41px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #d2dae3;background:#f7f9fb;padding:0 13px}.opa-booking-head h2{margin:0;font-size:16px}.opa-booking-actions{display:flex;align-items:center;gap:4px}.opa-booking-actions button{height:26px;border:1px solid #c8d3df;background:#eef2f6;color:#8b98a6;border-radius:2px;padding:0 9px;font-size:11px;font-weight:700}.opa-booking-actions button.active{background:#0f8587;border-color:#0f8587;color:#fff}.opa-booking-actions button.add{width:26px;padding:0;background:#e9fff0;border-color:#16a34a;color:#057a35;display:flex;align-items:center;justify-content:center}.opa-booking-actions button:disabled{opacity:.85}.opa-request-box{height:auto;min-height:311px;margin:10px 8px;border:1px solid #d2dae3;background:#fff}.opa-request-title{height:42px;display:flex;align-items:center;justify-content:space-between;background:#f3f8fc;padding:0 10px}.opa-request-title strong{color:#102b42;font-size:12px}.opa-request-title select{width:110px}.opa-request-grid{display:grid;grid-template-columns:80px 164px 80px 164px;gap:7px 6px;padding:7px}.opa-request-grid label{height:26px;display:flex;align-items:center;background:#e5e8ec;color:#102b42;padding:0 6px;font-size:12px}.opa-request-grid input,.opa-request-grid select,.opa-request-title select{height:28px;border:1px solid #cbd5df;border-radius:4px;background:#f3f6fa;padding:0 8px;font:12px Inter;color:#111827}.opa-request-grid select,.opa-request-title select{font-family:Inter}.opa-appointment-empty{height:768px;border:1px solid #d2dae3;background:#fff;overflow:hidden}.opa-appointment-workspace-head{height:41px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #d2dae3;background:#f7f9fb;padding:0 13px}.opa-appointment-workspace-head h2{margin:0;color:#102b42;font-size:16px}.opa-appointment-workspace-head span{color:#52606d;font-size:11px}.opa-patient-master-card{margin:8px;border:1px solid #ccd7e2;background:#fbfdff}.opa-patient-master-title{height:31px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #d8e2ea;background:#f3f8fc;padding:0 9px}.opa-patient-master-title strong{color:#102b42}.opa-patient-master-title span{color:#0f8587;font-weight:700}.opa-patient-master-grid{display:grid;grid-template-columns:76px minmax(0,1fr) 78px minmax(0,1fr);gap:0;border-bottom:1px solid #d8e2ea}.opa-patient-master-grid span,.opa-patient-master-grid strong{min-height:27px;display:flex;align-items:center;padding:0 7px;border-right:1px solid #e3e9ef;border-bottom:1px solid #e3e9ef;min-width:0}.opa-patient-master-grid span{background:#e8edf2;color:#40536a;font-size:11px}.opa-patient-master-grid strong{font-size:11px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.opa-patient-master-address{white-space:pre-line;padding:7px 9px;color:#304154;font-size:11px;line-height:1.35}.opa-panel{min-width:0;min-height:0;display:flex;flex-direction:column;border:1px solid #d6dee5;border-radius:8px;background:#fff;overflow:hidden;box-shadow:0 2px 6px rgba(30,42,56,.05);position:relative}.opa-panel-title{height:42px;flex:0 0 42px;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 12px;border-bottom:1px solid #d6dee5;background:#eef1f4}.opa-panel-title.coral{background:#eb6367;color:#fff}.opa-panel-title.blue{background:#679cbc;color:#fff}.opa-panel-title.teal{background:#73bfb8;color:#fff}.opa-panel-title h2{margin:0;font-size:16px}.opa-panel-title p{margin:1px 0 0;font-size:10px;opacity:.82}.opa-panel-actions{display:flex;gap:6px}.opa-panel-actions input{height:27px;border:1px solid #c7d0d8;border-radius:4px;padding:0 8px}.opa-panel-body{flex:1;min-height:0;overflow:auto;padding:8px}.opa-three-col{height:100%;display:grid;grid-template-columns:minmax(0,30fr) minmax(0,40fr) minmax(0,30fr);gap:12px}.opa-section{border:1px solid #dde2e7;border-radius:7px;background:#fff;margin-bottom:8px;overflow:hidden}.opa-section-head{min-height:31px;background:#f6f7f9;border-bottom:1px solid #e3e7eb;display:flex;align-items:center;justify-content:space-between;padding:5px 8px;font-size:12px;font-weight:700;color:#334b62}.opa-section-actions{display:flex;gap:4px}.opa-section-actions button,.opa-footer-actions button,.opa-inline-controls button,.opa-session-row button{height:27px;border:1px solid #2f7f80;background:#238486;color:#fff;border-radius:3px;padding:0 8px;font-size:11px;font-weight:700;display:inline-flex;align-items:center;gap:4px}.opa-section-body{padding:8px}.opa-form-grid{display:grid;gap:7px 10px}.opa-form-grid.two{grid-template-columns:repeat(2,minmax(0,1fr))}.opa-form-grid.one{grid-template-columns:1fr}.opa-field{display:grid;grid-template-columns:110px minmax(0,1fr);align-items:center;gap:6px;min-height:30px}.opa-field>span{font-weight:700;color:#26394c}.opa-field input,.opa-field select,.opa-field textarea,.opa-textarea{width:100%;height:28px;border:1px solid #cbd5de;border-radius:4px;background:#fff;padding:0 7px;font:inherit;color:#25374a}.opa-patient-card{display:grid;grid-template-columns:minmax(0,1fr) 120px;gap:8px;margin-top:8px}.opa-demographic{border:1px solid #cbd5de;background:#fbfcfd;padding:7px;font-size:11px;line-height:1.45}.opa-demographic strong,.opa-demographic span{display:block}.opa-demographic p{margin:4px 0 0}.opa-reminder-grid,.opa-vitals-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.opa-reminder-grid div,.opa-vital-tile{border:1px solid #d6dee5;border-radius:6px;background:#fbfcfd;padding:7px}.opa-reminder-grid span,.opa-vital-tile span{display:block;color:#66727f;font-size:11px;font-weight:700}.opa-reminder-grid strong{display:block;color:#18794e;margin-top:3px}.opa-vital-tile input:not([type=checkbox]){margin-top:5px;width:100%;height:28px;border:1px solid #cbd5de;border-radius:4px;padding:0 7px}.opa-footer-actions{display:flex;justify-content:flex-end;gap:7px;padding:7px 0 0}.opa-footer-actions.split{justify-content:space-between}.opa-footer-actions button{background:#fff;color:#34424e;border-color:#c5ced8}.opa-footer-actions button.primary,.opa-section-actions button{background:#73bfb8;border-color:#42978f;color:#fff}.opa-footer-actions button:disabled,.opa-section-actions button:disabled{opacity:.45;cursor:not-allowed}.opa-summary-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-bottom:1px solid #d5e0e7;background:#f3f7fb}.opa-summary-grid.compact{border:1px solid #d6dee5;margin:0 8px 7px}.opa-summary-cell{min-width:0;display:flex;align-items:center;gap:7px;border-right:1px solid #d5e0e7;border-bottom:1px solid #d5e0e7;padding:8px 10px}.opa-summary-cell span{min-width:78px;font-size:11px;font-weight:700;color:#142433}.opa-summary-cell strong{font-size:11px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.opa-legend{min-height:31px;border-bottom:1px solid #b9cbd7;background:#f4f8fb;display:flex;align-items:center;gap:14px;padding:0 10px;font-size:11px;color:#52606d}.opa-legend span{display:flex;align-items:center;gap:4px}.opa-legend i{width:9px;height:9px;border:1px solid #cfd7de;border-radius:2px}.opa-legend .booked{background:#e3edf7}.opa-legend .free{background:#e6f8ed}.opa-legend .break{background:#fff1ce}.opa-legend .buffer{background:#efe4f5}.opa-legend .hold{background:#fff7d6}.opa-date-band{height:34px;display:flex;align-items:center;justify-content:center;background:linear-gradient(90deg,#126c76,#0d7475);color:#fff;font-size:12px;font-weight:750}.opa-slot-grid{height:calc(100% - 196px);min-height:260px;display:flex;flex-direction:column;border-top:1px solid #b9cbd7}.opa-slot-head,.opa-slot-row{display:grid;grid-template-columns:82px 135px 112px minmax(0,1fr) 78px;align-items:center}.opa-slot-head{height:35px;background:#70a6c4;color:#fff;font-weight:700;text-align:center}.opa-slot-head span:nth-child(4){text-align:left}.opa-slot-rows{flex:1;overflow:auto}.opa-slot-row{min-height:36px;border-bottom:1px solid #d9e3e9;font-size:12px}.opa-slot-row:nth-child(even){background:#fbfdfe}.opa-slot-row>div{padding:4px 8px;text-align:center}.opa-slot-row>div:nth-child(4){text-align:left}.opa-slot-row.break{background:#fff1ce}.opa-slot-row.buffer{background:#efe4f5}.opa-slot-row.booked{background:#e3edf7}.opa-slot-row.hold,.opa-slot-row.block{background:#fff7d6}.opa-slot-row.selected{box-shadow:inset 0 0 0 2px #73bfb8}.opa-token{display:flex;align-items:center;justify-content:center;gap:5px}.opa-status-chip{display:inline-flex;min-width:58px;justify-content:center;border-radius:3px;padding:4px 7px;font-size:10px;font-weight:700;text-transform:capitalize}.opa-status-chip.booked{background:#e6f0ff;color:#1260d5}.opa-status-chip.free{background:#e6f8ed;color:#16854a}.opa-status-chip.break{background:#fff0d5;color:#d67500}.opa-status-chip.buffer{background:#f1e5fa;color:#8954b9}.opa-status-chip.hold,.opa-status-chip.block{background:#fff0b8;color:#8a6200}.opa-status-chip.treated,.opa-status-chip.parked,.opa-status-chip.ready,.opa-status-chip.reported{background:#e5e7eb;color:#374151}.opa-slot-row input{width:100%;height:26px;border:0;background:transparent;padding:0 6px;font:inherit}.opa-slot-row input:focus{outline:1px solid #73bfb8;background:#fff}.opa-icon-button{height:25px;width:28px;border:1px solid #c6d3dc;background:#fff;color:#203b4c;display:inline-flex;align-items:center;justify-content:center}.opa-slot-action-cell{position:relative}.opa-popover{position:absolute;right:8px;top:30px;z-index:30;width:170px;border:1px solid #b9cbd7;border-radius:6px;background:#fff;padding:4px;box-shadow:0 8px 24px #173c5530;text-align:left}.opa-popover button{display:block;width:100%;height:28px;border:0;background:#fff;text-align:left;padding:0 8px;font-size:11px}.opa-popover .danger{color:#a33b3b}.opa-prev-head,.opa-prev-row{display:grid;grid-template-columns:82px 70px 125px 130px 130px 120px 80px}.opa-prev-head{height:34px;background:#dcebf8;color:#1f4e82;font-weight:700}.opa-prev-head span,.opa-prev-row span{display:flex;align-items:center;padding:0 8px;border-right:1px solid #d3dde7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.opa-prev-row{height:32px;border-bottom:1px solid #d9e1e8}.opa-inline-note{border:1px solid #cce0ee;background:#f4faff;color:#355468;border-radius:6px;padding:8px 10px;margin:8px 7px;font-size:11px}.opa-inline-note.success{display:flex;align-items:center;gap:6px;color:#18794e;background:#effbf4;border-color:#b9ddc5}.opa-textarea{height:120px;padding:8px;resize:none}.opa-day-list{display:flex;gap:4px;flex-wrap:wrap}.opa-day-list label{background:#dbeafe;border:1px solid #c4daf8;border-radius:5px;padding:3px 5px;font-size:11px}.opa-inline-controls{display:flex;gap:6px;align-items:center}.opa-generated-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border:1px solid #d6dee5}.opa-session-row{display:flex;align-items:center;gap:6px;min-height:40px;border:1px solid #d6dee5;background:#fbfcfd;padding:6px;margin-bottom:7px}.opa-session-row span{font-weight:700;margin-right:auto}.opa-session-row select,.opa-session-row input{height:28px;border:1px solid #cbd5de;border-radius:4px;padding:0 6px;width:68px}.opa-saved-list{display:flex;flex-direction:column;gap:6px}.opa-saved-list button{border:1px solid #d6dee5;background:#fff;text-align:left;padding:8px;border-radius:5px}.opa-saved-list button.active{border-color:#73bfb8;background:#effbf8}.opa-saved-list strong,.opa-saved-list span{display:block}.opa-saved-list span{margin-top:3px;color:#66727f;font-size:11px}.opa-empty,.opa-empty-inline{display:flex;align-items:center;justify-content:center;flex-direction:column;min-height:220px;color:#66727f;text-align:center}.opa-empty h3{margin:10px 0 4px;color:#1f2937}.opa-manager-grid{border:1px solid #d6dee5;border-radius:6px;overflow:hidden}.opa-manager-head,.opa-manager-row{display:grid;grid-template-columns:42px 1fr 88px 74px;align-items:center}.opa-manager-head{height:32px;background:#dcebf8;color:#1f4e82;font-weight:700}.opa-manager-row{height:34px;border:0;border-bottom:1px solid #d9e1e8;background:#fff;text-align:left}.opa-manager-row.active{background:#eff8fd}.opa-manager-row.fixed span:nth-child(3){color:#c62828;font-weight:700}.opa-manager-row.archived span:nth-child(3){color:#a98500;font-weight:700}.opa-manager-row.free span:nth-child(3){color:#16803a}.opa-manager-head span,.opa-manager-row span{padding:0 8px}.opa-toggle{height:28px;border:1px solid #9aa1a8;border-radius:14px;background:#b7bcc2;color:#fff;padding:0 12px}.opa-toggle.active{background:#3a9d5d;border-color:#2d7f4a}.opa-watermark{position:absolute;left:50%;top:56%;transform:translate(-50%,-50%) rotate(-45deg);font-size:44px;font-weight:800;opacity:.14;pointer-events:none}.booking-status-fixed .opa-watermark{color:#dc2626}.booking-status-archived .opa-watermark{color:#c9a600}.booking-status-free-created .opa-watermark{color:#16a34a}.opa-modal{position:fixed;inset:0;z-index:200;display:grid;place-items:center;background:#102a3a73;padding:24px}.opa-confirm-card{width:min(520px,94vw);overflow:hidden;border-radius:12px;background:#fff;box-shadow:0 24px 70px #102a3a4d}.opa-confirm-head{display:flex;align-items:center;gap:12px;padding:18px 20px;background:#e5f5f0;color:#176c58}.opa-confirm-head h2,.opa-confirm-head p{margin:0}.opa-confirm-summary{display:grid;grid-template-columns:140px 1fr;gap:10px 16px;padding:20px}.opa-confirm-summary span{color:#66727f}.opa-confirm-actions{display:flex;justify-content:flex-end;gap:8px;border-top:1px solid #d6dee5;padding:12px 20px}.opa-confirm-actions button{height:32px;border:1px solid #c5ced8;background:#fff;padding:0 14px}.opa-confirm-actions .primary{background:#73bfb8;border-color:#73bfb8;color:#fff}.opa-prelim-layout{height:100%;display:grid;grid-template-columns:545px minmax(520px,1fr) 545px;gap:14px;align-items:start}.opa-medical-card,.opa-prelim-blank,.opa-prev-info-exact{height:768px;border:1px solid #d2dae3;background:#fff;min-width:0}.opa-medical-head,.opa-prev-exact-head{height:41px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #d2dae3;background:#f7f9fb;padding:0 13px}.opa-medical-head h2,.opa-prev-exact-head h2{margin:0;color:#102b42;font-size:16px;font-weight:800}.opa-prev-exact-head p{margin:1px 0 0;color:#718094;font-size:8px;font-weight:500}.opa-reported-box{height:152px;margin:10px 8px;border:1px solid #d2dae3;background:#fff}.opa-reported-head{height:40px;display:flex;align-items:center;justify-content:space-between;background:#f3f8fc;padding:0 8px}.opa-reported-head strong{color:#102b42;font-size:12px}.opa-reported-actions,.opa-prev-exact-actions{display:flex;align-items:center;gap:4px}.opa-reported-actions button{height:26px;border:1px solid #c8d3df;background:#eef2f6;color:#8b98a6;border-radius:2px;padding:0 9px;font-size:11px}.opa-reported-actions button.active{background:#0f8587;border-color:#0f8587;color:#fff}.opa-reported-actions button:disabled{opacity:.82}.opa-reported-grid{display:grid;grid-template-columns:80px 164px 80px 164px;gap:7px 6px;padding:7px}.opa-reported-grid label{height:26px;display:flex;align-items:center;background:#e5e8ec;color:#102b42;padding:0 6px;font-size:12px;white-space:nowrap}.opa-reported-grid input,.opa-reported-grid select{height:28px;border:1px solid #cbd5df;border-radius:4px;background:#f3f6fa;padding:0 8px;font:12px Inter;color:#111827}.opa-reported-grid input{font-family:Inter}.opa-reported-grid .opa-staff-select{border-color:#111;box-shadow:0 0 0 1px #111;background:#fff}.opa-reported-grid .opa-invalid-select{border-color:#ef7171;background:#fde8e8;color:#dc2626}.opa-cell-spacer{height:26px}.opa-prev-exact-actions button{height:25px;border:1px solid #c8d3df;background:#fff;border-radius:3px;color:#40536a;font-size:11px;padding:0 9px}.opa-prev-patient{height:31px;display:flex;align-items:center;border-bottom:1px solid #d2dae3;background:#f6fbff;padding:0 13px;color:#102b42;font-size:12px;font-weight:700}.opa-prev-patient span{font-weight:500;margin-left:4px}.opa-prev-exact-scroll{height:696px;overflow:auto}.opa-prev-exact-grid{min-width:540px}.opa-prev-exact-table-head,.opa-prev-exact-row{display:grid;grid-template-columns:78px 150px 150px 160px}.opa-prev-exact-table-head{height:34px;background:#dcebf8;color:#00467a;font-size:10px;font-weight:800;text-align:center}.opa-prev-exact-table-head span,.opa-prev-exact-row span{display:flex;align-items:center;border-right:1px solid #d3dde7;padding:0 9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.opa-prev-exact-table-head span{justify-content:center}.opa-prev-exact-row{height:32px;border-bottom:1px solid #d9e1e8;color:#1f4e82;font-size:11px}.opa-prev-exact-row.blank span{color:transparent}@media(max-width:1400px){.opa-three-col{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.opa-previous{grid-column:1/-1}.opa-summary-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.opa-prelim-layout{grid-template-columns:545px minmax(360px,1fr);overflow:auto}.opa-prev-info-exact{grid-column:1/-1;width:545px}}`;

const appointmentFlowStyles = `
.opa-appointment-flow{height:100%;display:grid;grid-template-columns:545px 724px;gap:14px;align-items:start;justify-content:start;min-width:0}
.opa-appointment-flow.with-previous{grid-template-columns:545px 724px 545px}
.opa-appointment-flow .opa-booking-card,.opa-flow-panel{height:768px;border:1px solid #cfd8e3;background:#fff;min-width:0}
.opa-appointment-flow .opa-booking-card{overflow:hidden}
.opa-appointment-flow .opa-booking-head,.opa-flow-title{height:41px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #cfd8e3;background:#f2f5f8;padding:0 12px}
.opa-flow-title h2,.opa-appointment-flow .opa-booking-head h2{margin:0;color:#102b42;font-size:18px;font-weight:800}
.opa-flow-title p{margin:1px 0 0;color:#426075;font-size:10px}
.opa-appointment-flow .opa-booking-actions button{height:25px;border-radius:2px;background:#f3f6f8;color:#9aa6b2;border:1px solid #cbd5df;padding:0 9px;font-size:12px}
.opa-appointment-flow .opa-booking-actions button.active,.opa-appointment-flow .opa-booking-actions button:not(:disabled):nth-child(n+4):not(.add, .opa-cancel-button){background:#07858a;border-color:#07858a;color:#fff}
.opa-appointment-flow .opa-booking-actions button.add{width:25px;padding:0;background:#e7fff0;border-color:#008c4a;color:#008c4a;font-size:16px}
.opa-appointment-flow .opa-request-box{height:312px;min-height:312px;margin:8px;border:1px solid #d2dce6;background:#fff}
.opa-appointment-flow .opa-request-title{height:42px;background:#f4f8fb}
.opa-appointment-flow .opa-request-grid{position:relative;grid-template-columns:80px 164px 80px 164px;gap:7px 6px;padding:7px;align-items:start}
.opa-appointment-flow .opa-request-grid label,.opa-reporting-row label,.opa-additional-body label{height:26px;display:flex;align-items:center;background:#e6e8eb;color:#102b42;padding:0 7px;font-size:12px;white-space:nowrap}
.opa-appointment-flow .opa-request-grid input,.opa-appointment-flow .opa-request-grid select,.opa-appointment-flow .opa-request-title select,.opa-reporting-row input,.opa-reporting-row select,.opa-reporting-row button,.opa-additional-body input,.opa-additional-body select{height:28px;border:1px solid #cbd5df;border-radius:4px;background:#f6f8fb;padding:0 8px;font:12px Inter;color:#111827;min-width:0}
.opa-appointment-flow .opa-danger-select{background:#fdeaea!important;border-color:#ef9f9f!important;color:#dc2626!important}
.opa-appointment-flow .opa-request-grid::before{content:"";position:absolute;left:7px;right:7px;top:74px;height:1px;background:#c8d3df}
.opa-appointment-flow .opa-request-grid>label:nth-of-type(5){grid-column:1;grid-row:3}
.opa-appointment-flow .opa-request-grid>.opa-patient-select{grid-column:2;grid-row:3;width:206px}
.opa-appointment-flow .opa-request-grid>label:nth-of-type(6){grid-column:1;grid-row:4}
.opa-appointment-flow .opa-request-grid>.opa-slot-select{grid-column:2;grid-row:4;width:206px}
.opa-patient-demo-inline{position:absolute;right:18px;top:86px;width:190px;min-height:34px;color:#0f2437;font-size:12px;line-height:1.25;padding:0 4px;text-align:center}
.opa-patient-demo-inline span{padding:0 6px}
.opa-inline-pair{display:grid;grid-template-columns:minmax(0,1fr) 90px;gap:7px}
.opa-phone-msg-label{grid-column:1;grid-row:5}.opa-phone-msg-pair{grid-column:2;grid-row:5;grid-template-columns:110px 90px;justify-self:start;width:207px}
.opa-patient-photo-card{position:absolute;right:56px;top:132px;width:102px;text-align:center;color:#dc2626;font-size:11px;border:1px solid #d6dbe2;border-radius:3px;background:#fff;overflow:hidden}
.opa-patient-avatar{width:100px;height:106px;border:0;display:block;object-fit:cover;background:#f7dce8}
.opa-patient-photo-card strong{display:flex;align-items:center;justify-content:center;min-height:20px;padding:2px 3px;font-size:11px;line-height:1.15;color:#d60000;font-weight:500;text-align:center}
.opa-master-address{grid-column:1 / span 3;grid-row:6;width:335px;min-height:50px;border:1px solid #cbd5df;background:#f3f6fa;white-space:pre-line;padding:5px 7px;overflow-wrap:anywhere;font-size:11px;line-height:1.25}
.opa-reporting-box{margin:16px 8px 0;border:1px solid #d2dce6;background:#fff}
.opa-reporting-head{height:42px;display:flex;align-items:center;justify-content:space-between;background:#f4f8fb;border-bottom:1px solid #d2dce6;padding:0 8px}
.opa-reporting-head strong{font-size:13px;color:#102b42}.opa-reporting-head select{width:112px;height:28px}
.opa-reporting-row{display:grid;grid-template-columns:92px 104px 62px 80px 96px;gap:7px;padding:10px 8px}
.opa-additional-box{margin:36px 8px 0;border:1px solid #d2dce6;background:#fff}
.opa-additional-box>label{height:35px;display:flex;align-items:center;gap:8px;background:#f4f8fb;border-bottom:1px solid #d2dce6;padding:0 10px;font-weight:800}
.opa-additional-body{display:grid;grid-template-columns:80px 206px;gap:10px 6px;padding:14px 10px}
.opa-additional-body .opa-inline-pair{grid-template-columns:116px 86px}
.opa-notes-tabs{grid-column:1 / -1;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:31px 78px;margin-top:7px;border:1px solid #cfd8e3}
.opa-notes-tabs button{border:0;border-right:1px solid #cfd8e3;background:#dcebf8;color:#003f72;font:12px Inter}
.opa-notes-tabs button+button{background:#f7f9fb;border-right:0}.opa-notes-tabs textarea{grid-column:1/-1;border:0;resize:none}
.opa-slots-panel{overflow:hidden}.opa-slots-meta{height:52px;display:grid;grid-template-columns:50px minmax(120px,1fr) 45px minmax(260px,1.2fr) 66px 140px;align-items:center;gap:4px;border-bottom:1px solid #d2dce6;background:#fff;padding:0 10px;font-size:12px;white-space:nowrap}
.opa-slots-meta strong{color:#102b42}.opa-slots-meta select{height:28px;border:1px solid #cbd5df;border-radius:3px;background:#fff;font:12px Inter;color:#244058}
.opa-appointment-grid-wrap{height:calc(100% - 93px);overflow-y:auto;overflow-x:hidden;padding:8px}.opa-appointment-grid{width:100%;border:1px solid #cfd8e3}
.opa-appointment-grid-head,.opa-appointment-grid-row{display:grid;grid-template-columns:42px 72px 72px minmax(150px,220px) 66px 66px 66px minmax(78px,1fr);align-items:center}
.opa-appointment-grid-head{height:54px;background:#d7e6f5;color:#003f72;font-size:11px;font-weight:800;text-align:center}
.opa-appointment-grid-head span,.opa-appointment-grid-row span{height:100%;display:flex;align-items:center;border-right:1px solid #dfe5eb;padding:0 6px;min-width:0}
.opa-appointment-grid-head span{justify-content:center;line-height:1.1}.opa-appointment-grid-row{width:100%;height:28px;border:0;border-top:1px solid #ebedf0;background:#fff;text-align:left;color:#004b8d;font:12px Inter}
.opa-appointment-grid-row span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.05}.opa-appointment-grid-row .slot-no,.opa-appointment-grid-row .slot-time,.opa-appointment-grid-row .slot-status,.opa-appointment-grid-row .slot-actions{justify-content:center}.opa-appointment-grid-row .slot-patient{color:#111;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.opa-appointment-grid-row .slot-status{font-weight:700;color:#111}
.opa-appointment-grid-row.free .slot-status{background:transparent;color:inherit}
.opa-appointment-grid-row.booked .slot-status{background:#f0f0f0;color:#202020}
.opa-appointment-grid-row.reported .slot-status{background:#dddddd;color:#202020}
.opa-appointment-grid-row.ready .slot-status{background:#c7c7c7;color:#202020}
.opa-appointment-grid-row.parked .slot-status{background:#858585;color:#fff}
.opa-appointment-grid-row.treated .slot-status{background:#5f5f5f;color:#fff}
.opa-appointment-grid-row.buffer{background:#e9f5e2;color:#0b9f4d}.opa-appointment-grid-row.buffer .slot-time,.opa-appointment-grid-row.buffer .slot-status,.opa-appointment-grid-row.buffer .slot-patient{color:#0b9f4d;font-weight:650}
.opa-appointment-grid-row.block,.opa-appointment-grid-row.unavailable,.opa-appointment-grid-row.cancelled,.opa-appointment-grid-row.absent{background:#fae6e6;color:#d93636}
.opa-appointment-grid-row.block .slot-time,.opa-appointment-grid-row.block .slot-status,.opa-appointment-grid-row.unavailable .slot-status,.opa-appointment-grid-row.cancelled .slot-status,.opa-appointment-grid-row.absent .slot-status{color:#d93636;background:transparent;font-weight:650}
.opa-appointment-grid-row.free .slot-status{color:#111}
.opa-appointment-grid-row.unavailable .slot-time{text-decoration:line-through;text-decoration-thickness:2px}.opa-appointment-grid-row.selected{outline:1px dashed #9ca3af;background:#eef1f5}
.slot-no i{display:inline-block;width:8px;height:8px;border-radius:50%;background:#0aa85d;margin-left:2px}.opa-appointment-grid-row.block .slot-no i,.opa-appointment-grid-row.unavailable .slot-no i,.opa-appointment-grid-row.cancelled .slot-no i,.opa-appointment-grid-row.absent .slot-no i,.opa-appointment-grid-row.booked .slot-no i{background:#dc2626}.slot-actions{gap:5px;color:#9aa7b4}.slot-actions button{width:17px;height:17px;display:inline-grid;place-items:center;border:1px solid #c8d2dc;border-radius:4px;background:#f8fafc;color:#8fa0ad;font:11px Inter;padding:0;cursor:pointer}.slot-actions button:hover{border-color:#0f8587;color:#0f8587;background:#eefafa}.slot-actions button:nth-child(-n+2){color:#ff4d4d;border-color:#ffc6c6}.slot-actions button:nth-child(3){color:#8fa0ad}.slot-actions button:nth-child(4){color:#0f8587;border-color:#9bd8d8}
.opa-previous-panel{overflow:hidden}.opa-prev-buttons{display:flex;gap:5px}.opa-prev-buttons button{height:26px;border:1px solid #cbd5df;background:#fff;border-radius:3px;color:#34495e;font-size:11px;padding:0 9px}
.opa-prev-patient-line{height:31px;display:flex;align-items:center;gap:4px;border-bottom:1px solid #d2dce6;padding:0 10px;color:#102b42;font-size:12px}
.opa-prev-grid-exact{height:650px;overflow:auto}.opa-prev-grid-head,.opa-prev-grid-row{display:grid;grid-template-columns:78px 150px 150px 160px}.opa-prev-grid-head{height:34px;background:#d7e6f5;color:#003f72;font-size:11px;font-weight:800;text-align:center}.opa-prev-grid-head span,.opa-prev-grid-row span{display:flex;align-items:center;border-right:1px solid #d3dce7;padding:0 9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.opa-prev-grid-head span{justify-content:center}.opa-prev-grid-row{height:32px;border-bottom:1px solid #d9e1e8;color:#1f4e82;font-size:11px}.opa-prev-grid-row.blank span{color:transparent}
.opa-prev-footer{height:32px;display:flex;align-items:center;gap:15px;background:#eaf6ff;border-top:1px solid #d2dce6;padding:0 10px;color:#35709f;font-size:11px}.opa-prev-footer i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#168bd2;margin-right:4px}.opa-prev-footer span:nth-child(2) i{background:#62c7b8}.opa-prev-footer em{margin-left:auto;font-style:normal}
`;

const preliminaryFlowStyles = `
.preliminary-checkup-app.opa-prelim-layout{position:relative;grid-template-columns:minmax(360px,30fr) minmax(480px,40fr) minmax(360px,30fr);gap:12px}
.preliminary-checkup-app .opa-medical-card{overflow:auto}
.preliminary-checkup-app .opa-reported-box{height:auto;min-height:374px;margin:8px;border-color:#ccd7e2}
.preliminary-checkup-app .opa-reported-actions button:not(:disabled){background:#fff;color:#26394c}
.preliminary-checkup-app .opa-reported-actions button.active:not(:disabled){background:#0f8587;color:#fff}
.preliminary-checkup-app .opa-patient-detail-grid{position:relative;display:grid;grid-template-columns:78px minmax(130px,1fr) 90px 118px;gap:6px;padding:6px 7px 8px;align-items:start}
.preliminary-checkup-app .opa-patient-detail-grid label{height:26px;display:flex;align-items:center;background:#e5e8ec;color:#102b42;padding:0 6px;font-size:12px}
.preliminary-checkup-app .opa-patient-detail-grid input,.preliminary-checkup-app .opa-patient-detail-grid select{height:28px;border:1px solid #cbd5df;border-radius:4px;background:#f3f6fa;padding:0 8px;font:12px Inter;color:#111827;min-width:0}
.preliminary-checkup-app .opa-patient-detail-grid select.danger{color:#dc2626;background:#fde8e8;border-color:#efb7b7}
.preliminary-checkup-app .opa-patient-detail-grid>label:nth-of-type(1){grid-column:1}
.preliminary-checkup-app .opa-patient-detail-grid>select.danger{grid-column:2}
.preliminary-checkup-app .opa-demo-line{grid-column:3 / span 2;grid-row:1;color:#0f2437;font-size:12px;line-height:1.35;padding:1px 0 0 4px;min-height:32px}
.preliminary-checkup-app .opa-demo-line span{padding:0 6px}
.preliminary-checkup-app .opa-patient-detail-grid>label:nth-of-type(n+2){grid-column:1}
.preliminary-checkup-app .opa-patient-detail-grid>label:nth-of-type(2)+input,.preliminary-checkup-app .opa-patient-detail-grid>label:nth-of-type(5)+input{grid-column:2}
.preliminary-checkup-app .opa-patient-detail-grid>label:nth-of-type(2)+input+select,.preliminary-checkup-app .opa-patient-detail-grid>label:nth-of-type(5)+input+select{grid-column:3}
.preliminary-checkup-app .opa-patient-detail-grid .span2{grid-column:2 / span 2;width:100%}
.preliminary-checkup-app .opa-patient-detail-grid>label:nth-of-type(3),.preliminary-checkup-app .opa-patient-detail-grid>label:nth-of-type(4),.preliminary-checkup-app .opa-patient-detail-grid>label:nth-of-type(5){grid-column:1}
.preliminary-checkup-app .opa-address-box{grid-column:1 / span 4;height:35px;border:1px solid #111;background:#fff;font:12px Inter;line-height:1.1;padding:4px 6px;white-space:pre-line;resize:none;margin-top:2px}
.preliminary-checkup-app .opa-photo-card{position:relative;grid-column:4;grid-row:2 / span 4;width:102px;justify-self:center;text-align:center;color:#dc2626;font-size:10px;margin-top:0}
.preliminary-checkup-app .opa-face{height:112px;background:#dbeafe;border:1px solid #cbd5df;border-radius:3px;display:grid;place-items:end center;overflow:hidden}
.preliminary-checkup-app .opa-face::before{content:"";position:absolute;width:54px;height:54px;border-radius:50%;background:#c98755;top:18px;left:24px;box-shadow:0 -11px 0 4px #2f241f}
.preliminary-checkup-app .opa-face span{position:relative;z-index:1;display:grid;place-items:center;width:62px;height:42px;background:#2f73c9;color:#fff;border-radius:30px 30px 0 0;font-weight:800;margin-bottom:0}
.preliminary-checkup-app .opa-photo-card strong{display:block;margin-top:8px;font-size:10px;color:#dc2626}
.preliminary-checkup-app .opa-prelim-patient-box{margin:8px;border:1px solid #ccd7e2;background:#fff}
.preliminary-checkup-app .opa-prelim-patient-head{height:30px;display:flex;align-items:center;justify-content:space-between;background:#f3f8fc;border-bottom:1px solid #d2dae3;padding:0 8px;color:#102b42;font-size:12px}
.preliminary-checkup-app .opa-prelim-patient-head span{color:#c62828;font-weight:700}
.preliminary-checkup-app .opa-prelim-form{display:grid;grid-template-columns:245px minmax(0,1fr);gap:7px 9px;padding:8px}
.preliminary-checkup-app .opa-prelim-form label,.preliminary-checkup-app .opa-prelim-textareas label{display:flex;flex-direction:column;gap:3px;font-size:11px;font-weight:700;color:#26394c}
.preliminary-checkup-app .opa-prelim-form label.wide{grid-column:1/-1}
.preliminary-checkup-app .opa-prelim-form select,.preliminary-checkup-app .opa-prelim-form input,.preliminary-checkup-app .opa-prelim-form textarea,.preliminary-checkup-app .opa-prelim-textareas textarea,.preliminary-checkup-app .opa-vitals-strip input{border:1px solid #cbd5df;border-radius:4px;background:#fff;font:12px Inter;color:#111827}
.preliminary-checkup-app .opa-prelim-form select{height:27px;padding:0 7px}
.preliminary-checkup-app .opa-prelim-form input{height:27px;padding:0 7px}
.preliminary-checkup-app textarea{resize:none;padding:6px 7px}
.preliminary-checkup-app .opa-prelim-form textarea{height:58px}
.preliminary-checkup-app .opa-note-tabs{grid-column:2;grid-row:1 / span 4;border:1px solid #cbd5df;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:28px 1fr;background:#fff}
.preliminary-checkup-app .opa-note-tabs button{border:0;border-right:1px solid #cbd5df;background:#dcebf8;color:#003f72;font:12px Inter}
.preliminary-checkup-app .opa-note-tabs button+button{background:#fff;border-right:0}
.preliminary-checkup-app .opa-note-tabs textarea{grid-column:1/-1;border:0;height:126px}
.preliminary-checkup-app .opa-vitals-strip{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:7px;padding:0 8px 8px}
.preliminary-checkup-app .opa-vitals-strip label{min-width:0}
.preliminary-checkup-app .opa-vitals-strip span{height:20px;display:flex;align-items:center;gap:3px;font-size:10px;color:#4b5563;white-space:nowrap}
.preliminary-checkup-app .opa-vitals-strip input[type="text"],.preliminary-checkup-app .opa-vitals-strip input:not([type]){height:25px;width:100%;padding:0 6px}
.preliminary-checkup-app .opa-vitals-strip input:disabled,.preliminary-checkup-app textarea:disabled,.preliminary-checkup-app select:disabled{background:#eeeeee;color:#777;opacity:1}
.preliminary-checkup-app .opa-prelim-textareas{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:0 8px 8px}
.preliminary-checkup-app .opa-prelim-textareas textarea{height:58px}
.preliminary-checkup-app .opa-slots-head{height:94px;display:grid;grid-template-rows:42px 51px;align-items:stretch;border-bottom:1px solid #d2dae3;background:#f7f9fb;padding:0}
.preliminary-checkup-app .opa-slots-head h2{height:42px;margin:0;display:flex;align-items:center;border-bottom:1px solid #d2dae3;padding:0 14px;color:#102b42;font-size:18px;font-weight:800}
.preliminary-checkup-app .opa-slot-meta{height:51px;display:grid;grid-template-columns:66px minmax(150px,1fr) 52px minmax(230px,1.35fr) 72px minmax(150px,210px);grid-template-rows:1fr 1fr;align-items:center;column-gap:0;row-gap:0;padding:0 8px;font-size:12px;color:#0f2437;white-space:nowrap;min-width:0}
.preliminary-checkup-app .opa-slot-meta strong{font-weight:800;color:#102b42}
.preliminary-checkup-app .opa-slot-meta select{width:100%;height:28px;border:1px solid #111;border-radius:4px;background:#fff;font:12px Inter}
.preliminary-checkup-app .opa-prelim-slot-grid{height:calc(100% - 94px);overflow:auto;padding:8px 8px 0}
.preliminary-checkup-app .opa-prelim-slot-head,.preliminary-checkup-app .opa-prelim-slot-row{display:grid;grid-template-columns:36px 62px 64px minmax(220px,1fr) 62px 62px 62px 112px;align-items:center;min-width:682px}
.preliminary-checkup-app .opa-prelim-slot-head{height:54px;background:#dcebf8;color:#00467a;font-size:11px;font-weight:800;text-align:center}
.preliminary-checkup-app .opa-prelim-slot-head span,.preliminary-checkup-app .opa-prelim-slot-row span{height:100%;border-right:1px solid #d3dde7;padding:0 7px;display:flex;align-items:center;min-width:0}
.preliminary-checkup-app .opa-prelim-slot-head span{justify-content:center;white-space:normal;line-height:1.15;text-align:center;overflow:visible;text-overflow:clip}
.preliminary-checkup-app .opa-prelim-slot-row span{overflow:visible;text-overflow:clip;white-space:nowrap}
.preliminary-checkup-app .opa-prelim-slot-row{width:100%;min-width:682px;height:24px;border:0;border-bottom:1px solid #d9e1e8;background:#fff;color:#004b8d;text-align:left;font:12px Inter}
.preliminary-checkup-app .opa-prelim-slot-row:disabled{color:#94a3b8;cursor:not-allowed}
.preliminary-checkup-app .opa-prelim-slot-row.active{box-shadow:none;background:#fff}
.preliminary-checkup-app .opa-prelim-slot-row span:nth-child(1),.preliminary-checkup-app .opa-prelim-slot-row span:nth-child(2),.preliminary-checkup-app .opa-prelim-slot-row span:nth-child(5),.preliminary-checkup-app .opa-prelim-slot-row span:nth-child(6),.preliminary-checkup-app .opa-prelim-slot-row span:nth-child(7),.preliminary-checkup-app .opa-prelim-slot-row span:nth-child(8){justify-content:center}
.preliminary-checkup-app .opa-prelim-slot-row span:nth-child(3){justify-content:center;font-weight:700;color:#111}
.preliminary-checkup-app .opa-prelim-slot-row.treated span:nth-child(3),.preliminary-checkup-app .opa-prelim-slot-row.parked span:nth-child(3){background:#5d5d5d;color:#fff;align-self:stretch;display:flex;align-items:center;justify-content:center}
.preliminary-checkup-app .opa-prelim-slot-row.ready span:nth-child(3),.preliminary-checkup-app .opa-prelim-slot-row.reported span:nth-child(3),.preliminary-checkup-app .opa-prelim-slot-row.booked span:nth-child(3){color:#111}
.preliminary-checkup-app .opa-prelim-slot-row.buffer{background:#e8f5df}
.preliminary-checkup-app .opa-prelim-slot-row.block{background:#fdeaea;color:#e11d48}
.preliminary-checkup-app .opa-prelim-slot-row.free span:nth-child(3){color:#111}
.preliminary-checkup-app .opa-prelim-slot-row i{display:inline-block;width:8px;height:8px;border-radius:50%;background:#16a34a;margin-left:2px}
.preliminary-checkup-app .opa-prelim-slot-row.block i,.preliminary-checkup-app .opa-prelim-slot-row.booked i{background:#dc2626}
.preliminary-checkup-app .opa-prelim-slot-row span:last-child{text-align:center;color:#9ca3af}
.preliminary-checkup-app .opa-prev-float{display:none}
.preliminary-checkup-app .opa-prev-float:hover{background:#0b6f72}
.preliminary-checkup-app .opa-prev-drawer-backdrop{display:none}
.preliminary-checkup-app .opa-prev-drawer{position:static;z-index:auto;width:auto;height:768px;transform:none;transition:none;box-shadow:none;border:1px solid #d2dae3;background:#fff}
.preliminary-checkup-app .opa-prev-drawer.open{transform:none}
.preliminary-checkup-app .opa-prev-drawer .opa-prev-exact-scroll{height:696px}

`;

const actionIconStyles = `
.op-appointments-screen button[data-opa-icon] {
  position: relative;
  display: inline-grid;
  place-items: center;
  box-sizing: border-box;
  border: 0 !important;
  border-radius: 0 !important;
  padding: 0 !important;
  background: transparent var(--opa-action-icon) center / contain no-repeat !important;
  color: transparent !important;
  font-size: 0 !important;
  line-height: 0;
  cursor: pointer;
  pointer-events: auto;
  opacity: 1;
  filter: none;
}
.op-appointments-screen :is(.opa-booking-actions, .opa-reported-actions, .slot-options-head, .opa-confirm-actions, .opa-prev-buttons, .opa-prev-exact-actions) button[data-opa-icon],
.op-appointments-screen .slot-operations-body-react h3 button[data-opa-icon],
.op-appointments-screen button.opa-confirm-close[data-opa-icon] {
  display: inline-flex;
  flex: 0 0 30px;
  width: 30px;
  min-width: 30px;
  height: 30px;
}
.op-appointments-screen button[data-opa-icon] :is(svg, span) {
  visibility: hidden;
}
.op-appointments-screen button[data-opa-icon]:enabled:active,
.op-appointments-screen button[data-opa-icon]:is(.action-active, .active, [aria-pressed="true"], [aria-selected="true"]) {
  opacity: 1;
  filter: none;
  box-shadow: inset 0 0 0 2px #fff;
}
.op-appointments-screen button[data-opa-icon]:disabled {
  cursor: not-allowed;
  pointer-events: none;
  opacity: 1 !important;
  filter: none !important;
  overflow: hidden;
}
.op-appointments-screen button[data-opa-icon]:disabled:not(.action-active, .active, [aria-pressed="true"], [aria-selected="true"]) {
  box-shadow: none;
}
.op-appointments-screen button[data-opa-icon]:disabled:not(.action-active, .active, [aria-pressed="true"], [aria-selected="true"]):not([data-opa-parent-dimmed="true"])::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 1;
  background: rgba(255, 255, 255, 0.45);
  pointer-events: none;
  border-radius: 0;
  outline: 1px solid #999a9c;
  outline-offset: -4px;
}
.op-appointments-screen button[data-opa-icon="01_New_2G"] {
  --opa-action-icon: url("/icons/01_New_2G_Enabled.png");
}
.op-appointments-screen button[data-opa-icon="02_Add_2G"] {
  --opa-action-icon: url("/icons/02_Add_2G_Enabled.png");
}
.op-appointments-screen button[data-opa-icon="05_Select_2C"] {
  --opa-action-icon: url("/icons/05_Select_2C_Enabled.png");
}
.op-appointments-screen button[data-opa-icon="06_View_2F"] {
  --opa-action-icon: url("/icons/06_View_2F_Enabled.png");
}
.op-appointments-screen button[data-opa-icon="07_Modify_2H"] {
  --opa-action-icon: url("/icons/07_Modify_2H_Enabled.png");
}
.op-appointments-screen button[data-opa-icon="08_Delete_2E"] {
  --opa-action-icon: url("/icons/08_Delete_2E_Enabled.png");
}
.op-appointments-screen button[data-opa-icon="09_Cancel_2D"] {
  --opa-action-icon: url("/icons/09_Cancel_2D_Enabled.png");
}
.op-appointments-screen button[data-opa-icon="10_Save_2A"] {
  --opa-action-icon: url("/icons/10_Save_2A_Enabled.png");
}
.op-appointments-screen button[data-opa-icon="12_Close_2E"] {
  --opa-action-icon: url("/icons/12_Close_2E_Enabled.png");
}
.op-appointments-screen button[data-opa-icon="13_Go_1F"] {
  --opa-action-icon: url("/icons/13_Go_1F_Enabled.png");
}
.op-appointments-screen button[data-opa-icon="17_Search_3A"] {
  --opa-action-icon: url("/icons/17_Search_3A_Enabled.png");
}
.op-appointments-screen button[data-opa-icon="24_Clear_1H"] {
  --opa-action-icon: url("/icons/24_Clear_1H_Enabled.png");
}
.op-appointments-screen button[data-opa-icon="25_Options_3B"] {
  --opa-action-icon: url("/icons/25_Options_3B_Enabled.png");
}
`;
