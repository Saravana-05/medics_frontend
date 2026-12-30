export function periodFromYear(start) {
  return String(start).padStart(4, "0") + " -" + String(Number(start) + 1).padStart(4, "0").slice(-2);
}

export function formatPeriod(value) {
  const text = String(value ?? "").trim();
  const match = /^(\d{4})\s*[-–]\s*(\d{4}|\d{2})(?:\s*(?:·\s*.+|[.-]\s*\d{2}-\d{2}-\d{3,}))?$/.exec(text);
  if (!match || +match[1] < 1 || +match[1] >= 9999) return text;
  const end = String(+match[1] + 1).padStart(4, "0");
  return [end, end.slice(-2)].includes(match[2]) ? periodFromYear(match[1]) : text;
}

export function normalizeBook(book) {
  if (book?.financial_year) book.financial_year = formatPeriod(book.financial_year);
  if (book?.financial_period) book.financial_period = formatPeriod(book.financial_period);
  return book;
}
