import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BOOKS_API_BASE_URL } from "../../config/apiConfig";
import { deleteBook, openBook, readActiveBook } from "../../services/bookService";
import { restoreRequest } from "../../services/restoreService";
import FileManagementShell from "./FileManagementShell";
import { submitSuperPasswordOnEnter } from "./SuperPasswordButton";
import ThreeModeIconButton from "./ThreeModeIconButton";

async function request(code, token, data, suffix = "") {
  const response = await fetch(BOOKS_API_BASE_URL.replace(/\/+$/, "") + "/api/v1/books/" + encodeURIComponent(code) + "/edit" + suffix, {
    method: data ? "PUT" : "GET",
    headers: { "Content-Type": "application/json", "X-Book-Code": code, "X-Restore-Token": token },
    body: data ? JSON.stringify(data) : undefined,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(typeof result.detail === "string" ? result.detail : "Book request failed.");
  return result;
}

export default function BookEditScreen({ deleting, onDismiss }) {
  const navigate = useNavigate();
  const [book] = useState(readActiveBook);
  const [state, setState] = useState(null);
  const [name, setName] = useState(() => book?.company_name || "");
  const [start, setStart] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const input = useRef(null);

  // START: MODIFY_BOOK_SETTINGS_REMOVABLE
  const settings = useRef(null);
  const [testTransaction, setTestTransaction] = useState(false);
  const [settingsError, setSettingsError] = useState("");
  function openSettings() {
    setTestTransaction(state.transacted);
    setSettingsError("");
    settings.current.showModal();
  }
  async function applySettings(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const result = await request(state.book_code, token, { transacted: testTransaction }, "/settings");
      setState(result);
      if (result.transacted) setStart(result.start_date);
      settings.current.close();
    } catch (failure) { setSettingsError(failure.message); }
    finally { setBusy(false); }
  }
  // END: MODIFY_BOOK_SETTINGS_REMOVABLE

  useEffect(() => {
    let active = true;
    if (!book) return;
    request(book.book_code, "").then(result => {
      if (!active) return;
      setState(result);
      setName(result.company_name);
      setStart(result.start_date);
    }).catch(failure => { if (active) { setError(true); setMessage(failure.message); } });
    return () => { active = false; };
  }, [book]);

  async function validate(event) {
    event.preventDefault();
    if (!state || busy || (token && !password.trim())) return;
    setBusy(true);
    try {
      const result = await restoreRequest("/authorize", { data: { password } });
      setToken(result.token);
      setPassword("");
      setMessage("Super Password validated");
      setError(false);
    } catch (failure) {
      if (failure.status === 403) setToken("");
      setMessage(failure.message);
      setError(true);
      requestAnimationFrame(() => { input.current?.focus(); input.current?.select(); });
    } finally { setBusy(false); }
  }

  async function act(event) {
    event.preventDefault();
    if (!token || busy || !state) return;
    if (!deleting && !editing) return;
    if (deleting && !window.confirm("Confirm deleting " + state.company_name + " (" + state.financial_year + ")?")) return;
    setBusy(true);
    setError(false);
    try {
      if (deleting) {
        await deleteBook(state.book_code, token);
        navigate("/welcome", { replace: true });
      } else {
        const result = await request(state.book_code, token, { company_name: name, start_date: start });
        await openBook(state.book_code);
        setState(result);
        setName(result.company_name);
        setStart(result.start_date);
        setEditing(false);
        setMessage("Book details saved.");
      }
    } catch (failure) { setError(true); setMessage(failure.message); }
    finally { setBusy(false); }
  }

  return <FileManagementShell title={deleting ? "Delete Book" : "Modify Book"} subtitle={state ? state.company_name + " (" + state.financial_year + ")" : book ? book.company_name + " (" + book.financial_year + ")" : "Open a book first."}
    shellClassName="book-edit-shell"
    onClose={onDismiss} closeDisabled={busy}
    headerAction={
      /* START: MODIFY_BOOK_SETTINGS_REMOVABLE */
      <div className="modify-book-header">
        {!deleting && <ThreeModeIconButton family="options" disabled={!token || busy || !state}
          ariaLabel="Settings" title="Settings" onClick={openSettings} />}
        {/* END: MODIFY_BOOK_SETTINGS_REMOVABLE */}
        {/* START: MODIFY_BOOK_SETTINGS_REMOVABLE */}
      </div>
      /* END: MODIFY_BOOK_SETTINGS_REMOVABLE */
    }>
    <div className="fm-form">
      <div className="fm-body">
        <form className="super-password-row fm-block" onSubmit={validate}>
          <div className="super-password-input"><label htmlFor="edit-password">Super Password</label><input id="edit-password" onKeyDown={submitSuperPasswordOnEnter} ref={input} type="password" maxLength={10} autoComplete="off" value={password} readOnly={busy} onChange={event => { setPassword(event.target.value); setMessage(""); }}/></div>
          <ThreeModeIconButton type="submit" family="go" disabled={busy || !state || (Boolean(token) && !password.trim())}
            title={token ? "Super Password validated" : "Validate Super Password"}
            ariaLabel={token ? "Super Password validated" : "Validate Super Password"}
            onClick={event => {
              if (token || password.trim()) return;
              event.preventDefault();
              setError(true);
              setMessage("Invalid Super Password");
              input.current?.focus();
            }} />
          <span role="status" className={error ? "fm-error" : "fm-ok"}>{message || (!token ? "Can proceed only with valid password" : "")}</span>
        </form>
        <form id="book-edit-form" onSubmit={act}>
          <fieldset className="fm-block" disabled={!token || busy || !state}>
            <label>Name of the Company<input maxLength={50} required value={name} readOnly={deleting || !editing} disabled={!token || busy || !state || deleting || !editing} autoComplete="off" onChange={event => setName(event.target.value)}/></label>
            <div className="fm-three">
              <label>From Year<input readOnly value={state?.from_date?.slice(0,4) || book?.financial_year?.slice(0,4) || ""}/></label>
              <label>To Year<input readOnly value={state?.to_date?.slice(0,4) || book?.financial_year?.slice(-4) || ""}/></label>
              <label>Start Date<input type="date" required min={state?.from_date} max={state?.to_date} value={start} readOnly={deleting || !editing || state?.transacted} disabled={!token || busy || !state || deleting || !editing || state?.transacted} onChange={event => setStart(event.target.value)}/></label>
            </div>
            {!deleting && state?.transacted && <p className="fm-error">Start Date cannot be changed when transactions exist.</p>}
          </fieldset>
        </form>
      </div>
      <footer className="fm-footer" style={{justifyContent:"flex-end"}}>
        {deleting ? <button type="submit" form="book-edit-form" className="fm-button primary" disabled={!token || !state || busy}>Delete</button> : <>
          <button type="button" className="fm-button primary" disabled={!token || !state || busy || editing} onClick={() => { setEditing(true); setMessage(""); setError(false); }}>Modify</button>
          <button type="submit" form="book-edit-form" className="fm-button primary" disabled={!token || !state || busy || !editing}>Save</button>
        </>}
      </footer>
    </div>
    {/* START: MODIFY_BOOK_SETTINGS_REMOVABLE */}
    {!deleting && <dialog ref={settings} className="modify-book-dialog" aria-label="Settings" onCancel={event => { if (busy) event.preventDefault(); }}>
      <form onSubmit={applySettings}>
        <h2>Settings</h2>
        <label>Transaction Exist<select value={String(testTransaction)} onChange={event => setTestTransaction(event.target.value === "true")}><option value="false">No</option><option value="true">Yes</option></select></label>
        {settingsError && <p role="alert" className="fm-error">{settingsError}</p>}
        <div><button type="button" className="fm-button" disabled={busy} onClick={() => settings.current.close()}>Cancel</button><button type="submit" className="fm-button primary" disabled={busy}>Apply</button></div>
      </form>
    </dialog>}
    {/* END: MODIFY_BOOK_SETTINGS_REMOVABLE */}
  </FileManagementShell>;
}

