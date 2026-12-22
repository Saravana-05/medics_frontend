import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getBooks, getLastOpenedBook, openBook } from "../../services/bookService";
import FileManagementShell, { sessionName } from "./FileManagementShell";

export default function CompanyBooks({ onDismiss, destination } = {}) {
  const navigate = useNavigate();
  const dismiss = onDismiss ?? (() => navigate("/welcome", { replace: true }));
  const [records, setRecords] = useState([]);
  const [company, setCompany] = useState("");
  const [code, setCode] = useState("");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const periodsFor = (rows, name) => rows.filter(book => book.company_name === name)
    .sort((a, b) => b.financial_year.localeCompare(a.financial_year) || b.book_code.localeCompare(a.book_code));
  const companies = [...new Set(records.map(book => book.company_name))].sort((a, b) => a.localeCompare(b));
  const filtered = companies.filter(name => name.toLowerCase().includes(search.trim().toLowerCase()));
  const periods = periodsFor(records, company);
  const selected = filtered.includes(company) && periods.find(book => book.book_code === code);

  useEffect(() => {
    const controller = new AbortController();
    const previous = getLastOpenedBook(controller.signal).catch(() => null);
    getBooks(controller.signal).then(async rows => {
      if (controller.signal.aborted) return;
      setRecords(rows);
      const last = await previous;
      if (controller.signal.aborted) return;
      const book = rows.find(row => row.book_code === last?.book_code);
      const name = book?.company_name ?? rows.map(row => row.company_name).sort((a, b) => a.localeCompare(b))[0] ?? "";
      setCompany(current => current || name);
      setCode(current => current || book?.book_code || periodsFor(rows, name)[0]?.book_code || "");
    }).catch(failure => {
      if (!controller.signal.aborted) setError(failure.message);
    }).finally(() => {
      if (!controller.signal.aborted) setBusy(false);
    });
    return () => controller.abort();
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (!selected || busy) return;
    setBusy(true);
    setError("");
    try {
      await openBook(code);
      if (destination) navigate(destination, { replace: true });
      else dismiss();
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }

  return <FileManagementShell title="Open Books" subtitle="Select a book and financial period."
    headerAction={<input aria-label="Search business names" placeholder="Search" value={search} onChange={e => setSearch(e.target.value)} />}>
    <form className="fm-form fm-open-screen" onSubmit={submit}>
      <div className="fm-body">
        <div className="fm-two fm-open-columns">
          <section className="fm-block"><h2>Business Name <span className="fm-count">{filtered.length} Books</span></h2>
            <div className="fm-selection">{filtered.map(name => <button key={name} type="button" aria-pressed={company === name}
              onClick={() => { setCompany(name); setCode(periodsFor(records, name)[0].book_code); }}>{name}</button>)}
              {!filtered.length && <p>{busy ? "Loading…" : "No books available."}</p>}
            </div>
          </section>
          <section className="fm-block"><h2>Financial Period <span className="fm-count">{filtered.includes(company) ? periods.length : 0} periods</span></h2>
            <div className="fm-selection">{filtered.includes(company) && periods.map(book => <button key={book.book_code} type="button"
              aria-pressed={book.book_code === code} onClick={() => setCode(book.book_code)}>{book.financial_year} · {book.book_code}</button>)}</div>
          </section>
        </div>
        <fieldset className="fm-block fm-summary"><legend>Selected Book-Period</legend>{selected ? selected.company_name + " (" + selected.financial_year + ")" : "Select a book"}</fieldset>
        <div className="fm-four">
          <label>User Name<input readOnly value={sessionName()} /></label>
          <label>Designation<input readOnly value="Administrator" /></label>
          <label>Current Date<input readOnly value={new Date().toLocaleDateString("en-GB")} /></label>
          <label>Shift<input readOnly value="1" /></label>
        </div>
        {error && <p className="fm-error" role="alert">{error}</p>}
      </div>
      <footer className="fm-footer"><button type="button" className="fm-button" onClick={dismiss}>Close</button><button className="fm-button primary" disabled={busy || !selected}>Open Book</button></footer>
    </form>
  </FileManagementShell>;
}
