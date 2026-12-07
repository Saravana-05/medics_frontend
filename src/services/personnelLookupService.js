import { defaultPickedLookups } from "../data/personnelLookups";

function lookupKey(hospitalId) {
  return `emedic.personnel-lookups.v1.${hospitalId || "zodiac-demo"}`;
}

export function getPersonnelLookups(hospitalId) {
  try {
    const saved = JSON.parse(localStorage.getItem(lookupKey(hospitalId)));
    if (saved?.picked && saved?.custom) return saved;
  } catch {
    // Use the starter lists if browser storage is unavailable.
  }
  return { picked: structuredClone(defaultPickedLookups), custom: {} };
}

export function savePersonnelLookups(hospitalId, lookups) {
  localStorage.setItem(lookupKey(hospitalId), JSON.stringify(lookups));
}
