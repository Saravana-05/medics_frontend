import { useEffect, useId, useRef, useState } from "react";
import { Plus, X, Check } from "lucide-react";
const FAMILY_HISTORY = [
  { relation: "Grandparents", side: "Paternal", role: "Grandfather", name: "Mr. Raman", age: "72", condition: "Cancer" },
  { relation: "Grandparents", side: "Paternal", role: "Grandmother", name: "Mrs. Lakshmi", age: "68", condition: "High BP" },
  { relation: "Grandparents", side: "Maternal", role: "Grandfather", name: "", age: "", condition: "" },
  { relation: "Grandparents", side: "Maternal", role: "Grandmother", name: "", age: "", condition: "" },
  { relation: "Parents", role: "Father", name: "Mr. Krishnaswamy", age: "54", condition: "Diabetes" },
  { relation: "Parents", role: "Mother", name: "Mrs. Meenakshi", age: "50", condition: "Thyroid" },
  { relation: "Siblings", role: "Brother", name: "Mr. Kannan", age: "32", condition: "High BP" },
  { relation: "Siblings", role: "Sister", name: "Ms. Priya", age: "27", condition: "Asthma" },
  { relation: "Children", role: "Son", name: "Master. Arjun", age: "10", nonDrugAllergy: "Dust Allergy" },
  { relation: "Children", role: "Daughter", name: "Miss. Ananya", age: "7", condition: "Migraine" },
];

const FAMILY_GROUPS = ["Grandparents", "Parents", "Siblings", "Children"];
const GROUP_ROLES = {
  "Grandparents": ["Grandfather", "Grandmother"],
  Parents: ["Father", "Mother"],
  Siblings: ["Brother", "Sister"],
  Children: ["Son", "Daughter"],
};


const Grandparents_SIDES = ["Paternal", "Maternal"];
const HISTORY_FIELDS = [
  { field: "hereditaryDisorder", label: "Hereditary Disorder" },
  { field: "drugAllergy", label: "Drug Allergy" },
  { field: "nonDrugAllergy", label: "Non-Drug Allergy" },
];
const MULTIPLE_ENTRIES_HINT = "Use semicolon (;) to separate multiple entries";
const FIELD_CLASS = "h-8 w-full rounded border border-[#b9cce0] bg-white px-2 text-sm font-normal text-slate-900 focus-visible:outline-2 focus-visible:outline-[#327da6]";
const LABEL_CLASS = "block min-w-0 space-y-0.5 text-xs font-semibold text-[#245788]";
const HEADER_ACTION_CLASS = "flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#c8d5e4] bg-white text-[#3f6f8f] hover:bg-slate-100";

function ageFromBirth(value) {
  const birth = value.trim();
  if (!/^\d{4}(-\d{2}-\d{2})?$/.test(birth)) return null;

  const [year, month = 1, day = 1] = birth.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const today = new Date();
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day || date > today) {
    return null;
  }

  const birthdayPending = today.getMonth() < date.getMonth()
    || (today.getMonth() === date.getMonth() && today.getDate() < day);
  return String(today.getFullYear() - year - Number(birthdayPending));
}

function FamilyHistoryInput({ label, ...props }) {
  return (
    <label className={LABEL_CLASS}>
      <span>{label}</span>
      <input className={FIELD_CLASS} {...props} />
    </label>
  );
}

function blankMember(relation, role, side) {
  return { relation, role, ...(side ? { side } : {}), name: "", age: "" };
}

function normalizeMember(member) {
  if (member.role) return member;

  const group = FAMILY_GROUPS.find((category) => GROUP_ROLES[category].includes(member.relation));
  return group ? { ...member, relation: group, role: member.relation } : member;
}

function compareEntries({ member: left }, { member: right }) {
  return Grandparents_SIDES.indexOf(left.side) - Grandparents_SIDES.indexOf(right.side)
    || GROUP_ROLES[left.relation].indexOf(left.role) - GROUP_ROLES[right.relation].indexOf(right.role);
}

