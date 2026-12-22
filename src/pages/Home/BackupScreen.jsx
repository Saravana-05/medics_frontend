import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, Folder, RotateCw } from "lucide-react";
import {
  backupAllData,
  backupCurrentYearBook,
  copyBackupFile,
  downloadServerBackup,
  getBackupDrives,
  getBackupHistory,
  getBackupStatus,
  openBackupFolder,
  readActiveBook,
  refreshBackupHistory,
} from "../../services/bookService";
import FileManagementShell from "./FileManagementShell";
import "./backupScreen.css";

const COPY_DISABLED = "File can be copied in Clipboard after backup creation";
const COPY_ENABLED = "Copy File in Clipboard";

function formatDateTime(value) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value ?? "");
  const pad = n => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function statusClassName(statusText) {
  if (statusText === "Last & Live") return "fm-status-text-live";
  if (statusText === "Overwritten") return "fm-status-text-overwritten";
  return "fm-status-text-unavailable";
}

function formatDriveOption(item) {
  if (item.letter === "SERVER") return "Server Storage";
  const parts = [`${item.letter}:`];
  if (item.label) parts.push(item.label);
  if (item.is_removable) parts.push("(USB)");
  return parts.join(" ");
}

export default function BackupScreen({ scope = "current_book", onDismiss }) {
  const isAllData = scope === "all_data";
  const active = readActiveBook();
  const code = isAllData ? undefined : active?.book_code;
  const user = "Admin";

  const [drivesInfo, setDrivesInfo] = useState({ source_drive: "", drives: [] });
  const [drive, setDrive] = useState("");
  const [status, setStatus] = useState(null);
  const [records, setRecords] = useState([]);
  const [logs, setLogs] = useState([{ message: "Select the Drive you want to take Backup.", kind: "info" }]);
  const [clock, setClock] = useState(() => new Date());
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [openingFolder, setOpeningFolder] = useState(false);
  const [copyingFile, setCopyingFile] = useState(false);
  const [copiedPath, setCopiedPath] = useState("");
  const [createdPaths, setCreatedPaths] = useState(() => new Set());
  const [activeTab, setActiveTab] = useState("process");
  const [dataList, setDataList] = useState(null);

  const screenSignal = useRef(null);
  const messageEnd = useRef(null);
  const processTabRef = useRef(null);
  const dataTabRef = useRef(null);

  const sourceDrive = status?.source_drive || drivesInfo.source_drive || "";
  const serverMode = sourceDrive === "SERVER";
  const folderName = isAllData
    ? (sourceDrive ? `AllBack${sourceDrive}` : "")
    : (code && sourceDrive ? `${code}${sourceDrive}` : "");
  const fileName = isAllData
    ? (sourceDrive ? `All${sourceDrive}.zip` : "")
    : (folderName ? `${folderName}.zip` : "");
  const serverRoot = drivesInfo.drives.find(item => item.letter === "SERVER")?.root;
  const serverSeparator = serverRoot?.includes("\\") ? "\\" : "/";
  const directory = serverMode && serverRoot && folderName
    ? serverRoot.replace(/[\\/]+$/, "") + serverSeparator + folderName + serverSeparator
    : drive && folderName
    ? `${drive}:\\Trident\\Skiode\\Backup\\E-medix\\${folderName}\\`
    : "";
  const fullZipPath = directory && fileName ? `${directory}${fileName}` : "";
  const normalizedZipKey = fullZipPath.replace(/\\/g, "/").toLowerCase();
  const copyEnabled = !busy && !checking && !copyingFile && Boolean(normalizedZipKey) && createdPaths.has(normalizedZipKey);
  const copyHint = serverMode ? "Download ZIP" : copyEnabled ? COPY_ENABLED : COPY_DISABLED;

  const addMessage = useCallback((message, kind = "info") => {
    setLogs(items => [...items, { message, kind }]);
  }, []);

  useEffect(() => {
    const container = messageEnd.current?.parentElement;
    if (container) container.scrollTop = container.scrollHeight;
  }, [logs]);

  const loadDrivesAndStatus = useCallback(async initialSignal => {
    const signal = initialSignal ?? screenSignal.current;
    try {
      const drivesPromise = getBackupDrives(signal);
      const statusPromise = isAllData || code
        ? getBackupStatus(scope, code, signal)
        : Promise.resolve({
            scope,
            ready: false,
            status_text: "File Open & Not Ready",
            source_drive: "",
            books_count: 0,
            periods_count: 0,
            message: "Open a book first before running Backup Current-Year Book.",
          });

      const [drivePayload, statusPayload] = await Promise.all([drivesPromise, statusPromise]);
      if (signal?.aborted) return;

      const mountedList = drivePayload?.drives ?? [];
      const mountedLetters = mountedList.map(item => item.letter);
      const defaultDrive = drivePayload?.source_drive || statusPayload?.source_drive || "";

      setDrivesInfo({ source_drive: defaultDrive, drives: mountedList });
      setStatus(statusPayload);
      setDrive(previous => {
        if (previous && mountedLetters.includes(previous)) return previous;
        if (previous && !mountedLetters.includes(previous)) {
          addMessage(`Drive ${previous}: is no longer mounted. Switched to an available drive.`, "error");
        }
        if (defaultDrive && mountedLetters.includes(defaultDrive)) return defaultDrive;
        return mountedLetters[0] ?? "";
      });

      setCreatedPaths(prev => {
        if (!prev.size) return prev;
        const mountedSet = new Set(mountedLetters.map(letter => letter.toLowerCase()));
        const next = new Set([...prev].filter(path => mountedSet.has(path.slice(0, 1))));
        return next.size === prev.size ? prev : next;
      });

      const prefix = initialSignal ? "" : `Checked ${formatDateTime(new Date()).split(" ")[1]} — `;
      addMessage(
        prefix + (statusPayload.ready
          ? (statusPayload.message || "Software and Data Status: File Closed & Ready.")
          : (statusPayload.message || statusPayload.status_text || "File Open & Not Ready")),
        statusPayload.ready ? "success" : "error",
      );
    } catch (failure) {
      if (!signal?.aborted) {
        setStatus(prev => prev ? { ...prev, ready: false, status_text: "File Open & Not Ready" } : null);
        addMessage(failure.message, "error");
      }
    } finally {
      if (!signal?.aborted) setChecking(false);
    }
  }, [addMessage, code, isAllData, scope]);

  const loadHistory = useCallback(async signal => {
    if (!isAllData && !code) return;
    try {
      const result = await getBackupHistory(scope, code, signal);
      if (!signal?.aborted) setRecords(Array.isArray(result) ? result : []);
    } catch (failure) {
      if (!signal?.aborted) addMessage(failure.message, "error");
    }
  }, [addMessage, code, isAllData, scope]);

  useEffect(() => {
    const controller = new AbortController();
    screenSignal.current = controller.signal;
    Promise.resolve().then(() => {
      if (controller.signal.aborted) return;
      loadDrivesAndStatus(controller.signal);
      loadHistory(controller.signal);
    });
    const timer = setInterval(() => setClock(new Date()), 1000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [loadDrivesAndStatus, loadHistory]);

  async function handleHistoryRefresh() {
    if (busy || checking || (!isAllData && !code)) return;
    setBusy(true);
    setLogs([]);
    try {
      const [drivePayload, refreshed] = await Promise.all([
        getBackupDrives(screenSignal.current),
        refreshBackupHistory(scope, code),
      ]);
      const mountedLetters = (drivePayload?.drives ?? []).map(item => item.letter);
      setDrivesInfo({ source_drive: drivePayload?.source_drive || sourceDrive, drives: drivePayload?.drives ?? [] });
      setDrive(previous => {
        if (previous && mountedLetters.includes(previous)) return previous;
        if (drivePayload?.source_drive && mountedLetters.includes(drivePayload.source_drive)) {
          return drivePayload.source_drive;
        }
        return mountedLetters[0] ?? "";
      });

      const nextRecords = refreshed?.records ?? [];
      setRecords(nextRecords);

      // Re-evaluate session copy availability if a previously created ZIP became Unavailable.
      setCreatedPaths(prev => {
        if (!prev.size) return prev;
        const unavailableKeys = new Set(
          nextRecords
            .filter(item => item.status === "Unavailable")
            .map(item => `${item.destination_path.replace(/[\\/]+$/, "")}\\${item.file_name}`.replace(/\\/g, "/").toLowerCase()),
        );
        const next = new Set([...prev].filter(key => !unavailableKeys.has(key)));
        return next.size === prev.size ? prev : next;
      });

      addMessage(refreshed?.message || "Backup history refreshed.", "info");
    } catch (failure) {
      addMessage(failure.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleOpenFolder() {
    if (!directory || busy || openingFolder) return;
    setOpeningFolder(true);
    setLogs([]);
    try {
      await openBackupFolder(directory, scope, code);
      if (serverMode) { addMessage("Server folder: " + directory, "info"); return; }
      addMessage(`Opened backup folder: ${directory}`, "info");
    } catch (failure) {
      addMessage(failure.message, "error");
    } finally {
      setOpeningFolder(false);
    }
  }

  async function handleCopyFile() {
    if (!copyEnabled || !fullZipPath) return;
    setCopyingFile(true);
    setLogs([]);
    try {
      if (serverMode) {
        await downloadServerBackup(scope, code, fileName);
        addMessage("Downloaded " + fileName, "success");
        return;
      }
      await copyBackupFile(fullZipPath, scope, code);
      setCopiedPath(normalizedZipKey);
      addMessage(`Copied ${fileName} to Windows clipboard. Paste directly into Explorer, WhatsApp, or Email.`, "success");
    } catch (failure) {
      addMessage(failure.message, "error");
    } finally {
      setCopyingFile(false);
    }
  }

  async function handleBackup(event) {
    event.preventDefault();
    if (busy || checking || !status?.ready || !drive || (!isAllData && !code)) return;
    setBusy(true);
    setCopiedPath("");
    setLogs([{ message: "Backup in progress.", kind: "info" }]);
    try {
      const result = isAllData
        ? await backupAllData(drive, user)
        : await backupCurrentYearBook(code, drive, user);

      const savedPath = result.backup_zip_path.replace(/\\/g, "/").toLowerCase();
      setCreatedPaths(prev => {
        const next = new Set(prev);
        next.add(savedPath);
        return next;
      });

      if (isAllData && Array.isArray(result.data_list)) {
        setDataList(result.data_list);
        setStatus(prev => prev ? {
          ...prev,
          books_count: result.books_count ?? prev.books_count,
          periods_count: result.periods_count ?? prev.periods_count,
        } : prev);
      }

      addMessage(`Backup saved to ${result.backup_zip_path}`, "success");
      addMessage("If another backup is taken at the same location, the previous Last & Live record becomes Overwritten.", "info");
      await loadHistory();
    } catch (failure) {
      addMessage(failure.message, "error");
      setChecking(true);
      await loadDrivesAndStatus();
    } finally {
      setBusy(false);
    }
  }

  async function handleStatusRefresh() {
    if (checking || busy) return;
    setChecking(true);
    setLogs([]);
    await loadDrivesAndStatus();
  }

  function handleTabKeyDown(tab, event) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const showData = event.key === "End" || (event.key !== "Home" && tab === "process");
    setActiveTab(showData ? "data" : "process");
    (showData ? dataTabRef : processTabRef).current?.focus();
  }

  const title = isAllData ? "Backup All Data" : "Backup Current-Year Book";
  const subtitle = isAllData
    ? (status
        ? `Business Data (${status.books_count ?? 0} Books) and Financial Year Splits (${status.periods_count ?? 0} Periods)`
        : "Business Data and Financial Year Splits")
    : (active ? `${active.company_name} (${active.financial_year})` : "Open a book first.");

  const headerAction = isAllData ? (
    <div className="fm-backup-tabs" role="tablist" aria-label="Backup views">
      <button
        ref={processTabRef}
        type="button"
        id="processTab"
        role="tab"
        className="fm-backup-tab"
        aria-selected={activeTab === "process"}
        aria-controls="processPanel"
        tabIndex={activeTab === "process" ? 0 : -1}
        onClick={() => setActiveTab("process")}
        onKeyDown={event => handleTabKeyDown("process", event)}
      >
        Backup Process
      </button>
      <button
        ref={dataTabRef}
        type="button"
        id="dataTab"
        role="tab"
        className="fm-backup-tab"
        aria-selected={activeTab === "data"}
        aria-controls="dataListPanel"
        tabIndex={activeTab === "data" ? 0 : -1}
        onClick={() => setActiveTab("data")}
        onKeyDown={event => handleTabKeyDown("data", event)}
      >
        Data List ({dataList ? dataList.length : 0})
      </button>
    </div>
  ) : null;

  const isCopyChecked = copiedPath === normalizedZipKey && copyEnabled;

  return (
    <FileManagementShell
      title={title}
      subtitle={subtitle}
      headerAction={headerAction}
      shellClassName="fm-backup-shell"
    >
      <form className="fm-backup-form" onSubmit={handleBackup}>
        <div
          className="fm-backup-body"
          id="processPanel"
          role={isAllData ? "tabpanel" : undefined}
          aria-labelledby={isAllData ? "processTab" : undefined}
          hidden={isAllData && activeTab !== "process"}
        >
          <div className="fm-backup-setup-row">
            <section className="fm-backup-setup-block">
              <div className="fm-backup-field">
                <label htmlFor="dataStatus">Software and Data Status</label>
                <div className="fm-status-controls">
                  <input
                    id="dataStatus"
                    readOnly
                    aria-readonly="true"
                    aria-live="polite"
                    value={checking ? "Checking…" : status?.status_text ?? "File Open & Not Ready"}
                    className={status?.ready ? "fm-status-ready" : "fm-status-not-ready"}
                  />
                  <button
                    type="button"
                    id="refreshStatus"
                    className="fm-icon-btn"
                    title="Refresh status and mounted drives"
                    aria-label="Refresh software and data status"
                    disabled={checking || busy}
                    onClick={handleStatusRefresh}
                  >
                    <RotateCw size={15} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </section>

            <section className="fm-backup-setup-block fm-drive-block">
              <div className="fm-backup-field">
                <label htmlFor="driveSelect">{serverMode ? "Storage" : "Select the Drive"}</label>
                <select
                  id="driveSelect"
                  aria-label="Select the Drive"
                  value={drive}
                  disabled={busy || checking || !drivesInfo.drives.length}
                  onChange={event => {
                    const nextDrive = event.target.value;
                    setDrive(nextDrive);
                    setCopiedPath("");
                    setLogs([]);
                    addMessage(`Drive ${nextDrive}: selected. Backup destination updated.`, "info");
                  }}
                >
                  {!drivesInfo.drives.length && <option value="">No drive</option>}
                  {drivesInfo.drives.map(item => (
                    <option key={item.letter} value={item.letter}>
                      {formatDriveOption(item)}
                    </option>
                  ))}
                </select>
              </div>
            </section>
          </div>

          <section className="fm-backup-card" aria-label="Backup details">
            <div className="fm-backup-card-head">
              <span className="fm-backup-card-title">Backup Details</span>
            </div>
            <div className="fm-destination-body">
              <div className="fm-backup-field fm-inline-action-field">
                <label htmlFor="destination">Backup Destination</label>
                <input id="destination" type="text" readOnly value={directory} title={directory} />
                <div className="fm-field-actions">
                  <button
                    type="button"
                    id="openFolder"
                    className="fm-icon-btn"
                    title="Open backup destination"
                    aria-label="Open backup destination"
                    disabled={!directory || busy || openingFolder}
                    onClick={handleOpenFolder}
                  >
                    <Folder size={15} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="fm-backup-field fm-inline-action-field">
                <label htmlFor="fileName">Backup File</label>
                <input id="fileName" type="text" readOnly value={fileName} title={fileName} />
                <div className="fm-field-actions">
                  <span
                    className={`fm-copy-hint${copyEnabled ? " is-ready" : ""}`}
                    title={copyHint}
                  >
                    <button
                      type="button"
                      id="copyName"
                      className="fm-icon-btn"
                      disabled={!copyEnabled}
                      title={copyHint}
                      aria-label={copyHint}
                      onClick={handleCopyFile}
                    >
                      {isCopyChecked ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                    </button>
                  </span>
                </div>
              </div>

              <div className="fm-backup-field">
                <label htmlFor="backupDateTime">Backup Date-Time</label>
                <input
                  id="backupDateTime"
                  type="text"
                  readOnly
                  value={formatDateTime(clock)}
                  title={formatDateTime(clock)}
                />
              </div>

              <div className="fm-backup-field">
                <label htmlFor="backupUser">Backup User</label>
                <input id="backupUser" type="text" readOnly value={user} title={user} />
              </div>
            </div>
          </section>

          <div className="fm-backup-split">
            <section className="fm-backup-card" aria-labelledby="historyTitle">
              <div className="fm-backup-card-head">
                <span className="fm-backup-card-title" id="historyTitle">Backup History</span>
                <button
                  type="button"
                  id="historyRefresh"
                  className="fm-icon-btn"
                  title="Refresh backup history"
                  aria-label="Refresh backup history"
                  disabled={busy || checking || (!isAllData && !code)}
                  onClick={handleHistoryRefresh}
                >
                  <RotateCw size={15} aria-hidden="true" />
                </button>
              </div>
              <div className="fm-history-list" role="region" aria-label="Backup history">
                <table className="fm-history-grid" aria-label="Backup History">
                  <colgroup>
                    <col style={{ width: "12%" }} />
                    <col style={{ width: "40%" }} />
                    <col style={{ width: "18%" }} />
                    <col style={{ width: "30%" }} />
                  </colgroup>
                  <thead>
                    <tr>
                      <th scope="col">No.</th>
                      <th scope="col">Date-Time</th>
                      <th scope="col">Drive</th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!records.length ? (
                      <tr>
                        <td colSpan={4} className="fm-history-empty">No backup history available.</td>
                      </tr>
                    ) : (
                      records.map((row, index) => {
                        const formattedDate = formatDateTime(row.backup_datetime || row.date_time);
                        const driveCol = row.drive === "SERVER" ? "Server" : row.drive ? row.drive + ":" : "";
                        return (
                          <tr key={row.id} title={`${row.destination_path} · ${row.file_name}`}>
                            <td title={String(index + 1)}>{index + 1}</td>
                            <td title={formattedDate}>{formattedDate}</td>
                            <td title={driveCol}>{driveCol}</td>
                            <td className={statusClassName(row.status)} title={row.status}>{row.status}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="fm-backup-card" aria-labelledby="messageTitle">
              <div className="fm-backup-card-head">
                <span className="fm-backup-card-title" id="messageTitle">Message</span>
              </div>
              <div id="messageList" className="fm-message-list" role="log" aria-live="polite">
                {logs.map((item, index) => (
                  <div key={index} className={`fm-message-line ${item.kind || "info"}`}>
                    {item.message}
                  </div>
                ))}
                <span ref={messageEnd} />
              </div>
            </section>
          </div>
        </div>

        {isAllData && (
          <div
            className="fm-backup-body"
            id="dataListPanel"
            role="tabpanel"
            aria-labelledby="dataTab"
            hidden={activeTab !== "data"}
          >
            <section className="fm-data-list-card" aria-label="Backup data list">
              <div className="fm-data-scroll">
                <table className="fm-data-grid">
                  <colgroup>
                    <col style={{ width: "9%" }} />
                    <col style={{ width: "66%" }} />
                    <col style={{ width: "25%" }} />
                  </colgroup>
                  <thead>
                    <tr>
                      <th scope="col">No.</th>
                      <th scope="col">Business Name</th>
                      <th scope="col">Financial Period</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dataList && dataList.map((item, index) => (
                      <tr key={item.book_code || `${item.business_name}-${item.financial_period}-${index}`}>
                        <td>{index + 1}</td>
                        <td>{item.business_name}</td>
                        <td>{item.financial_period}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            <div className="fm-data-list-note" id="dataCount" role="status">
              {dataList
                ? `Backup archive data list: ${status?.books_count ?? 0} Books · ${status?.periods_count ?? 0} Periods`
                : "All Backup is not done. Once done, this list shows all the book and financial-year details."}
            </div>
          </div>
        )}

        <footer className="fm-backup-footer">
          <button
            type="button"
            id="closeButton"
            className="fm-btn secondary"
            disabled={busy}
            onClick={onDismiss}
          >
            Close
          </button>
          <button
            type="submit"
            id="backupButton"
            className="fm-btn primary"
            hidden={isAllData && activeTab === "data"}
            disabled={!status?.ready || !drive || checking || busy || (!isAllData && !code)}
          >
            Backup
          </button>
        </footer>
      </form>
    </FileManagementShell>
  );
}
