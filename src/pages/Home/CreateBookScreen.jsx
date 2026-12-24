import { submitSuperPasswordOnEnter } from "./SuperPasswordButton";
import ThreeModeIconButton from "./ThreeModeIconButton";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays } from "lucide-react";
import { createConfiguredBook, validateBookPassword } from "../../services/bookService";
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
  const [start, setStart] = useState(current);
  const [startPickerOpen, setStartPickerOpen] = useState(false);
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
  const passwordInput = useRef(null);
  const last = periodEnd(first);
  const minStart = first && first > iso(today.getFullYear(), 1, 1) ? first : iso(today.getFullYear(), 1, 1);
  const validDates = [];
  if (first && last && minStart <= last) {
    const [year, month, day] = minStart.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    for (let value = minStart; value <= last; value = iso(date.getFullYear(), date.getMonth() + 1, date.getDate())) {
      validDates.push(value);
      date.setDate(date.getDate() + 1);
    }
  }
  const startYear = start.slice(0, 4);
  const startMonth = start.slice(0, 7);
  const years = [...new Set(validDates.map(value => value.slice(0, 4)))];
  const months = [...new Set(validDates.filter(value => value.startsWith(startYear)).map(value => value.slice(0, 7)))];
  const days = validDates.filter(value => value.startsWith(startMonth));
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

  return <FileManagementShell title="Create a New Book" subtitle="Set up a new book with financial period"
    onClose={onDismiss ?? (() => navigate("/main-menu-2"))} closeDisabled={busy}>
    <div className="fm-form fm-create-screen">
      <div className="fm-body">
        <form className="fm-password-row" onSubmit={validate}>
          <div className="super-password-row"><div className="super-password-input"><label htmlFor="book-super-password">Super Password</label>
          <div className="fm-password-control">
            <input id="book-super-password" ref={passwordInput} onKeyDown={submitSuperPasswordOnEnter} type={show ? "text" : "password"} autoComplete="off" maxLength={10} autoFocus
              aria-describedby="book-password-hint" value={password} readOnly={checking || busy}
              onChange={event => { setPassword(event.target.value); setValid(false); setHint(""); }} />
            <button type="button" onClick={() => setShow(value => !value)}
              aria-label={show ? "Hide password" : "Show password"}>{show ? "Hide" : "Show"}</button>
          </div></div><ThreeModeIconButton
            type="submit"
            family="go"
            disabled={!password.trim() || checking || busy || valid}
            title={valid ? "Super Password validated" : "Validate Super Password"}
            ariaLabel={valid ? "Super Password validated" : "Validate Super Password"}
            onClick={event => {
              if (!password.trim()) {
                event.preventDefault();
                passwordInput.current?.focus();
              }
            }}
          /></div>
          <span id="book-password-hint" role="status" className={hint && !valid ? "fm-error" : "fm-ok"}>
            {hint || "Can proceed only with valid password"}
          </span>
        </form>
        <form id="create-book-form" autoComplete="off" onSubmit={submit}>
          <fieldset disabled={!valid || busy || Boolean(created)} className={"fm-create-fields" + (valid ? "" : " fm-content-locked")}
            style={!valid || busy || Boolean(created) ? { pointerEvents: "none", cursor: "not-allowed" } : undefined}>
            <section className="fm-block"><h2>Hospital &amp; Financial Period</h2>
              <label>Hospital Name<input ref={name} name="company" maxLength={50} required autoComplete="off" /></label>
              <div className="fm-three">
                <label>From Date<input type="date" lang="en-GB" required min={currentPeriodStart} value={first} onChange={event => {
                  const value = event.target.value;
                  const end = periodEnd(value);
                  setFirst(value);
                  if (value && (start < value || start > end)) setStart(value);
                }} /></label>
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
                      <select aria-label="Start month" value={startMonth} onChange={event => changeStart(event.target.value)}>{months.map(value => <option key={value} value={value}>{new Date(Number(value.slice(0, 4)), Number(value.slice(5, 7)) - 1).toLocaleString("en-GB", { month: "long" })}</option>)}</select>
                      <select aria-label="Start year" value={startYear} onChange={event => changeStart(event.target.value)}>{years.map(value => <option key={value} value={value}>{value}</option>)}</select>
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
        <button form="create-book-form" type="submit" className="fm-button primary" disabled={!valid || busy || Boolean(created)}
          style={!valid || busy || Boolean(created) ? { pointerEvents: "none", cursor: "not-allowed" } : undefined}>Create Book</button>
      </footer>
    </div>
  </FileManagementShell>;
}
