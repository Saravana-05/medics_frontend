import { submitSuperPasswordOnEnter } from "./SuperPasswordButton";
import { useEffect, useRef, useState } from "react";
import { BOOKS_API_BASE_URL } from "../../config/apiConfig";
import { openBook, readActiveBook } from "../../services/bookService";
import { restoreRequest } from "../../services/restoreService";
import FileManagementShell from "./FileManagementShell";
import ThreeModeIconButton from "./ThreeModeIconButton";
import "./dayClosure.css";

const EXPIRED = "Session expired — please validate Super Password again";
const TRANSACTED = 'Transaction has been made for the current Shift/Date. Cannot opt "Previous" at this level.';
const labels = { shift: "Shift", day: "Day", year: "Year" };
const pad = value => String(value).padStart(2, "0");
const displayDate = value => value.split("-").reverse().join("/");
const displayYear = value => value.slice(0, 4) + "–" + value.slice(-2);
function offsetDate(value, offset) {
  const [year, month, day] = value.split("-").map(Number);
  const result = new Date(Date.UTC(year, month - 1, day + offset));
  return result.toISOString().slice(0, 10);
}

async function closureRequest(code, token, data, signal) {
  const response = await fetch(BOOKS_API_BASE_URL.replace(/\/+$/, "") + "/api/v1/books/day-closure", {
    method: data ? "POST" : "GET", signal,
    headers: { "X-Book-Code": code, "X-Restore-Token": token, "Content-Type": "application/json" },
    body: data ? JSON.stringify(data) : undefined,
  });
  const result = await response.json();
  if (response.status === 401 || response.status === 403) throw new Error(EXPIRED);
  if (!response.ok) throw new Error(typeof result.detail === "string" ? result.detail : "Day Closure request failed.");
  return result;
}

function Field({ label, value, next }) {
  return <label>{label}<input readOnly value={value} className={next ? "dc-next" : ""} /></label>;
}

function ShiftTrack({ state }) {
  const shifts = Array.from({ length: state.shifts_defined }, (_, index) => index + 1);
  const next = offsetDate(state.current_date, 1);
  const yearEnd = state.current_date.endsWith("-03-31");
  return <section className="dc-timeline">
    <div className="dc-legend">Shifts: {["Closed", "Active", "Upcoming"].map(label =>
      <span key={label}><i className={"dc-" + label.toLowerCase()}/>{label}</span>)}</div>
    <div className="dc-track">
      <span className="dc-link" aria-hidden="true"/>
      {[state.current_date, next].map((date, index) => <div className="dc-date-group" key={date}>
        <div className="dc-badges">{shifts.map(shift => <span key={shift} className={index ? "dc-upcoming" : shift < state.current_shift ? "dc-closed" : shift === state.current_shift ? "dc-active" : "dc-upcoming"}>{pad(shift)}</span>)}</div>
        <div className="dc-date-head"><strong>{displayDate(date)}</strong></div>
        <span className={(date.endsWith("-03-31") || (index && yearEnd)) ? "dc-boundary" : ""}>
          {index ? "Next Date" : "Current Date"}{index && yearEnd ? " · New FY" : date.endsWith("-03-31") ? " · Year End" : ""}
        </span>
      </div>).reduce((groups, group, index) => index ? [...groups, <span key="middle" className="dc-link" aria-hidden="true"/>, group] : [group], [])}
      <span className="dc-link" aria-hidden="true"/>
    </div>
  </section>;
}