function MemberFields({ draft, onChange, deriveBirthYear }) {
  const birthInputRef = useRef(null);
  const updateAge = (event) => {
    const { value, valueAsNumber } = event.target;
    const birthYear = new Date().getFullYear() - valueAsNumber;
    if (deriveBirthYear && Number.isInteger(valueAsNumber) && valueAsNumber >= 0 && birthYear >= 1000) {
      birthInputRef.current?.setCustomValidity("");
      onChange({ age: value, dobOrYob: String(birthYear) });
      return;
    }
    onChange({ age: value });
  };

  const ageInput = (
    <FamilyHistoryInput label="Age" type="number" min="0" value={draft.age ?? ""} onChange={updateAge} />
  );
  const updateDisease = (value) => onChange({ hereditaryDisorder: value, condition: value });

  const updateBirth = (event) => {
    const { value } = event.target;
    const age = ageFromBirth(value);
    event.target.setCustomValidity(value.trim() && age === null
      ? "Enter a valid birth year or date in YYYY-MM-DD format."
      : "");
    onChange({ dobOrYob: value, age: age ?? draft.age });
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-[1.6fr_0.9fr] items-end gap-2">
        <FamilyHistoryInput ref={birthInputRef} label="DOB/YOB (For Age)" value={draft.dobOrYob ?? ""} onChange={updateBirth} />
        {ageInput}
      </div>
      {HISTORY_FIELDS.map(({ field, label }) => (
        <FamilyHistoryInput
          key={field}
          label={label}
          value={draft[field] ?? (field === "hereditaryDisorder" ? draft.condition : "") ?? ""}
          onChange={(event) => field === "hereditaryDisorder"
            ? updateDisease(event.target.value)
            : onChange({ [field]: event.target.value })}
          placeholder={MULTIPLE_ENTRIES_HINT}
        />
      ))}
    </div>
  );
}

const RELATIONSHIP_GROUPS = FAMILY_GROUPS.map((group) => ({
  group,
  options: (group === "Grandparents" ? Grandparents_SIDES : [undefined]).flatMap((side) =>
    GROUP_ROLES[group].map((role) => ({
      value: side ? `${side}-${role}` : role,
      label: side ? `${role} (${side})` : role,
      member: blankMember(group, role, side),
      singleInstance: group === "Grandparents" || group === "Parents",
    }))),
}));
const RELATIONSHIPS = RELATIONSHIP_GROUPS.flatMap(({ options }) => options);

function matchesRelationship(member, relationship) {
  return member.relation === relationship.relation
    && member.role === relationship.role
    && member.side === relationship.side;
}

function hasMemberDetails(member) {
  return [member.name, member.age, member.dobOrYob, member.diagnosedAge, member.condition,
    ...HISTORY_FIELDS.map(({ field }) => member[field]),
  ].some((value) => String(value ?? "").trim() !== "");
}

function normalizedName(name) {
  return (name ?? "").trim().replace(/\s+/g, " ").toLowerCase();
}

function getNameWarning(name, relationship) {
  if (!relationship) return "";

  const title = normalizedName(name).match(/^(mr|mrs|ms|miss|master|sri|smt)(?=\.|\s|$)/)?.[1];
  if (!title) return "";

  const masculineTitle = ["mr", "master", "sri"].includes(title);
  const masculineRelationship = ["Grandfather", "Father", "Brother", "Son"].includes(relationship.member.role);
  return masculineTitle === masculineRelationship
    ? ""
    : `The title in Name does not match ${relationship.label}. Check the selected relationship.`;
}

