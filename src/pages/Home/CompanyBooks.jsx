import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { getBooks, openBook, readLastOpenedBook } from "../../services/bookService";
import BookYearPicker from "./BookYearPicker";

const buttonClass = "rounded-md border px-3 py-2 text-sm font-semibold disabled:opacity-50";

export default function CompanyBooks({ onDismiss } = {}) {
  const { state } = useLocation();
  const fromMainMenu = state?.fromMainMenu || state?.from === "/main-menu-2";
  const [books, setBooks] = useState(null);
  const [selectedBook, setSelectedBook] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getBooks(controller.signal).then((available) => {
      if (controller.signal.aborted) return;
      const last = readLastOpenedBook();
      const hospitalBooks = available.filter((book) => book.company_name === last?.company_name);
      setBooks(available);
      setSelectedBook(
        hospitalBooks.find((book) => book.book_code === last?.book_code)
        ?? hospitalBooks.find((book) => book.financial_year === last?.financial_year)
        ?? hospitalBooks.sort((first, second) => second.financial_year.localeCompare(first.financial_year))[0]
        ?? null,
      );
    }).catch((failure) => {
      if (!controller.signal.aborted) setError(failure.message);
    });
    return () => controller.abort();
  }, []);

  async function openSelectedBook(event) {
    event.preventDefault();
    if (!selectedBook || pending) return;
    setPending(true);
    setError("");
    try {
      await openBook(selectedBook.book_code);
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
        <h1 className="mb-3 text-xl font-bold text-slate-900">Open Books</h1>
        <nav className="mb-5 flex flex-wrap gap-4 text-sm font-semibold text-blue-700">
          {onDismiss ? (
            <button type="button" onClick={onDismiss}>Back to Main Menu</button>
          ) : (
            <Link to={fromMainMenu ? "/main-menu-2" : "/"}>
              {fromMainMenu ? "Back to Main Menu" : "Back to Login"}
            </Link>
          )}

        </nav>
        {error && <p role="alert" className="mb-4 text-sm text-red-700">{error}</p>}
        {!books && !error && <p role="status">Loading companies…</p>}
        {books?.length === 0 && <p>No companies available.</p>}
        {books?.length > 0 && (
          <form onSubmit={openSelectedBook} className="space-y-4" aria-busy={pending}>
            <BookYearPicker books={books} selectedBook={selectedBook} onSelect={setSelectedBook} disabled={pending} />
            <button type="submit" className={buttonClass} disabled={pending || !selectedBook}>Open</button>
          </form>
        )}
      </section>
    </div>
  );
}
