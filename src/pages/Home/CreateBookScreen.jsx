import { submitSuperPasswordOnEnter } from "./SuperPasswordButton";
import ThreeModeIconButton from "./ThreeModeIconButton";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays } from "lucide-react";
import { createConfiguredBook, getBooks, validateBookPassword } from "../../services/bookService";
import { getAllUsers } from "../../services/userService";
import FileManagementShell from "./FileManagementShell";

const iso = (year, month, day) => [year, String(month).padStart(2, "0"), String(day).padStart(2, "0")].join("-");
function periodEnd(first) {
  if (!first) return "";
  const [year, month] = first.split("-").map(Number);
  const endYear = year + (month >= 4 ? 1 : 0);
  return endYear <= 9999 ? iso(endYear, 3, 31) : "";
}
const DATE_ERROR = "Enter a valid date with a four-digit year from 1900 to 9999.";
const normalizeName = value => value.trim().replace(/\s+/g, " ").toLowerCase();
const british = value => value ? value.split("-").reverse().join("/") : "";

export default function CreateBookScreen({ onDismiss } = {}) {
  const navigate = useNavigate();
  const today = new Date();
  const current = iso(today.getFullYear(), today.getMonth() + 1, today.getDate());
  const currentPeriodStart = iso(today.getFullYear() - (today.getMonth() < 3 ? 1 : 0), 4, 1);
  const [first, setFirst] = useState(currentPeriodStart);
  const [start, setStart] = useState(current);
  const [startPickerOpen, setStartPickerOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [verifiedPassword, setVerifiedPassword] = useState("");
  const [valid, setValid] = useState(false);
  const [dateError, setDateError] = useState("");
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState("");
  const [error, setError] = useState("");
  const [created, setCreated] = useState("");
  const [users, setUsers] = useState([]);
  const name = useRef(null);
  const passwordInput = useRef(null);
  const last = periodEnd(first);
  const validDates = [];
  if (first && last && first <= last) {
    const [year, month, day] = first.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    for (let value = first; value <= last; value = iso(date.getFullYear(), date.getMonth() + 1, date.getDate())) {
      validDates.push(value);
      date.setDate(date.getDate() + 1);
    }
  }
  const startYear = start.slice(0, 4);
  const startMonth = start.slice(0, 7);
  const years = [...new Set(validDates.map(value => value.slice(0, 4)))];
  const months = [...new Set(validDates.filter(value => value.startsWith(startYear)).map(value => value.slice(0, 7)))];
  const days = validDates.filter(value => value.startsWith(startMonth));
  const canCreate = valid && !checking && !busy && !created && !dateError && validDates.includes(start);

  function changeStart(prefix) {
    const matching = validDates.filter(value => value.startsWith(prefix));
    const next = matching.find(value => value.slice(-2) === start.slice(-2)) || matching[0];
    if (next) setStart(next);
  }

  useEffect(() => {
    if (valid) name.current?.focus();
  }, [valid]);

  useEffect(() => {
    let active = true;
    getAllUsers().then(rows => {
      const names = (Array.isArray(rows) ? rows : rows?.users ?? rows?.items ?? rows?.results ?? rows?.data ?? [])
        .map(user => user.username || user.full_name || user.name)
        .filter(value => typeof value === "string" && value.trim() && value.toLowerCase() !== "admin");
      if (active) setUsers([...new Set(names)].sort((a, b) => a.localeCompare(b)));
    }).catch(() => { if (active) setUsers([]); });
    return () => { active = false; };
  }, []);

  function isValidFromDate(input) {
    const { value, validity } = input;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match || validity.badInput || validity.rangeUnderflow || validity.rangeOverflow) return false;
    const [, yearText, monthText, dayText] = match;
    const year = Number(yearText);
    const month = Number(monthText);
    const day = Number(dayText);
    const date = new Date(year, month - 1, day);
    return year >= 1900 && year <= 9999 &&
      date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  }

  function changeFromDate(event) {
    const input = event.currentTarget;
    const { value, validity } = input;
    const yearMatch = /^(\d+)-/.exec(value);
    const year = yearMatch ? Number(yearMatch[1]) : null;
    const end = periodEnd(value);
    const completeDate = isValidFromDate(input);
    if (year > 9999 || validity.rangeOverflow || (completeDate && !end)) {
      setDateError(DATE_ERROR);
      return;
    }
    setDateError("");
    if (!completeDate || !end) return;
    setError("");
    setFirst(value);
    if (start < value || start > end) setStart(value);
  }

  function blurFromDate(event) {
    const input = event.currentTarget;
    changeFromDate(event);
    if (!isValidFromDate(input) || !periodEnd(input.value)) {
      setDateError(DATE_ERROR);
      setFirst("");
      setStartPickerOpen(false);
    }
  }

  async function validate(event) {
    event.preventDefault();
    if (checking || busy || (valid && !password.trim())) return;
    setChecking(true);
    setHint("");
    try {
      const result = await validateBookPassword(password);
      setValid(result.valid);
      setVerifiedPassword(result.valid ? password : "");
      if (result.valid) setPassword("");
      setHint(result.valid ? "Password validated" : "Invalid Password");
    } catch (failure) {
      setHint(failure.message);
    } finally {
      setChecking(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (!canCreate) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const company = normalizeName(form.get("company"));
      const endYear = Number(last.slice(0, 4));
      const period = (endYear - 1) + "-" + endYear;
      const books = await getBooks();
      const existing = books.filter(book => normalizeName(book.company_name) === company);
      if (existing.some(book => book.financial_year === period)) {
        setError("This hospital already has a book for the selected financial period");
        return;
      }
      if (existing.some(book => book.financial_year > period)) {
        setError("A new book cannot be created before this hospital's latest financial period");
        return;
      }
      const book = await createConfiguredBook({
        company_name: form.get("company"), from_date: first, to_date: last, start_date: start,
        document_no_mode: form.get("document"), number_of_shifts: Number(form.get("shifts")),
        auto_backup_day_closure: form.get("auto"), users: ["Admin", ...form.getAll("users")], password: verifiedPassword,
      });
      setCreated(book.book_code);
    } catch (failure) {
      if ([401, 403].includes(failure.cause?.response?.status)) {
        setValid(false);
        setVerifiedPassword("");
        setHint("Session expired — please validate Super Password again");
      } else setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return <FileManagementShell title="Create a New Book" subtitle="Set up a new book with financial period"
    onClose={onDismiss ?? (() => navigate("/main-menu-2"))} closeDisabled={busy}>
    <div className="fm-form fm-create-screen">
      <div className="fm-body">
        <form className="fm-password-row" onSubmit={validate}>
          <div className="super-password-row"><div className="super-password-input"><label htmlFor="book-super-password">Super Password</label>
          <div className="fm-password-control">
            <input id="book-super-password" ref={passwordInput} onKeyDown={submitSuperPasswordOnEnter} type="password" autoComplete="off" maxLength={10} autoFocus
              aria-describedby="book-password-hint" style={{ paddingRight: 8 }} value={password} readOnly={checking || busy}
              onChange={event => { setPassword(event.target.value); if (!valid) setHint(""); }} />
          </div></div><ThreeModeIconButton
            type="submit"
            family="go"
            disabled={checking || busy || (valid && !password.trim())}
            title={valid ? "Super Password validated" : "Validate Super Password"}
            ariaLabel={valid ? "Super Password validated" : "Validate Super Password"}
          /></div>
          <span id="book-password-hint" role="status" className={hint && !valid ? "fm-error" : "fm-ok"}>
            {hint || "Can proceed only with valid password"}
          </span>
        </form>
        <form id="create-book-form" autoComplete="off" onSubmit={submit}>
          <fieldset disabled={!valid || checking || busy || Boolean(created)} className={"fm-create-fields" + (valid ? "" : " fm-content-locked")}
            style={!valid || checking || busy || Boolean(created) ? { pointerEvents: "none", cursor: "not-allowed" } : undefined}>
            <section className="fm-block"><h2>Hospital &amp; Financial Period</h2>
              <label>Hospital Name<input ref={name} name="company" maxLength={50} required autoComplete="off" /></label>
              <div className="fm-three">
                <label>From Date<input type="date" lang="en-GB" required min="1900-01-01" max="9999-12-31"
                  defaultValue={first} aria-invalid={Boolean(dateError)} onInput={changeFromDate} onChange={changeFromDate}
                  onBlur={blurFromDate} onInvalid={() => { setDateError(DATE_ERROR); setFirst(""); }} /></label>
                <label>To Date<input readOnly value={british(last)} /></label>
                <div style={{ display: "grid", gap: 3, minWidth: 0, position: "relative" }}
                  onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setStartPickerOpen(false); }}
                  onKeyDown={event => { if (event.key === "Escape") setStartPickerOpen(false); }}>
                  <label htmlFor="start-date">Start Date</label>
                  <button id="start-date" type="button" className="fm-button" aria-expanded={startPickerOpen}
                    aria-label={"Start Date " + british(start)} disabled={!validDates.length}
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", fontWeight: 400 }}
                    onClick={() => setStartPickerOpen(open => !open)}>
                    <span>{british(start)}</span><CalendarDays size={13} aria-hidden="true" />
                  </button>
                  {startPickerOpen && <div style={{ position: "absolute", top: "100%", right: 0, width: 218, padding: 8,
                    zIndex: 10, background: "#fff", border: "1px solid #adc0bc", boxShadow: "0 2px 6px #0002" }}>
                    <div className="fm-inline" style={{ marginBottom: 6 }}>
                      <select style={{ color: "#203735", background: "#fff" }} aria-label="Start month" value={startMonth} onChange={event => changeStart(event.target.value)}>{months.map(value => <option key={value} value={value}>{new Date(Number(value.slice(0, 4)), Number(value.slice(5, 7)) - 1).toLocaleString("en-GB", { month: "long" })}</option>)}</select>
                      <select style={{ color: "#203735", background: "#fff" }} aria-label="Start year" value={startYear} onChange={event => changeStart(event.target.value)}>{years.map(value => <option key={value} value={value}>{value}</option>)}</select>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 2 }}>
                      {days.map(value => <button key={value} type="button" className={"fm-button" + (value === start ? " primary" : "")}
                        aria-label={british(value)} style={{ minWidth: 0, padding: 2, minHeight: 24 }}
                        onClick={() => { setStart(value); setStartPickerOpen(false); document.getElementById("start-date")?.focus(); }}>{value.slice(-2)}</button>)}
                    </div>
                  </div>}
                </div>
              </div>
            </section>
            {dateError && <p className="fm-error" role="alert">{dateError}</p>}
            <section className="fm-block"><h2>Book Settings &amp; Users</h2>
              <div className="fm-two"><div className="fm-create-fields">
                <label>Document No.<select name="document"><option>Continuous</option><option>Reset Everyday</option></select></label>
                <label>Number of Shifts<input name="shifts" type="number" min="1" max="5" defaultValue="1" required /></label>
                <label>Auto back up in Day Closure<select name="auto"><option>Yes</option><option>No</option></select></label>
              </div><div><p className="fm-users-label">Users</p>
                <div className="fm-users" onKeyDown={event => {
                  if (!["ArrowUp", "ArrowDown"].includes(event.key)) return;
                  const options = [...event.currentTarget.querySelectorAll("input:not(:disabled)")];
                  const index = options.indexOf(event.target);
                  const next = options[index + (event.key === "ArrowUp" ? -1 : 1)];
                  if (next) { event.preventDefault(); next.focus(); }
                }}>
                  <label><input type="checkbox" checked disabled />Admin</label>
                  {users.map(user => <label key={user}><input type="checkbox" name="users" value={user} />{user}</label>)}
                </div>
              </div></div>
            </section>
          </fieldset>
        </form>
        {error && <p className="fm-error" role="alert">{error}</p>}
        {created && <p className="fm-ok" role="status">Book {created} is available in Open Books.</p>}
      </div>
      <footer className="fm-footer" style={{ justifyContent: "flex-end" }}>
        <button form="create-book-form" type="submit" className="fm-button primary" disabled={!canCreate}
          style={!canCreate ? { pointerEvents: "none", cursor: "not-allowed" } : undefined}>Create Book</button>
      </footer>
    </div>
  </FileManagementShell>;
}
