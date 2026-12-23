import { useRef } from "react";
import { Camera, MapPin, Upload, UserRound } from "lucide-react";
import { assignmentFields, personnelDisciplines, profileStatuses, workStatuses } from "../../../data/personnelMockData";
import { assignmentSlots } from "../../../data/personnelAssignments";
import { assignmentDropdown, pickableAssignments } from "./assignmentUtils";
import { ageFromDate, fullName, latestDesignation } from "./personnelUtils";
import { Action, Field, Section } from "./controls";
import PhotoCamera from "./PhotoCamera";

const contactFields = [
  ["address1", "Address-1"], ["address2", "Address-2"], ["city", "City"], ["pin", "Pin"],
  ["state", "State"], ["country", "Country"], ["phone1", "Phone-1", "tel"],
  ["phone2", "Phone-2", "tel"], ["username", "Username", "text"],
];

function PhotoCard({ profile, editing, change, onError }) {
  const upload = useRef(null);
  const summary = [
    ageFromDate(profile.birthDate) !== null ? `${ageFromDate(profile.birthDate)} yrs` : "",
    profile.gender, profile.birthDate.replaceAll("-", "/"), profile.maritalStatus, profile.bloodGroup,
  ].filter(Boolean).join(" | ");

  const readPhoto = (event) => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type) || file.size > 1_500_000) {
      onError("Choose a JPG, PNG, WebP, or GIF image up to 1.5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => change("photo", reader.result);
    reader.onerror = () => onError("Could not read the selected photo.");
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col justify-center gap-2 rounded border border-slate-200 bg-white p-3">
      <div>
        <p className="text-base font-bold">{fullName(profile) || "Profile photo"}</p>
        <p className="text-xs text-slate-600">{latestDesignation(profile)}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <div className="grid h-24 w-24 place-items-center overflow-hidden rounded border border-slate-300 bg-slate-100 text-slate-500">
          {profile.photo ? <img src={profile.photo} alt="Personnel photo" className="h-full w-full object-cover" /> : <UserRound size={44} strokeWidth={1.25} aria-hidden="true" />}
        </div>
        <div className="grid gap-1">
          <Action disabled={!editing} onClick={() => upload.current.click()}><Upload size={12} /> Upload</Action>
          <PhotoCamera disabled={!editing} onCapture={(photo) => change("photo", photo)} onError={onError}>
            <Camera size={12} /> Camera
          </PhotoCamera>
          <Action disabled={!editing || !profile.photo} onClick={() => change("photo", "")}>Clear</Action>
        </div>
        <input ref={upload} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={readPhoto} />
      </div>
      {summary && <p className="text-center text-xs text-slate-600">{summary}</p>}
    </div>
  );
}

