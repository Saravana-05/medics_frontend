import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createConfiguredBook, getBooks, validateBookPassword } from "../../services/bookService";
import { getAllUsers } from "../../services/userService";
import FileManagementShell from "./FileManagementShell";

const iso = (year, month, day) => [year, String(month).padStart(2, "0"), String(day).padStart(2, "0")].join("-");
function periodEnd(first) {
  if (!first) return "";
  const [year, month, day] = first.split("-").map(Number);
  const last = new Date(year + 1, month - 1, day - 1);
  return iso(last.getFullYear(), last.getMonth() + 1, last.getDate());
}
const british = value => value ? value.split("-").reverse().join("/") : "";

export default function CreateBookScreen({ onDismiss } = {}) {
  const navigate = useNavigate();
  const today = new Date();
  const current = iso(today.getFullYear(), today.getMonth() + 1, today.getDate());
  const currentPeriodStart = iso(today.getFullYear() - (today.getMonth() < 3 ? 1 : 0), 4, 1);
  const [first, setFirst] = useState(currentPeriodStart);
  const [hospitalNames, setHospitalNames] = useState([]);
  const [start, setStart] = useState(current);
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [valid, setValid] = useState(false);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState("");
  const [error, setError] = useState("");
  const [created, setCreated] = useState("");
  const [users, setUsers] = useState([]);
  const name = useRef(null);
  const last = periodEnd(first);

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

  useEffect(() => {
    const controller = new AbortController();
    getBooks(controller.signal).then(books => {
      if (controller.signal.aborted) return;
      const unique = new Map();
      for (const book of books) {
        const value = book.company_name?.trim();
        if (value) unique.set(value.replace(/\s+/g, " ").toLowerCase(), value);
      }
      setHospitalNames([...unique.values()].sort((a, b) => a.localeCompare(b)));
    }).catch(() => {});
    return () => controller.abort();
  }, []);

  async function validate(event) {
    event.preventDefault();
    if (checking || busy) return;
    setChecking(true);
    setValid(false);
    setHint("");
    try {
      const result = await validateBookPassword(password);
      setValid(result.valid);
      setHint(result.valid ? "Password validated" : "Invalid Password");
    } catch (failure) {
      setHint(failure.message);
    } finally {
      setChecking(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (!valid || busy || created) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const book = await createConfiguredBook({
        company_name: form.get("company"), from_date: first, to_date: last, start_date: start,
        document_no_mode: form.get("document"), number_of_shifts: Number(form.get("shifts")),
        auto_backup_day_closure: form.get("auto"), users: ["Admin", ...form.getAll("users")], password,
      });
      setCreated(book.book_code);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return <FileManagementShell title="Create a New Book" subtitle="Set up a new book with financial period">
    <div className="fm-form fm-create-screen">
      <div className="fm-body">
        <form className="fm-password-row" onSubmit={validate}>
          <label htmlFor="book-super-password">Super Password</label>
          <div className="fm-password-control">
            <input id="book-super-password" type={show ? "text" : "password"} autoComplete="off" autoFocus
              aria-describedby="book-password-hint" value={password} readOnly={checking || busy}
              onChange={event => { setPassword(event.target.value); setValid(false); setHint(""); }} />
            <button type="button" onClick={() => setShow(value => !value)}
              aria-label={show ? "Hide password" : "Show password"}>{show ? "Hide" : "Show"}</button>
          </div>
          <span id="book-password-hint" role="status" className={hint && !valid ? "fm-error" : "fm-ok"}>
            {hint || "Can proceed only with valid password"}
          </span>
        </form>
        <form id="create-book-form" onSubmit={submit}>
          <fieldset disabled={!valid || busy || Boolean(created)} className={"fm-create-fields" + (valid ? "" : " fm-content-locked")}>
            <section className="fm-block"><h2>Hospital &amp; Financial Period</h2>
              <label>Hospital Name<input ref={name} name="company" maxLength={50} required list="existing-hospital-names" autoComplete="off" />
                <datalist id="existing-hospital-names">{hospitalNames.map(hospital => <option key={hospital} value={hospital} />)}</datalist>
              </label>
              <div className="fm-three">
                <label>From Date<input type="date" lang="en-GB" required min={currentPeriodStart} value={first} onChange={event => {
                  const value = event.target.value;
                  const end = periodEnd(value);
                  setFirst(value);
                  if (value && (start < value || start > end)) setStart(value);
                }} /></label>
                <label>To Date<input readOnly value={british(last)} /></label>
                <label>Start Date<input type="date" lang="en-GB" required min={first} max={last} value={start} onChange={event => setStart(event.target.value)} /></label>
              </div>
            </section>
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
      <footer className="fm-footer">
        <button type="button" className="fm-button" disabled={busy} onClick={onDismiss ?? (() => navigate("/main-menu-2"))}>Close</button>
        <button form="create-book-form" type="submit" className="fm-button primary" disabled={!valid || busy || Boolean(created)}>Create Book</button>
      </footer>
    </div>
  </FileManagementShell>;
}
