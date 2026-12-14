export function serviceFeeBreakdown(services = []) {
  const rows = services.map(item => {
    const name = item.name || item.title || "Service";
    const raw = item.amount ?? item.price;
    const supplied = raw !== undefined && raw !== null && raw !== "" ? Number(raw) : NaN;
    return { name, price: Number.isFinite(supplied) && supplied >= 0 ? supplied : null };
  });
  return { rows, total: rows.reduce((sum, row) => sum + Math.round((row.price ?? 0) * 100), 0) / 100 };
}
