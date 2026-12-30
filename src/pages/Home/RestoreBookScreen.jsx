import { submitSuperPasswordOnEnter } from "./SuperPasswordButton";
import { useEffect, useRef, useState } from "react";
import ThreeModeIconButton from "./ThreeModeIconButton";
import { getBackupDrives, readActiveBook } from "../../services/bookService";
import { restoreRequest } from "../../services/restoreService";
import FileManagementShell from "./FileManagementShell";
import "./restoreBook.css";

const MODE_NAMES = { all: "All Backup", year: "Specific Year Backup" };
const PASSWORD_HINT = "Can proceed only with valid password";
const VALIDATED = "Super Password validated.";
const INVALID = "Invalid Super Password. Please try again.";
const EMPTY = "Click Show List or Browse to locate backup files.";
const CHANGED = "The backup file has changed or is unavailable. Select a live backup after scanning.";
const EXISTS = "Book already exists in the system. Creation restore cannot overwrite it.";
const formatDate = value => {
  const date = new Date(value);
  return date.toLocaleDateString("en-GB") + " " + date.toLocaleTimeString("en-GB");
};

function Confirm({ dialog, dismiss }) {
  const element = useRef(null);
  useEffect(() => { element.current.showModal(); }, []);
  return <dialog ref={element} className="restore-dialog" onCancel={dismiss} aria-labelledby="restore-dialog-title">
    <h2 id="restore-dialog-title">{dialog.title}</h2>
    <p>{dialog.text}</p>
    <footer className="fm-footer">
      {dialog.action && <button type="button" className="fm-button" onClick={dismiss}>Cancel</button>}
      <button type="button" className="fm-button primary" onClick={() => { dismiss(); dialog.action?.(); }}>{dialog.label ?? "OK"}</button>
    </footer>
  </dialog>;
}

