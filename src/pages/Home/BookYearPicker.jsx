const selectClass = "mt-1 block w-full rounded-md border px-3 py-2 text-sm";

function hospitalKey(book) {
  return book.company_name.trim().replace(/\s+/g, " ").toLowerCase();
}

function bookKey(book) {
  return JSON.stringify([book.book_code, book.backup_zip_path ?? ""]);
}

function compareBookYears(first, second) {
  return second.financial_year.localeCompare(first.financial_year, undefined, { numeric: true })
    || first.book_code.localeCompare(second.book_code, undefined, { numeric: true })
    || (first.backup_zip_path ?? "").localeCompare(second.backup_zip_path ?? "");
}

export default function BookYearPicker({ books, selectedBook, onSelect, disabled = false }) {
  const hospitals = new Map();
  for (const book of books ?? []) {
    const key = hospitalKey(book);
    if (!hospitals.has(key)) hospitals.set(key, { name: book.company_name, books: [] });
    hospitals.get(key).books.push(book);
  }

  const hospitalOptions = [...hospitals].sort(([, first], [, second]) => first.name.localeCompare(second.name));
  const selectedHospital = selectedBook ? hospitalKey(selectedBook) : "";
  const years = [...(hospitals.get(selectedHospital)?.books ?? [])].sort(compareBookYears);

  return (
    <fieldset disabled={disabled} className="space-y-3">
      <label className="block text-sm font-semibold">
        Hospital
        <select className={selectClass} value={selectedHospital} required disabled={!hospitalOptions.length}
          onChange={(event) => {
            const hospital = hospitals.get(event.target.value);
            onSelect(hospital ? [...hospital.books].sort(compareBookYears)[0] : null);
          }}>
          <option value="">{hospitalOptions.length ? "Select a hospital" : "No hospitals available"}</option>
          {hospitalOptions.map(([key, hospital]) => <option key={key} value={key}>{hospital.name}</option>)}
        </select>
      </label>
      <label className="block text-sm font-semibold">
        Financial Year
        <select className={selectClass} value={selectedBook ? bookKey(selectedBook) : ""} required
          disabled={!years.length}
          onChange={(event) => onSelect(years.find((book) => bookKey(book) === event.target.value) ?? null)}>
          {!years.length && <option value="">Select a hospital first</option>}
          {years.map((book) => {
            const key = bookKey(book);
            const option = <option key={key} value={key}>{book.financial_year}</option>;
            const multiple = years.some(other => other !== book && other.financial_year === book.financial_year);
            return multiple && book.backup_zip_path
              ? <optgroup key={key} label={book.backup_zip_path.split(/[\\/]/).at(-1)}>{option}</optgroup>
              : option;
          })}
        </select>
      </label>
    </fieldset>
  );
}