export default function DayClosureScreen({ onDismiss }) {
  const [book, setBook] = useState(readActiveBook);
  const [state, setState] = useState(null);
  const passwordInput = useRef(null);
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");
  const [passwordStatus, setPasswordStatus] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  // START: DAY_CLOSURE_SETTINGS_REMOVABLE
  const [settingsDraft, setSettingsDraft] = useState(null);
  const [settingsError, setSettingsError] = useState("");
  const settingsDialog = useRef(null);

  async function openSettings() {
    setBusy(true);
    setSettingsError("");
    try {
      const live = await closureRequest(state.book_code, token);
      setState(live);
      setSettingsDraft({ ...live, current_date: displayDate(live.current_date) });
      settingsDialog.current.showModal();
    } catch (error) {
      if (error.message === EXPIRED) setToken("");
      setMessage(error.message);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  function closeSettings() {
    settingsDialog.current.close();
    setSettingsDraft(null);
  }

  function changeSetting(key, value) {
    setSettingsError("");
    setSettingsDraft(draft => ({
      ...draft, [key]: value,
      ...(key === "shifts_defined" ? { current_shift: Math.min(draft.current_shift, value) } : {}),
    }));
  }

  async function applySettings(event) {
    event.preventDefault();
    const match = /^(\d{2})\/(\d{2})\/(20\d{2})$/.exec(settingsDraft.current_date);
    const iso = match && match[3] + "-" + match[2] + "-" + match[1];
    const parsed = iso && new Date(iso + "T00:00:00Z");
    if (!parsed || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== iso) {
      setSettingsError("Enter a valid date in DD/MM/YYYY format (2000–2099).");
      return;
    }
    setBusy(true);
    try {
      const fields = { book_code: state.book_code, current_date: iso,
        shifts_defined: settingsDraft.shifts_defined, current_shift: settingsDraft.current_shift,
        transacted: settingsDraft.transacted, free_dayclose: settingsDraft.free_dayclose };
      const changed = Object.keys(fields).some(key => fields[key] !== state[key]);
      const response = await fetch(BOOKS_API_BASE_URL.replace(/\/+$/, "") + "/api/v1/books/day-closure/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json", "X-Book-Code": state.book_code, "X-Restore-Token": token },
        body: JSON.stringify(fields),
      });
      const result = await response.json();
      if (response.status === 401 || response.status === 403) throw new Error(EXPIRED);
      if (!response.ok) throw new Error(typeof result.detail === "string" ? result.detail : "Settings update failed.");
      setState(result);
      if (changed) {
        setPassword("");
        setMessage("");
        setFailed(false);
      }
      closeSettings();
    } catch (error) {
      if (error.message === EXPIRED) setToken("");
      setSettingsError(error.message);
    } finally {
      setBusy(false);
    }
  }
  // END: DAY_CLOSURE_SETTINGS_REMOVABLE

  useEffect(() => {
    const controller = new AbortController();
    const code = readActiveBook()?.book_code;
    if (!code) { setMessage("Open a book first."); setFailed(true); return; }
    closureRequest(code, "", undefined, controller.signal).then(setState).catch(error => {
      if (!controller.signal.aborted) { setMessage(error.message); setFailed(true); }
    });
    return () => controller.abort();
  }, []);

  const unlocked = Boolean(state && (state.free_dayclose || token));
  const mode = state?.operation;
  const shift = state?.current_shift;
  const nextDate = state ? offsetDate(state.current_date, 1) : "";
  const nextYear = state ? nextDate.slice(0, 4) + "–" + pad((Number(nextDate.slice(0, 4)) + 1) % 100) : "";
  const nextLabel = mode === "shift" ? "Next Shift" : mode === "year" ? "Next Year" : "Next Date";
  const previousLabel = shift > 1 ? "Previous Shift" : "Previous Date";
  const nextTarget = mode === "shift" ? "Shift " + pad(shift + 1) : mode === "year" ? nextYear : displayDate(nextDate || "----");
  const previousTarget = shift > 1 ? "Shift " + pad(shift - 1) :
    state ? displayDate(offsetDate(state.current_date, -1)) : "";
  const note = mode === "shift" ? (state.current_date.endsWith("-03-31")
    ? "Financial year-end. Year Closure becomes available at the last shift."
    : "Shift " + pad(shift) + " of " + pad(state.shifts_defined) + " configured shifts. Day Closure becomes available at the last shift.")
    : mode === "day" ? "Last configured shift reached. Closing the day starts Shift 1 on the next date."
      : "31 March — last configured shift reached. Closing the year starts Shift 1 on 1 April.";

  async function validate(event) {
    event.preventDefault();
    if (busy || (token && !password.trim())) return;
    setBusy(true);
    try {
      const result = await restoreRequest("/authorize", { data: { password } });
      setToken(result.token);
      setPassword("");
      setPasswordStatus("Super Password validated");
      setMessage("");
      setFailed(false);
    } catch (error) {
      if (error.status === 403) setToken("");
      setPasswordStatus(error.status === 403 ? "Invalid Super Password" : error.message);
      requestAnimationFrame(() => { passwordInput.current?.focus(); passwordInput.current?.select(); });
    } finally { setBusy(false); }
  }

  async function operate(direction) {
    if (!unlocked || busy || !state) return;
    if (direction === "previous" && (state.transacted || !state.previous_allowed)) return;
    if (!window.confirm((direction === "previous" ? "Return to " + previousTarget : "Proceed to " + nextTarget) + "?")) return;
    setBusy(true);
    setMessage("");
    setFailed(false);
    try {
      const result = await closureRequest(state.book_code, token, {
        book_code: state.book_code, direction, current_date: state.current_date, current_shift: state.current_shift,
      });
      if (result.book_code !== state.book_code) setBook(await openBook(result.book_code));
      setState(result);
      setMessage(direction === "previous"
        ? "Returned to " + (shift > 1 ? "Shift " + pad(result.current_shift) : displayDate(result.current_date)) + "."
        : mode === "shift" ? "Shift advanced to " + pad(result.current_shift) + "."
          : mode === "day" ? "Date advanced to " + displayDate(result.current_date) + "." : "Financial year advanced.");
    } catch (error) {
      if (error.message === EXPIRED) setToken("");
      setMessage(error.message);
      setFailed(true);
    } finally { setBusy(false); }
  }

  const boundary = state && !state.previous_allowed;
  const footerMessage = state?.transacted ? TRANSACTED : message || (boundary ? "Cannot go before the financial year" : "");
  const previousReason = !unlocked ? "Validate the Super Password" : state?.transacted ? TRANSACTED : boundary ? "Cannot go before the financial year" : busy ? "Operation in progress" : "";

  return <FileManagementShell title="Day Closure" shellClassName="day-closure-shell"
    subtitle={state ? state.company_name + " (" + displayYear(state.financial_year) + ")" : book ? book.company_name + " (" + displayYear(book.financial_year) + ")" : "Open a book first."}
    onClose={onDismiss} closeDisabled={busy}
    headerAction={
      /* START: DAY_CLOSURE_SETTINGS_REMOVABLE */
      <div className="header-controls">
        <ThreeModeIconButton family="options" title="Settings" ariaLabel="Settings"
          disabled={!state || busy} onClick={openSettings} />
        {/* END: DAY_CLOSURE_SETTINGS_REMOVABLE */}
        {/* START: DAY_CLOSURE_SETTINGS_REMOVABLE */}
      </div>
      /* END: DAY_CLOSURE_SETTINGS_REMOVABLE */
    }>
    <div className="fm-form">
      <div className="fm-body dc-body">
        {state && !state.free_dayclose && <form className="dc-box dc-password" onSubmit={validate}>
          <div className="super-password-row"><div className="super-password-input"><label htmlFor="closure-password">Super Password</label>
          <input ref={passwordInput} id="closure-password" onKeyDown={submitSuperPasswordOnEnter} type="password" maxLength={10} placeholder="Enter password" autoComplete="off" value={password}
            readOnly={busy} onChange={event => { setPassword(event.target.value); setPasswordStatus(""); }}/></div>
          <ThreeModeIconButton type="submit" family="go" disabled={busy || (Boolean(token) && !password.trim())}
            title={token ? "Super Password validated" : "Validate Super Password"}
            ariaLabel={token ? "Super Password validated" : "Validate Super Password"}
            /></div>
          <span role="status" className={"dc-password-status" + (token ? " dc-sr-only" : passwordStatus === "Invalid Super Password" ? " dc-error" : "")}>{passwordStatus || "Can proceed only with valid password"}</span>
        </form>}
        <div className="dc-tabs" role="tablist" aria-label="Closure type">
          {Object.entries(labels).map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={mode === key} disabled={mode !== key}>{label} Closure</button>)}
        </div>
        {state && <><section className="dc-box dc-details">
          <h2>{labels[mode]} Details</h2>
          <div className={"dc-fields" + (mode === "year" ? " dc-year" : "")}>
            {mode === "year" ? <><Field label="Current Year" value={displayYear(state.financial_year)}/><Field label="Next Year" value={nextYear} next/></>
              : <><Field label="Current Date" value={displayDate(state.current_date)}/><Field label="Current Shift" value={pad(shift)}/>
                <Field label={mode === "shift" ? "Next Shift" : "Next Date"} value={mode === "shift" ? pad(shift + 1) : displayDate(nextDate)} next/></>}
          </div>
          <p>{note}</p>
        </section><ShiftTrack state={state}/></>}
      </div>
      <footer className="fm-footer dc-footer">
        <ThreeModeIconButton id="previous" family="previous" title={previousLabel + (previousReason ? " — " + previousReason : "")}
          ariaLabel={previousLabel} disabled={!unlocked || busy || state.transacted || !state.previous_allowed}
          onClick={() => operate("previous")} />
        <div className="dc-footer-info"><div className="dc-notice"><strong>Please ensure backup.</strong> Keep a recent backup of your data before proceeding with closure.</div>
          <p id="message" hidden={!footerMessage} className={failed || state?.transacted ? "dc-error" : ""} role="status">{footerMessage}</p></div>
        <button id="next" type="button" className="fm-button primary" disabled={!unlocked || busy} onClick={() => operate("next")}>{nextLabel}</button>
      </footer>
    </div>
    {/* START: DAY_CLOSURE_SETTINGS_REMOVABLE */}
    <dialog ref={settingsDialog} className="dc-settings-dialog" aria-label="Settings" onCancel={event => { event.preventDefault(); if (!busy) closeSettings(); }}>
      {settingsDraft && <form onSubmit={applySettings}>
        <h2 className="block-head">Settings</h2>
        <div className="dialog-fields">
          <label>Shifts Defined<select value={settingsDraft.shifts_defined} onChange={event => changeSetting("shifts_defined", Number(event.target.value))}>
            {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{pad(n)}</option>)}
          </select></label>
          <label>Current Date<input type="text" inputMode="numeric" maxLength={10} placeholder="DD/MM/YYYY" required value={settingsDraft.current_date} onChange={event => changeSetting("current_date", event.target.value)}/></label>
          <label>Current Shift<select value={settingsDraft.current_shift} onChange={event => changeSetting("current_shift", Number(event.target.value))}>
            {Array.from({ length: settingsDraft.shifts_defined }, (_, i) => i + 1).map(n => <option key={n} value={n}>{pad(n)}</option>)}
          </select></label>
          <label>Transacted<select value={String(settingsDraft.transacted)} onChange={event => changeSetting("transacted", event.target.value === "true")}>
            <option value="false">No</option><option value="true">Yes</option>
          </select></label>
          <details className="extra-settings">
            <summary>Additional test conditions</summary>
            <div className="extra-fields"><label>Free_Dayclose<select value={String(settingsDraft.free_dayclose)} onChange={event => changeSetting("free_dayclose", event.target.value === "true")}>
              <option value="false">No</option><option value="true">Yes</option>
            </select></label></div>
          </details>
          {settingsError && <p className="dc-settings-error" role="alert">{settingsError}</p>}
        </div>
        <div className="actions dialog-actions">
          <button type="button" className="fm-button" disabled={busy} onClick={closeSettings}>Cancel</button>
          <button type="submit" className="fm-button primary" disabled={busy || !unlocked}>Apply</button>
        </div>
      </form>}
    </dialog>
    {/* END: DAY_CLOSURE_SETTINGS_REMOVABLE */}
  </FileManagementShell>;
}

