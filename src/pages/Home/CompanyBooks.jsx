import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { getBooks, openBook } from "../../services/bookService";

const buttonClass = "rounded-md border px-3 py-2 text-sm font-semibold disabled:opacity-50";

export default function CompanyBooks({ onDismiss } = {}) {
  const { state } = useLocation();
  const fromMainMenu = state?.fromMainMenu || state?.from === "/main-menu-2";
  const [books, setBooks] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getBooks(controller.signal).then(setBooks).catch((failure) => {
      if (!controller.signal.aborted) setError(failure.message);
    });
    return () => controller.abort();
  }, []);

  async function updateBook(book) {
    setPending(true);
    setError("");
    try {
      await openBook(book.book_code);
      onDismiss?.();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={onDismiss ? "" : "min-h-screen bg-slate-100 px-4 py-10"}>
      <section className="mx-auto max-w-2xl rounded-2xl bg-white p-6 shadow-sm">
        <nav className="flex flex-wrap gap-4 text-sm font-semibold text-blue-700">
          {onDismiss ? (
            <button type="button" onClick={onDismiss}>Back to Main Menu</button>
          ) : (
            <Link to={fromMainMenu ? "/main-menu-2" : "/"}>
              {fromMainMenu ? "Back to Main Menu" : "Back to Login"}
            </Link>
          )}

        </nav>
        <h1 className="my-5 text-xl font-bold text-slate-900">Open Books</h1>
        {error && <p role="alert" className="mb-4 text-sm text-red-700">{error}</p>}
        {!books && !error && <p role="status">Loading companies…</p>}
        {books?.length === 0 && <p>No companies available.</p>}
        <ul className="divide-y">
          {books?.map((book) => (
            <li key={book.book_code} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-semibold text-slate-900">{book.company_name}</p>
                <p className="text-sm text-slate-600">{book.financial_year} · {book.book_code}</p>
              </div>
              <button type="button" className={buttonClass} disabled={pending}
                onClick={() => updateBook(book)}>Open</button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