export default function RestoreBookScreen({ creating, onDismiss }) {
  const active = readActiveBook();
  const code = active?.book_code;
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [drives, setDrives] = useState([]);
  const [drive, setDrive] = useState("");
  const [source, setSource] = useState("");
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState("all");
  const [rows, setRows] = useState([]);
  const [cursor, setCursor] = useState(-1);
  const [picked, setPicked] = useState(-1);
  const [scanned, setScanned] = useState(false);
  const [browsed, setBrowsed] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const busy = pendingAction !== null;
  const [message, setMessage] = useState({ text: PASSWORD_HINT, tone: "ok" });
  const [dialog, setDialog] = useState(null);
  const [clock, setClock] = useState(() => new Date());
  const passwordInput = useRef(null);
  const driveInput = useRef(null);
  const focusDrive = useRef(false);
  const tabs = useRef(null);
  const cursorRow = useRef(null);
  const listCache = useRef(new Map());

  const selected = rows[picked];
  const currentLocked = !creating && (busy || Boolean(dialog));
  const restoreLocked = !token || busy || currentLocked;
  const canRestore = Boolean(!restoreLocked && ready && selected);
  // Like Credentials, an action stays active while its request or dialog owns the form.
  const restoreActive = creating ? canRestore : pendingAction === "restore" || dialog?.label === "Restore";
  const refreshing = pendingAction === "status";
  const path = creating ? rows[cursor]?.full_path : selected?.folder_path;
  const expectedFile = code && source ? code + source + ".zip" : "";
  const serverMode = source === "SERVER";
  const serverRoot = drives.find(item => item.letter === "SERVER")?.root;
  const serverSeparator = serverRoot?.includes("\\") ? "\\" : "/";
  const destination = path || (!creating && token && drive && expectedFile
    ? (serverMode
      ? (serverRoot ? serverRoot.replace(/[\\/]+$/, "") + serverSeparator + expectedFile.slice(0, -4) : "")
      : [drive + ":", "Trident", "Skiode", "Backup", "E-medix", expectedFile.slice(0, -4)].join("\\")) : "");

  function report(text, tone = "info") { setMessage({ text, tone }); }
  const request = (url, options = {}) => restoreRequest(url, { token, ...options });

  useEffect(() => {
    const controller = new AbortController();
    getBackupDrives(controller.signal).then(result => {
      setDrives(result.drives);
      setSource(result.source_drive);
      setDrive(result.drives.some(item => item.letter === result.source_drive) ? result.source_drive : result.drives[0]?.letter ?? "");
    }).catch(error => {
      if (!controller.signal.aborted) setMessage({ text: error.message, tone: "error" });
    });
    const timer = creating ? null : setInterval(() => setClock(new Date()), 1000);
    return () => { controller.abort(); clearInterval(timer); };
  }, [creating]);

  useEffect(() => {
    cursorRow.current?.scrollIntoView({ block: 'nearest' });
  }, [cursor]);

  useEffect(() => {
    if (token && !busy && focusDrive.current) {
      focusDrive.current = false;
      driveInput.current?.focus();
    }
  }, [token, busy]);

  function loadRows(result, fromBrowse = false, initialDrive = drive, justAuthorized = false) {
    const next = result.records;
    if (creating) listCache.current.set(initialDrive + ":" + mode, { result, fromBrowse });
    setRows(next);
    setScanned(true);
    setBrowsed(fromBrowse);
    setCursor(creating && next.length ? 0 : -1);
    setPicked(creating ? -1 : next.findIndex(row => row.drive === initialDrive));
    const text = creating
      ? (next.length ? "Select one Book Year to restore." : "No backup records to display.")
      : (next.some(row => row.drive === initialDrive) ? "Backup selected for restore." : "No matching backup file found on this drive.");
    report((justAuthorized ? VALIDATED + "\n" : "") + (result.errors.length ? result.errors.join("\n") : text),
      result.errors.length ? "error" : justAuthorized ? "ok" : "info");
  }

  async function authenticate() {
    if (token) return token;
    try {
      const result = await restoreRequest("/authorize", { data: { password } });
      setToken(result.token);
      setPassword("");
      setInvalid(false);
      focusDrive.current = true;
      report(VALIDATED, "ok");
      return result.token;
    } catch (error) {
      setInvalid(true);
      report(error.status === 403 ? INVALID : error.message, "error");
      requestAnimationFrame(() => { passwordInput.current?.focus(); passwordInput.current?.select(); });
      return "";
    }
  }

  async function scanCurrent(session = token, initialDrive = drive, justAuthorized = false) {
    const result = await request("/current-year/scan", { token: session, params: { book_code: code } });
    setDrives(result.drives);
    loadRows(result, false, initialDrive, justAuthorized);
  }

  async function enter(showList = false) {
    if (busy || currentLocked) return;
    setPendingAction("authorize");
    try {
      const session = await authenticate();
      if (!session) return;
      if (creating && showList && drive) {
        loadRows(await request("/scan-create", { token: session, data: { drive, mode } }), false, drive, !token);
      } else if (!creating) {
        await scanCurrent(session, drive, !token);
      }
    } catch (error) {
      report(error.message, "error");
    } finally { setPendingAction(null); }
  }

  async function refreshStatus() {
    if (restoreLocked) return;
    setPendingAction("status");
    setReady(false);
    try {
      const result = await request("/status", { params: creating ? {} : { book_code: code } });
      setReady(result.ready);
      report(result.message, result.ready ? "ok" : "error");
    } catch (error) {
      report(error.message, "error");
    } finally {
      setPendingAction(null);
    }
  }

  function clearList() {
    setRows([]);
    setCursor(-1);
    setPicked(-1);
    setScanned(false);
    setBrowsed(false);
    report(EMPTY);
  }

  function switchList(nextMode, nextDrive = drive) {
    if (creating && restoreLocked) return;
    setMode(nextMode);
    const cached = listCache.current.get(nextDrive + ":" + nextMode);
    if (!cached) { clearList(); return; }
    setRows(cached.result.records);
    setScanned(true);
    setBrowsed(cached.fromBrowse);
    setCursor(cached.result.records.length ? 0 : -1);
    setPicked(-1);
    report(cached.result.errors.length ? cached.result.errors.join("\n") :
      cached.result.records.length ? "Select one Book Year to restore." : "No backup records to display.",
      cached.result.errors.length ? "error" : "info");
  }

  function selectCurrent(index) {
    setPicked(index);
    if (index >= 0) setDrive(rows[index].drive);
    report(index < 0 ? "No matching backup file found on this drive." : "Backup selected for restore.");
  }

  async function browse() {
    if (restoreLocked || (!creating && !destination)) return;
    setPendingAction("browse");
    try {
      if (creating && serverMode) {
        const result = await request("/scan-create", { data: { drive, mode } });
        const paths = [...new Set(result.records.map(row => row.full_path))];
        if (!paths.length) { loadRows(result); return; }
        const choice = window.prompt("Select a backup ZIP by number:\n" +
          paths.map((path, index) => (index + 1) + ". " + path).join("\n"), "1");
        if (choice === null) return;
        const file = paths[Number(choice) - 1];
        if (file) loadRows(await request("/inspect-zip", { data: { zip_path: file, mode } }), true);
      } else if (creating) {
        const { path: file } = await request("/browse-zip", { data: {} });
        if (file) loadRows(await request("/inspect-zip", { data: { zip_path: file, mode } }), true);
      } else {
        await request("/current-year/open-folder", { data: { book_code: code, drive, folder_path: destination } });
        report(destination + "\n" + (selected?.file_name || expectedFile));
      }
    } catch (error) {
      report(error.message, "error");
    } finally { setPendingAction(null); }
  }

  async function execute(row) {
    setPendingAction("restore");
    try {
      if (creating) {
        const result = await request("/create-book", { data: {
          zip_path: row.full_path, mode, book_code: row.book_code, business_name: row.company_name,
          financial_period: row.financial_year, expected_mtime: row.mtime,
        } });
        const markRestored = items => items.map(item => item.book_code === row.book_code ||
          (item.company_name === row.company_name && item.financial_year === row.financial_year) ? { ...item, exists_live: true } : item);
        setRows(markRestored);
        for (const cached of listCache.current.values()) {
          cached.result = { ...cached.result, records: markRestored(cached.result.records) };
        }
        setPicked(-1);
        report(result.message, "ok");
        setDialog({ title: "Restore Finished", text: result.message });
      } else {
        const result = await request("/current-year/run", { data: currentPayload(row) });
        setReady(false);
        const text = "Restore is finished. Backup dt. " + formatDate(result.backup_datetime) + " is restored by overwriting the existing data.";
        report(text, "ok");
        setDialog({ title: "Restore Finished", text });
      }
    } catch (error) {
      report(error.message, "error");
    } finally { setPendingAction(null); }
  }

  const currentPayload = row => ({ book_code: code, full_path: row.full_path, expected_mtime: row.mtime, restore_user: "Admin" });

  async function confirmRestore() {
    const row = selected;
    if (!canRestore) return;
    if (!creating) {
      setPendingAction("restore");
      try {
        await request("/current-year/verify", { data: currentPayload(row) });
      } catch (error) {
        try { await scanCurrent(); } catch { setPicked(-1); }
        report(error.status === 404 ? CHANGED : error.message, "error");
        return;
      } finally { setPendingAction(null); }
    }
    setDialog({ title: "Confirm Restore", label: "Restore", action: () => execute(row), text: creating
      ? "Create and restore this Business Financial Year Book?\n\n• " + row.company_name + " (" + row.financial_year + ")\n\nExisting Book Years will not be overwritten."
      : "This will overwrite the existing data with the selected backup. Confirm to proceed." });
  }

  const close = () => setDialog({ title: "Close Restore", text: "Close this restore screen?", label: "Close", action: onDismiss });
  const moveCursor = event => {
    if ((creating && !token) || !rows.length || busy || !["ArrowUp", "ArrowDown", "Home", "End", "Enter", " "].includes(event.key)) return;
    event.preventDefault();
    if (event.key === "Enter" || event.key === " ") {
      if (cursor >= 0) setPicked(rows[cursor].exists_live || picked === cursor ? -1 : cursor);
      return;
    }
    setCursor(previous => event.key === "Home" ? 0 : event.key === "End" ? rows.length - 1
      : Math.max(0, Math.min(rows.length - 1, previous + (event.key === "ArrowUp" ? -1 : 1))));
  };

  return <FileManagementShell shellClassName={creating ? "restore-shell restore-create" : "restore-shell restore-current"}
    title={creating ? "Restore Data By Creating Book" : "Restore Current-Year Data"}
    subtitle={creating ? "Create a Business Financial Year Book and restore its data from backup"
      : active ? active.company_name + " (" + active.financial_year + ")" : "Open a book first."}
    onClose={close} closeDisabled={busy || currentLocked} closeId="close">
    <div className="fm-form">
      <div className="fm-body restore-body">
        <div className="restore-gate">
          <div className="restore-pad restore-gate-fields">
            <form onSubmit={event => { event.preventDefault(); if (!token) enter(); }}>
              <div className="super-password-row"><div className="super-password-input"><label htmlFor="superPassword">Super Password</label>
              <div className="fm-password-control">
                <input id="superPassword" onKeyDown={submitSuperPasswordOnEnter} ref={passwordInput} autoFocus maxLength={10} autoComplete="off" type="password"
                  style={{ paddingRight: 8 }} value={password} disabled={Boolean(token) || currentLocked} readOnly={busy} aria-invalid={invalid}
                  onChange={event => { setPassword(event.target.value); report(PASSWORD_HINT, "ok"); setInvalid(false); }} />
              </div></div><ThreeModeIconButton
                type="submit"
                family="go"
                disabled={busy || currentLocked || Boolean(token)}
                activeWhenDisabled={!creating && pendingAction === "authorize"}
                title={token ? "Super Password validated" : "Validate Super Password"}
                ariaLabel={token ? "Super Password validated" : "Validate Super Password"}
                onClick={event => {
                  if (!password.trim()) {
                    event.preventDefault();
                    setInvalid(true); report(INVALID, "error");
                    passwordInput.current?.focus();
                  }
                }}
              /></div>
            </form>
            <div className="restore-status"><label htmlFor="status">Software and Data Status</label>
              <span className="fm-inline"><input id="status" readOnly className={ready ? "fm-ready" : "fm-not-ready"}
                value={ready ? "File Closed & Ready" : "File Open & Not Ready"} />
                <ThreeModeIconButton
                  id="check"
                  family="refresh"
                  title="Refresh status"
                  ariaLabel="Refresh status"
                  disabled={creating ? !token || (busy && !refreshing) : restoreLocked}
                  activeWhenDisabled={!creating && refreshing}
                  active={refreshing}
                  onClick={refreshStatus}
                />
              </span>
            </div>
          </div>
          <label className="restore-pad">{serverMode ? "Storage" : "Select the Drive"}
            <select id="drive" ref={driveInput} value={drive} disabled={restoreLocked}
              style={restoreLocked ? { pointerEvents: "none", cursor: "not-allowed" } : undefined}
              onChange={event => {
              if (creating && restoreLocked) return;
              const value = event.target.value;
              if (creating) { setDrive(value); switchList(mode, value); }
              else { setDrive(value); selectCurrent(rows.findIndex(row => row.drive === value)); }
            }}>
              {!drive && <option value="">Select</option>}
              {drives.map(item => <option key={item.letter} value={item.letter}>{item.drive}</option>)}
            </select>
          </label>
        </div>
        {creating ? <>
          <section className="restore-list">
            <div className="restore-list-top">
              <div className="restore-tabs" role="tablist" aria-label="Backup mode" ref={tabs} onKeyDown={event => {
                if (restoreLocked) return;
                if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
                event.preventDefault();
                const next = event.key === "Home" ? "all" : event.key === "End" ? "year" : mode === "all" ? "year" : "all";
                if (next !== mode) switchList(next);
                tabs.current.querySelector('[data-mode="' + next + '"]').focus();
              }}>
                {Object.entries(MODE_NAMES).map(([value, label]) => <button key={value} data-mode={value} role="tab" aria-selected={mode === value}
                  className="fm-button" disabled={restoreLocked} tabIndex={token && !busy && mode === value ? 0 : -1}
                  style={restoreLocked ? { pointerEvents: "none", cursor: "not-allowed" } : undefined}
                  onClick={() => { if (restoreLocked) return; if (mode !== value) switchList(value); }}>{label}</button>)}
              </div>
              <div className="fm-inline restore-list-actions"><ThreeModeIconButton
                family="list"
                disabled={restoreLocked}
                active={scanned && !browsed}
                onClick={() => { if (token && !busy) enter(true); }}
                title="Show List"
                ariaLabel="Show List"
              />
                <ThreeModeIconButton
                  family="browse"
                  disabled={restoreLocked}
                  active={browsed}
                  onClick={() => { if (token && !busy) browse(); }}
                  title="Browse"
                  ariaLabel="Browse"
                /></div>
            </div>
            <div className="restore-table" tabIndex={token && !busy ? 0 : -1}
              style={restoreLocked ? { pointerEvents: "none", cursor: "not-allowed" } : undefined} onKeyDown={moveCursor}>
              <table><colgroup>{["48px", "44px", "", "108px", "43px", "112px", "134px"].map((width, index) => <col key={index} style={{ width }} />)}</colgroup>
                <thead><tr>{["Select", "S.No", "Business Name", "Financial Year", "Drive", "Filename", "Backup Date-Time"].map(label => <th key={label}>{label}</th>)}</tr></thead>
                <tbody>{rows.map((row, index) => <tr key={row.full_path + row.book_code} ref={cursor === index ? cursorRow : null} title={row.exists_live ? EXISTS : undefined}
                  className={[row.exists_live && "restored", cursor === index && "cursor", picked === index && "picked"].filter(Boolean).join(" ")}
                  style={restoreLocked ? { pointerEvents: "none", cursor: "not-allowed" } : undefined}
                  aria-selected={picked === index}
                  onClick={() => {
                    if (restoreLocked) return;
                    setCursor(index);
                    // Row click moves the cursor; the checkbox selects the restore target.
                  }}>
                  <td><input type="checkbox" aria-label={"Select " + row.company_name + " " + row.financial_year} checked={picked === index}
                    disabled={restoreLocked || row.exists_live || (picked !== -1 && picked !== index)}
                    style={restoreLocked || row.exists_live || (picked !== -1 && picked !== index) ? { pointerEvents: "none", cursor: "not-allowed" } : undefined}
                    onClick={event => event.stopPropagation()} onKeyDown={event => event.stopPropagation()}
                    onChange={event => { if (restoreLocked) return; setPicked(event.target.checked ? index : -1); setCursor(index); }} /></td>
                  <td>{index + 1}</td><td className="business-name">{row.company_name}</td><td>{row.financial_year}</td>
                  <td>{row.drive === "SERVER" ? "Server" : row.drive + ":"}</td><td>{row.file_name}</td><td>{formatDate(row.modified_at)}</td>
                </tr>)}</tbody>
              </table>
              {!rows.length && <p className="restore-empty">{!token ? "Validate the Super Password and click Show List." : scanned ? "No backup records to display." : EMPTY}</p>}
            </div>
            <div className="restore-summary"><span>Selected: {selected ? 1 : 0}</span><span>Records: {rows.length}</span></div>
          </section>
          <section className="restore-box restore-source-message">
            <label className="restore-source-row">Backup Data Location<input readOnly value={destination ? (browsed ? "Selected file: " : "") + destination : ""} /></label>
            <div className="restore-message-row"><h2>Message</h2><p id="message" className={"restore-" + message.tone} role="status">{message.text}</p></div>
          </section>
        </> : <fieldset id="restoreControls" disabled={restoreLocked}
          style={restoreLocked ? { pointerEvents: "none", cursor: "not-allowed" } : undefined}>
          <section className="restore-box"><h2>Restore Details</h2><div className="restore-details">
            <label>Restore from Backup Location<span className="fm-inline"><input id="dest" readOnly value={destination} />
              <ThreeModeIconButton id="browse" family="browse" disabled={restoreLocked || !destination}
                activeWhenDisabled={pendingAction === "browse"}
                title="Open backup folder" ariaLabel="Open backup folder" onClick={browse} />
            </span></label>
            <label>Restore Backup File<input id="file" readOnly value={selected?.file_name ?? ""} /></label>
            <label>Restore Date-Time<input readOnly value={formatDate(clock)} /></label>
            <label>Restore User<input readOnly value="Admin" /></label>
          </div></section>
          <div className="fm-two restore-lower">
            <section className="restore-box"><h2>Backup History <ThreeModeIconButton family="refresh" disabled={restoreLocked}
              activeWhenDisabled={pendingAction === "history"}
              title="Refresh backup history" ariaLabel="Refresh backup history" onClick={() => {
              setPendingAction("history");
              scanCurrent().catch(error => report(error.message, "error")).finally(() => setPendingAction(null));
            }} /></h2>
              <div className="restore-table"><table><thead><tr>{["No.", "Date-Time", "Drive", "Status"].map(label => <th key={label}>{label}</th>)}</tr></thead>
                <tbody>{rows.map((row, index) => <tr key={row.full_path} tabIndex={restoreLocked ? -1 : 0} className={picked === index ? "selected" : ""}
                  onClick={() => { if (!restoreLocked) selectCurrent(index); }} onKeyDown={event => {
                    if (!restoreLocked && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); selectCurrent(index); }
                  }}><td>{index + 1}</td><td>{formatDate(row.modified_at)}</td><td>{row.drive === "SERVER" ? "Server" : row.drive + ":"}</td><td>{row.status}</td></tr>)}</tbody>
              </table>{!rows.length && <p className="restore-empty">No backup history available.</p>}</div>
            </section>
            <section className="restore-box restore-message"><h2>Message</h2><div className="restore-message-body"><p id="message" className={"restore-" + message.tone} role="status">{message.text}</p>
              {selected && !ready && <p id="hint" className="fm-error">Close the data file using the status refresh icon first.</p>}</div>
            </section>
          </div>
        </fieldset>}
      </div>
      <footer className="fm-footer">
        {creating ? <span className="restore-target-label">Selected for Restore: <span id="restoreTarget">{selected ? selected.company_name + " — " + selected.financial_year : "No book selected"}</span></span>
          : null}
        <button id="restore" type="button" className={"fm-button primary" + (restoreActive ? " action-active" : "")}
          disabled={!canRestore}
          style={!canRestore ? { pointerEvents: "none", cursor: "not-allowed" } : undefined}
          onClick={confirmRestore}>Restore</button>
      </footer>
    </div>
    {dialog && <Confirm dialog={dialog} dismiss={() => setDialog(null)} />}
  </FileManagementShell>;
}
