import { assignmentSlots, assignmentValueKey } from "../../../data/personnelAssignments";
import { pickedOptions } from "./lookupUtils";

export const pickableAssignments = new Set(["clinicalDivision", "clinicalField"]);

export function assignmentDropdown(profile, field, options, slot, lookups) {
  const values = assignmentSlots(profile[field]);
  const current = values[slot];
  const taken = values.filter((_, index) => index !== slot).map(assignmentValueKey);
  const choices = pickableAssignments.has(field) ? pickedOptions(lookups, field, current)
    : [...new Set([...options, current].filter(Boolean))];
  return choices.map((value) => ({ value, label: value, disabled: value !== current && taken.includes(assignmentValueKey(value)) }));
}

export function withAssignment(profile, field, slot, value) {
  const values = assignmentSlots(profile[field]);
  if (value && values.some((existing, index) => index !== slot && assignmentValueKey(existing) === assignmentValueKey(value))) return profile;
  values[slot] = value;
  return { ...profile, [field]: values.join(";") };
}

