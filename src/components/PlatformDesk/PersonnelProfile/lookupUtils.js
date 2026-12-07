 import { masterLookups } from "../../../data/personnelLookups";
export function lookupEntries(lookups, key) {
  return [...masterLookups[key], ...(lookups.custom[key] ?? [])];
}

export function pickedOptions(lookups, key, current) {
  return [...new Set([...(lookups.picked[key] ?? []), current].filter(Boolean))];
}