function FamilyHistoryDialog({ items, memberIndex, memberSections, onSave, onCancel }) {
  const isAdding = memberIndex === undefined;
  const canSelectMember = Boolean(memberSections);
  const canEditName = isAdding || canSelectMember;
  const original = items[memberIndex];
  const dialogRef = useRef(null);
  const nameWarningId = useId();
  const [draft, setDraft] = useState(() => original ?? {});
  const [selection, setSelection] = useState(() =>
    canSelectMember ? String(memberIndex)
      : RELATIONSHIPS.find(({ member }) => original && matchesRelationship(original, member))?.value ?? "");
  const selectedMemberIndex = canSelectMember ? Number(selection) : memberIndex;
  const selectedRelationship = canSelectMember
    ? RELATIONSHIPS.find(({ member }) => matchesRelationship(items[selectedMemberIndex], member))
    : RELATIONSHIPS.find(({ value }) => value === selection);
  const nameWarning = getNameWarning(draft.name, selectedRelationship);
  const isOccupied = (option) => option.singleInstance && items.some((member, index) =>
    index !== memberIndex && matchesRelationship(member, option.member) && hasMemberDetails(member));

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  const updateDraft = (fields) => setDraft((current) => ({ ...current, ...fields }));

  const changeSelection = (event) => {
    const { value } = event.target;
    setSelection(value);
    if (canSelectMember) setDraft(items[Number(value)]);
  };

  const submit = (event) => {
    event.preventDefault();
    const name = canEditName ? (draft.name ?? "").trim() : original.name;
    if ((canEditName && !name) || nameWarning) return;
    if (canSelectMember) {
      onSave({ index: selectedMemberIndex, slotIndex: -1, member: { ...draft, name } });
      return;
    }
    if (!selectedRelationship || isOccupied(selectedRelationship)) return;

    const { member: relationship, singleInstance } = selectedRelationship;
    const slotIndex = singleInstance ? items.findIndex((member, index) =>
      index !== memberIndex && matchesRelationship(member, relationship) && !hasMemberDetails(member)) : -1;
    const member = { ...draft, relation: relationship.relation, role: relationship.role, name };
    if (relationship.side) member.side = relationship.side;
    else delete member.side;
    onSave({ index: memberIndex, slotIndex, member });
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="family-history-dialog-title"
      onCancel={onCancel}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[22rem] overflow-hidden rounded-lg border border-[#c8d5e4] bg-[#fafbfd] p-0 shadow-xl backdrop:bg-slate-900/30"
    >
      <form onSubmit={submit} className="flex max-h-[calc(100dvh-2.25rem)] flex-col">
        <div className="flex shrink-0 items-center justify-between bg-gradient-to-b from-[#3a87b2] to-[#2c729d] px-4 py-2.5 text-white">
          <h2 id="family-history-dialog-title" className="font-bold">{isAdding ? "Add Family History" : "Family Member Details"}</h2>
          <button type="button" onClick={onCancel} aria-label="Close Family History" className="rounded p-1 hover:bg-white/20">
            <X size={16} />
          </button>
        </div>
        <div className="min-h-0 space-y-3 overflow-y-auto px-4 py-3">
          <FamilyHistoryInput
            label="Name"
            value={draft.name ?? ""}
            onChange={(event) => updateDraft({ name: event.target.value })}
            disabled={!canEditName}
            aria-invalid={Boolean(nameWarning)}
            aria-describedby={nameWarning ? nameWarningId : undefined}
            required={canEditName}
            pattern={/.*\S.*/.source}
          />
          {nameWarning && (
            <p id={nameWarningId} role="alert" className="text-xs text-red-700">{nameWarning}</p>
          )}
          <label className={LABEL_CLASS}>
            <span>Relationship</span>
            <select className={FIELD_CLASS} value={selection} onChange={changeSelection} required>
              <option value="" disabled hidden>Select relationship</option>
              {canSelectMember ? memberSections.map(({ group, entries }) => (
                <optgroup key={group} label={group}>
                  {entries.filter(({ member }) => hasMemberDetails(member)).map(({ index, roleLabel }) => (
                    <option key={index} value={index}>
                      {roleLabel}
                    </option>
                  ))}
                </optgroup>
              )) : RELATIONSHIP_GROUPS.map(({ group, options }) => (
                <optgroup key={group} label={group}>
                  {options.map((option) => (
                    <option
                      key={option.value}
                      value={option.value}
                      disabled={isOccupied(option)}
                      className={isOccupied(option) ? "opacity-40 text-gray-500" : undefined}
                    >
                      {option.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <fieldset key={selectedMemberIndex} className="min-w-0">
            <MemberFields draft={draft} onChange={updateDraft} deriveBirthYear={!isAdding} />
          </fieldset>
        </div>
        <div className="flex shrink-0 gap-3 px-4 pb-4 pt-2">
          <button type="submit" disabled={Boolean(nameWarning)} className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-gradient-to-b from-green-600 to-green-700 px-3 py-2 text-sm font-bold text-white hover:brightness-95">
            <Check size={16} /> {isAdding ? "Add" : "Save"}
          </button>
          <button type="button" onClick={onCancel} className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-gradient-to-b from-red-600 to-red-700 px-3 py-2 text-sm font-bold text-white hover:brightness-95">
            <X size={16} /> Cancel
          </button>
        </div>
      </form>
    </dialog>
  );
}
function PatientFamilyPanel({ patient, panelHeight, onUpdate }) {
  const [items, setItems] = useState(() => (patient?.family ?? FAMILY_HISTORY).map(normalizeMember));
  const [editor, setEditor] = useState(null);
  const headerHeight = 50;
  const sections = FAMILY_GROUPS.map((group) => {
    const groupMembers = items
      .map((member, index) => ({ member, index }))
      .filter(({ member }) => member.relation === group)
      .sort(compareEntries);

    const entries = groupMembers.map((entry) => {
      const { member } = entry;
      const sameRoleMembers = groupMembers.filter(({ member: other }) => other.role === member.role);
      const roleNumber = sameRoleMembers.indexOf(entry) + 1;
      const roleLabel = member.side
        ? `${member.role} (${member.side})`
        : sameRoleMembers.length > 1 ? `${member.role} ${roleNumber}` : member.role;
      return { ...entry, roleLabel };
    });
    return { group, entries };
  });
  const firstSavedEntry = sections.flatMap(({ entries }) => entries)
    .find(({ member }) => hasMemberDetails(member));
  const saveMember = ({ index, slotIndex, member }) => {
    const updatedItems = [...items];
    if (index === undefined) {
      if (slotIndex < 0) updatedItems.push(member);
      else updatedItems[slotIndex] = member;
    } else {
      const original = items[index];
      const movedFromStaticSlot = !matchesRelationship(original, member)
        && RELATIONSHIPS.some((option) => option.singleInstance && matchesRelationship(original, option.member));
      updatedItems[index] = member;
      if (slotIndex >= 0) {
        if (movedFromStaticSlot) updatedItems[slotIndex] = blankMember(original.relation, original.role, original.side);
        else updatedItems.splice(slotIndex, 1);
      } else if (movedFromStaticSlot) {
        updatedItems.push(blankMember(original.relation, original.role, original.side));
      }
    }
    setItems(updatedItems);
    setEditor(null);
    onUpdate?.(updatedItems);
  };

  return (
    <div className="overflow-hidden rounded-lg shadow-xl" style={{ background: "var(--color-surface)", height: panelHeight }}>
      <div className="flex items-center gap-2 border-b border-[#679cbc] bg-[#679cbc] px-3 py-2" style={{ height: headerHeight }}>
        <span className="text-base font-bold text-white">Family History</span>
        <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-white text-[0.6rem] font-bold text-[#679cbc]">
          {items.length}
        </span>
        <button
          type="button"
          className={HEADER_ACTION_CLASS}
          title="Add family member"
          onClick={() => setEditor({})}
        >
          <Plus size={16} />
        </button>
        {firstSavedEntry && (
          <button
            type="button"
            className="text-xs font-semibold text-white underline underline-offset-2"
            onClick={() => setEditor({ memberIndex: firstSavedEntry.index, selectMember: true })}
          >
            View or edit
          </button>
        )}
      </div>

      <div className="space-y-3 overflow-y-auto p-3" style={{ height: panelHeight - headerHeight }}>
        {sections.map(({ group, entries }) => {
          return (
            <section key={group}>
              <div className="mb-1 flex min-h-7 flex-wrap items-center gap-x-2 gap-y-1">
                <h3 className="text-sm font-bold text-blue-900">{group}</h3>
              </div>
              {entries.map(({ member, index, roleLabel }) => {
                const history = [
                  member.hereditaryDisorder ?? member.condition,
                  member.drugAllergy,
                  member.nonDrugAllergy,
                ].flatMap((value) => String(value ?? "").split(";").map((entry) => entry.trim())).filter(Boolean);
                const canEdit = hasMemberDetails(member);
                const Row = canEdit ? "button" : "div";

                return (
                  <Row
                    key={index}
                    type={canEdit ? "button" : undefined}
                    onClick={canEdit ? () => setEditor({ memberIndex: index }) : undefined}
                    className={`flex w-full items-start gap-2 border-b border-[var(--color-border)] px-2 py-1 text-left ${canEdit ? "cursor-pointer hover:bg-slate-100" : ""}`}
                  >
                    <span className="min-w-0 flex-1 text-[var(--color-text-muted)]">
                      <span className="block truncate text-xs font-bold" title={roleLabel}>
                        {member.side ? <>{member.role} <span className="font-normal">({member.side})</span></> : roleLabel}
                      </span>
                      <span className="block truncate text-[0.65rem]">{member.name || "—"} · {member.age || "—"} yrs</span>
                    </span>
                    <span className="min-w-0 max-w-[38%] text-right text-sm text-[var(--color-text-base)]">
                      {history.length ? history.map((entry, position) => (
                        <span key={position} className="block break-words">{entry}</span>
                      )) : "—"}
                    </span>
                  </Row>
                );
              })}
            </section>
          );
        })}
      </div>

      {editor && (
        <FamilyHistoryDialog
          items={items}
          memberIndex={editor.memberIndex}
          memberSections={editor.selectMember ? sections : undefined}
          onSave={saveMember}
          onCancel={() => setEditor(null)}
        />
      )}
    </div>
  );
}

export default PatientFamilyPanel;
