import { useCallback, useEffect, useRef, useState } from "react";
import ThreeModeIconButton from "./ThreeModeIconButton";
import {
  backupAllData,
  backupCurrentYearBook,
  checkBackupDownload,
  downloadBackup,
  formatDataStatus,
  getBackupDrives,
  getBackupHistory,
  getBackupStatus,
  openBackupFolder,
  readActiveBook,
  refreshBackupHistory,
} from "../../services/bookService";
import FileManagementShell from "./FileManagementShell";
import "./backupScreen.css";

function formatDateTime(value) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value ?? "");
  const pad = n => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function statusClassName(statusText) {
  if (statusText === "Last & Live") return "fm-status-text-live";
  if (statusText === "Overwritten") return "fm-status-text-overwritten";
  return "fm-status-text-no-information";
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
  const [overwritten, setOverwritten] = useState(null);
  const historyRows = overwritten && records[0]?.drive === overwritten.drive
    ? [records[0], overwritten, ...records.slice(1)]
    : records;
  const [logs, setLogs] = useState([{ message: "Select the Drive you want to take Backup.", kind: "info" }]);
  const [clock, setClock] = useState(() => new Date());
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [openingFolder, setOpeningFolder] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [availableZip, setAvailableZip] = useState("");
  const [activeTab, setActiveTab] = useState("process");
  const [dataList, setDataList] = useState(null);

  const screenSignal = useRef(null);
  const messageEnd = useRef(null);
  const processTabRef = useRef(null);
  const dataTabRef = useRef(null);

  const sourceDrive = status?.source_drive || drivesInfo.source_drive || "";
  const serverMode = drive === "SERVER";
  const suffix = serverMode ? "SERVER" : sourceDrive;
  const folderName = isAllData
    ? (suffix ? `AllBack${suffix}` : "")
    : (code && suffix ? `${code}${suffix}` : "");
  const fileName = isAllData
    ? (suffix ? `All${suffix}.zip` : "")
    : (folderName ? `${folderName}.zip` : "");
  const serverRoot = drivesInfo.drives.find(item => item.letter === "SERVER")?.root;
  const serverSeparator = serverRoot?.includes("\\") ? "\\" : "/";
  const directory = serverMode && serverRoot && folderName
    ? serverRoot.replace(/[\\/]+$/, "") + serverSeparator + folderName + serverSeparator
    : drive && folderName
    ? `${drive}:\\Trident\\Skiode\\Backup\\E-medix\\${folderName}\\`
    : "";
  const zipKey = directory && fileName ? directory + fileName : "";
  const driveMounted = drivesInfo.drives.some(item => item.letter === drive);
  const downloadEnabled = driveMounted && !busy && !checking && !downloading && Boolean(zipKey) && availableZip === zipKey;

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

      const prefix = initialSignal ? "" : `Checked ${formatDateTime(new Date()).split(" ")[1]} — `;
      addMessage(
        prefix + (statusPayload.message || statusPayload.status_text || formatDataStatus(defaultDrive, statusPayload.ready)),
        statusPayload.ready ? "success" : "error",
      );
    } catch (failure) {
      if (!signal?.aborted) {
        setStatus(prev => prev ? { ...prev, ready: false } : null);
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
    setOverwritten(null);
    setLogs([]);
    try {
      const [drivePayload, refreshed] = await Promise.all([
        getBackupDrives(screenSignal.current),
        refreshBackupHistory(scope, code),
      ]);
      setDrivesInfo({ source_drive: drivePayload?.source_drive || sourceDrive, drives: drivePayload?.drives ?? [] });
      setAvailableZip("");
      const nextRecords = refreshed?.records ?? [];
      setRecords(nextRecords);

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

  useEffect(() => {
    if (!zipKey || !driveMounted || checking || busy) return;
    const controller = new AbortController();
    checkBackupDownload(scope, code, drive, controller.signal).then(available => {
      if (!controller.signal.aborted) setAvailableZip(available ? zipKey : "");
    }).catch(error => {
      if (!controller.signal.aborted) {
        setAvailableZip("");
        addMessage(error.message, "error");
      }
    });
    return () => controller.abort();
  }, [scope, code, drive, driveMounted, zipKey, checking, busy, records, addMessage]);

  async function handleDownload() {
    if (!downloadEnabled) return;
    setDownloading(true);
    setLogs([]);
    try {
      await downloadBackup(scope, code, drive, fileName);
      addMessage("Download started for " + fileName, "success");
    } catch (failure) {
      if (failure.status === 404) setAvailableZip("");
      addMessage(failure.message, "error");
    } finally {
      setDownloading(false);
    }
  }

  async function handleBackup(event) {
    event.preventDefault();
    if (busy || checking || !status?.ready || !driveMounted || (!isAllData && !code)) return;
    setBusy(true);
    setLogs([{ message: "Backup in progress.", kind: "info" }]);
    try {
      const result = isAllData
        ? await backupAllData(drive, user)
        : await backupCurrentYearBook(code, drive, user);

      setAvailableZip(zipKey);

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
      setRecords(previous => [result.record, ...previous.filter(row => row.drive !== result.record.drive)]);
      setOverwritten(result.overwritten_record ?? null);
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


  return (
    <FileManagementShell
      title={title}
      subtitle={subtitle}
      headerAction={headerAction}
      onClose={onDismiss} closeDisabled={busy} closeId="closeButton"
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
                <label htmlFor="dataStatus">Software Location &amp; Data Status</label>
                <div className="fm-status-controls">
                  <input
                    id="dataStatus"
                    readOnly
                    aria-readonly="true"
                    aria-live="polite"
                    value={formatDataStatus(sourceDrive, status?.ready)}
                    className={status?.ready ? "fm-status-ready" : "fm-status-not-ready"}
                  />
                  <ThreeModeIconButton
                    id="refreshStatus"
                    family="refresh"
                    title="Refresh status and mounted drives"
                    ariaLabel="Refresh software and data status"
                    disabled={checking || busy}
                    onClick={handleStatusRefresh}
                  />
                </div>
              </div>
            </section>

            <section className="fm-backup-setup-block fm-drive-block">
              <div className="fm-backup-field">
                <label htmlFor="driveSelect">Backup Location</label>
                <select
                  id="driveSelect"
                  aria-label="Backup Location"
                  value={drive}
                  disabled={busy || checking || !drivesInfo.drives.length}
                  onChange={event => {
                    const nextDrive = event.target.value;
                    setOverwritten(null);
                    setDrive(nextDrive);
                    setLogs([]);
                    addMessage(`Drive ${nextDrive === "SERVER" ? "Server" : nextDrive + ":"} selected. Backup destination updated.`, "info");
                  }}
                >
                  {drive && !driveMounted && <option value={drive} disabled>{drive}:</option>}
                  {!drive && !drivesInfo.drives.length && <option value="">No drive</option>}
                  {drivesInfo.drives.map(item => (
                    <option key={item.letter} value={item.letter}>
                      {item.letter === "SERVER" ? "Server" : item.letter + ":"}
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
                  <ThreeModeIconButton
                    id="openFolder"
                    family="browse"
                    title="Open backup destination"
                    ariaLabel="Open backup destination"
                    disabled={!directory || busy || openingFolder}
                    onClick={handleOpenFolder}
                  />
                </div>
              </div>

              <div className="fm-backup-field fm-inline-action-field">
                <label htmlFor="fileName">Backup File</label>
                <input id="fileName" type="text" readOnly value={fileName} title={fileName} />
                <div className="fm-field-actions">
                  <ThreeModeIconButton
                    id="downloadName"
                    family="download"
                    disabled={!downloadEnabled}
                    onClick={handleDownload}
                  />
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
                <ThreeModeIconButton
                  id="historyRefresh"
                  family="refresh"
                  title="Refresh backup history"
                  ariaLabel="Refresh backup history"
                  disabled={busy || checking || (!isAllData && !code)}
                  onClick={handleHistoryRefresh}
                />
              </div>
              <div className="fm-history-list" role="region" aria-label="Backup history">
                <table className="fm-history-grid" aria-label="Backup History">
                  <colgroup>
                    <col style={{ width: "9%" }} />
                    <col style={{ width: "32%" }} />
                    <col style={{ width: "13%" }} />
                    <col style={{ width: "21%" }} />
                    <col style={{ width: "25%" }} />
                  </colgroup>
                  <thead>
                    <tr>
                      <th scope="col">No.</th>
                      <th scope="col">Date-Time</th>
                      <th scope="col">Drive</th>
                      <th scope="col">Last Data Dt</th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!historyRows.length ? (
                      <tr>
                        <td colSpan={5} className="fm-history-empty">No backup history available.</td>
                      </tr>
                    ) : (
                      historyRows.map((row, index) => {
                        const formattedDate = formatDateTime(row.backup_datetime || row.date_time);
                        const driveCol = row.drive === "SERVER" ? "Server" : row.drive ? row.drive + ":" : "";
                        return (
                          <tr key={row === overwritten ? "overwritten" : row.id} title={`${row.destination_path} · ${row.file_name}`}>
                            <td title={String(index + 1)}>{index + 1}</td>
                            <td title={formattedDate}>{formattedDate}</td>
                            <td title={driveCol}>{driveCol}</td>
                            <td>{row.last_data_dt || "—"}</td>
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
            type="submit"
            id="backupButton"
            className="fm-btn primary"
            hidden={isAllData && activeTab === "data"}
            disabled={!status?.ready || !driveMounted || checking || busy || (!isAllData && !code)}
          >
            Backup
          </button>
        </footer>
      </form>
    </FileManagementShell>
  );
}
