export function fullName(profile) {
  return [profile.salutation, profile.initial, profile.name].filter(Boolean).join(" ");
}

export function searchPersonnel(profile, query) {
  const needle = query.trim().toLowerCase();
  return [fullName(profile), profile.name, profile.staffId].some((value) => value.toLowerCase().includes(needle));
}

export function latestDesignation(profile) {
  return sortHistory(profile.designationHistory)[0]?.entry.designation ?? "";
}

export function ageFromDate(value, today = new Date()) {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value);
  if (!match) return null;
  const [, dayText, monthText, yearText] = match;
  const [day, month, year] = [dayText, monthText, yearText].map(Number);
  if (year < 1000) return null;
  const birth = new Date(year, month - 1, day);
  if (birth.getDate() !== day || birth.getMonth() !== month - 1 || birth > today) return null;

  const beforeBirthday = today.getMonth() < month - 1
    || (today.getMonth() === month - 1 && today.getDate() < day);
  return today.getFullYear() - year - Number(beforeBirthday);
}

export function dateFromDisplay(value) {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value.trim());
  if (!match) return "";
  const [, day, month, year] = match;
  const date = `${year}-${month}-${day}`;
  const parsed = new Date(date);
  return Number(year) >= 1000 && Number.isFinite(parsed.valueOf()) && parsed.toISOString().startsWith(date) ? date : "";
}

export const displayDate = (date) => date ? date.split("-").reverse().join("-") : "";

export function sortHistory(entries) {
  return entries.map((entry, index) => ({ entry, index }))
    .sort((a, b) => b.entry.date.localeCompare(a.entry.date) || b.index - a.index);
}
