import { assignmentFields } from "./personnelMockData";

export const assignmentValueKey = (value) => value.trim().toLowerCase();
const cleanValue = (value = "") => {
  const text = value.trim();
  return text.toLowerCase() === "<none>" ? "" : text;
};

export function assignmentSlots(raw = "") {
  const parts = raw.split(";");
  return [0, 1, 2].map((index) => cleanValue(parts[index]));
}

export function serializeAssignments(values) {
  const seen = new Set();
  return values.map(cleanValue).filter((value) => {
    const key = assignmentValueKey(value);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 3).join("; ");
}

export function normalizeAssignments(profile) {
  const { assignmentOptions, ...normalized } = profile;
  for (const [field] of assignmentFields) {
    const raw = profile[field] ?? "";
    const values = raw.includes(";") || !assignmentOptions?.length
      ? raw.split(";")
      : [raw, ...assignmentOptions.map((option) => option?.[field])];
    normalized[field] = serializeAssignments(values);
  }
  return normalized;
}