export default function ProfilePanel({
  profiles, profile, mode, hasSelection, selectProfile, openPanel, onNew, onModify, onCancel,
  onSave, onDelete, onError, message, change, selector, setSelector, search, setSearch, onSearch,
  formRef, changeAssignment, lookups, openPicker,
}) {
  const editing = mode !== "view";
  const field = (key, label, props) => (
    <Field key={key} label={label} value={profile[key]} editing={editing} onChange={(value) => change(key, value)} {...props} />
  );
  const locate = () => {
    if (!navigator.geolocation) {
      onError("Location is unavailable. You can enter the coordinates manually.");
      return;
    }
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      change("latitude", coords.latitude.toFixed(6));
      change("longitude", coords.longitude.toFixed(6));
    }, () => onError("Location could not be read. Enter the coordinates manually or allow location access."),
    { timeout: 10000 });
  };

  return (
    <form ref={formRef} className="@container flex h-full min-h-0 min-w-0 flex-col rounded border border-slate-300 bg-white" onSubmit={onSave}>
      <header className="flex flex-wrap items-center justify-between gap-2 rounded-t bg-[#75b6b2] px-3 py-2">
        <h2 className="font-bold text-slate-950">Personnel Profile</h2>
        <div className="flex flex-wrap gap-1">
          <Action disabled={editing} onClick={onNew}>New</Action>
          <Action disabled={editing || !selector} onClick={() => selectProfile(selector)}>Select</Action>
          <Action disabled={editing || !hasSelection} onClick={onModify}>Modify</Action>
          <Action disabled={!editing} type="submit" primary>Save</Action>
          <Action disabled={!editing} onClick={onCancel}>Cancel</Action>
          <Action disabled={editing || !hasSelection} onClick={onDelete} danger>Delete</Action>
        </div>
      </header>
      <div className="min-h-0 space-y-3 overflow-auto p-3 pr-12 xl:pr-3">
        <div className="grid gap-2 @min-[460px]:grid-cols-2">
          <Field label="Name" value={selector} editing={!editing} onChange={setSelector} options={profiles.map((entry) => ({
            value: entry.staffId,
            label: `${[entry.name, entry.initial].filter(Boolean).join(" ")} - ${entry.staffId}`,
          }))} />
          <div className="flex min-w-0 items-end gap-1">
            <div className="min-w-0 flex-1">
              <Field label="Name / Staff ID" value={search} editing={!editing} onChange={setSearch}
                onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); onSearch(); } }} />
            </div>
            <Action disabled={editing || !search.trim()} onClick={onSearch}>Search</Action>
          </div>
        </div>
        {message && <p role={message.error ? "alert" : "status"} className={message.error ? "text-xs text-red-700" : "text-xs text-teal-800"}>{message.text}</p>}
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-teal-800">{editing ? (mode === "new" ? "New personnel record" : "Modifying personnel record") : profile.discipline}</p>
          {editing && field("discipline", "Qualified Discipline", { options: personnelDisciplines, required: true })}
        </div>
        <div className="grid items-start gap-3 @min-[400px]:grid-cols-2">
          <div className="grid gap-3">
            <Section title="Primary Information">
              <div className="grid grid-cols-[1.5fr_1fr] gap-2">
                {field("staffId", "Staff ID", { required: true })}
                {field("initial", "Initial")}
              </div>
              <div className="grid grid-cols-[4.6rem_minmax(0,1fr)] gap-2">
                {field("salutation", "Title", { options: ["Dr.", "Mr.", "Mrs.", "Ms.", "Mx."] })}
                {field("name", "Name", { required: true })}
              </div>
              {field("gender", "Gender", { options: ["Male", "Female", "Non-binary", "Prefer not to say"] })}
              <div className="grid grid-cols-[1.5fr_1fr] gap-2">
                {field("birthDate", "Date of Birth", { placeholder: "DD-MM-YYYY", maxLength: 10 })}
                <Field label="Age" value={ageFromDate(profile.birthDate) ?? ""} />
              </div>
              <div className="grid grid-cols-[1.5fr_1fr] gap-2">
                {field("maritalStatus", "Marital Status", { options: ["Single", "Married", "Living Together", "Separated", "Divorced", "Widowed"] })}
                {field("bloodGroup", "Bl. Grp", { options: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] })}
              </div>
            </Section>
            <Section title="Professional Profile" action={<Action onClick={() => openPanel("history", "designation")}>+ History</Action>}>
              <Field label="Designation" value={latestDesignation(profile)} />
              {field("qualification", "Qualification")}
              {field("workStatus", "Work Status", { options: workStatuses })}
              {field("profileStatus", "Profile Status", { options: profileStatuses })}
            </Section>
            <Section title="Work Assignment (Option-1)" action={<Action onClick={() => openPanel("history", "assignment")}>+ Options</Action>}>
              {assignmentFields.map(([key, label, options]) => (
                <div key={key} className="flex items-end gap-1">
                  <div className="min-w-0 flex-1">
                    {field(key, label, {
                      value: assignmentSlots(profile[key])[0],
                      options: assignmentDropdown(profile, key, options, 0, lookups),
                      onChange: (value) => changeAssignment(key, 0, value),
                    })}
                  </div>
                  {pickableAssignments.has(key) && <Action onClick={() => openPicker(key)}>Pick</Action>}
                </div>
              ))}
            </Section>
          </div>
          <div className="grid gap-3">
            <PhotoCard profile={profile} editing={editing} change={change} onError={onError} />
            <Section title="Contact Information">
              <div className="grid grid-cols-2 gap-2">
                {contactFields.map(([key, label, type]) => (
                  <div className={["city", "pin", "state", "country"].includes(key) ? "" : "col-span-2"} key={key}>
                    {field(key, label, { type })}
                  </div>
                ))}
              </div>
              <div className="flex items-end gap-1">
                <div className="grid min-w-0 flex-1 grid-cols-2 gap-2">
                  {field("latitude", "Lat-Long · Latitude", { type: "number", min: -90, max: 90, step: "any" })}
                  {field("longitude", "Longitude", { type: "number", min: -180, max: 180, step: "any" })}
                </div>
                <Action disabled={!editing} onClick={locate} title="Use current location" aria-label="Use current location"><MapPin size={14} /></Action>
              </div>
            </Section>
            <Section title="Care Of / Emergency Contact">
              {field("relationship", "Relationship")}
              {field("careName", "C/o. Name")}
              {field("carePhone1", "C/o. Phone-1", { type: "tel" })}
              {field("carePhone2", "C/o. Phone-2", { type: "tel" })}
            </Section>
          </div>
        </div>
      </div>
    </form>
  );
}
