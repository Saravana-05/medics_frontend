import { useEffect, useState } from "react";
import {
  backupAllBooks, backupBook, getBackups, getBackupSettings, inspectBackup, readActiveBook, restoreAllBooks, restoreBook, restoreCreateBook,
} from "../../services/bookService";
import BookYearPicker from "./BookYearPicker";

const archiveTitles = {
  backup: "Backup Current Book",
  "backup-all": "Back-Up All Books",
  restore: "Restore Current Backup",
  "restore-create": "Restore Data by Creating Books",
};

export default function BookArchiveForm({ mode, onDismiss }) {
  const [drive, setDrive] = useState("");
  const [sourceDrive, setSourceDrive] = useState("");
  const [backupMode, setBackupMode] = useState("all");
  const [browsed, setBrowsed] = useState(null);
  const [backups, setBackups] = useState(null);
  const [selectedArchive, setSelectedArchive] = useState("");
  const [selectedBook, setSelectedBook] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const active = readActiveBook();
  const create = mode === "restore-create";
  const title = archiveTitles[mode];
  const fromAllBackup = create && backupMode === "all";
  const canRestore = fromAllBackup ? Boolean(browsed || selectedArchive) : Boolean(selectedBook);
  const archives = [...new Set(backups?.map((backup) => backup.backup_zip_path))];
  const books = browsed?.books ?? backups;
  const archiveLabel = mode === "backup-all" ? "All" : active?.book_code;
  const archiveName = archiveLabel && sourceDrive ? archiveLabel + sourceDrive : "";
  const archiveFolder = mode === "backup-all" ? "AllBack" + sourceDrive : archiveName;
  const directPath = /^[A-Z]$/.test(drive) && archiveName
    ? drive + ":\\Trident\\Skiode\\Backup\\E-medix\\" + archiveFolder + "\\" + archiveName + ".zip"
    : "";
  const previewPath = create ? browsed?.filename || selectedBook?.backup_zip_path || selectedArchive : directPath;
  const restoring = mode.startsWith("restore");

  function clearSelection() {
    setBrowsed(null);
    setBackups(null);
    setSelectedArchive("");
    setSelectedBook(null);
    setError("");
    setMessage("");
  }

  useEffect(() => {
    const controller = new AbortController();
    getBackupSettings(controller.signal)
      .then(({ source_drive }) => {
        setSourceDrive(source_drive);
        setDrive((current) => current || source_drive);
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure.message);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!create || browsed || !/^[A-Z]$/.test(drive)) return;
    const controller = new AbortController();
    getBackups(drive, backupMode, controller.signal).then((items) => {
      if (!controller.signal.aborted) setBackups(items);
    }).catch((failure) => {
      if (!controller.signal.aborted) setError(failure.message);
    });
    return () => controller.abort();
  }, [create, drive, backupMode, browsed]);

  async function browseZip(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const inspected = await inspectBackup(file);
      clearSelection();
      setBrowsed(inspected);
      setBackupMode(inspected.mode);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (busy || (create && !canRestore)) return;
    if ((mode === "restore" || mode === "backup") && !active) {
      setError("Open the book first.");
      return;
    }
    if (mode === "restore" && !window.confirm(
      "Overwrite the open book for " + active.company_name + " with this backup? Changes made since the backup will be lost."
    )) return;

    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (fromAllBackup) {
        const result = await restoreAllBooks({ backupZipPath: selectedArchive, tempToken: browsed?.temp_token });
        if (browsed) clearSelection();
        if (result.restored.length) {
          setMessage("Restored " + result.restored.length + " book(s). They are available in Open Books.");
        }
        if (result.failed.length) {
          setError(result.failed.map(({ book_code, reason }) => book_code + ": " + reason).join("\n"));
        }
      } else if (create) {
        const selection = {
          mode: browsed?.mode ?? selectedBook.mode,
          backupZipPath: selectedBook.backup_zip_path,
          bookCode: selectedBook.book_code,
          tempToken: browsed?.temp_token,
        };
        let restored;
        try {
          restored = await restoreCreateBook(selection);
        } catch (failure) {
          if (failure.conflictType !== "overwrite_required") throw failure;
          if (!window.confirm(
            "Overwrite " + selectedBook.company_name + " (" + selectedBook.financial_year + ", "
            + selectedBook.book_code + ")? Changes made since the backup will be lost."
          )) return;
          restored = await restoreCreateBook({ ...selection, confirmOverwrite: true });
        }
        if (browsed) clearSelection();
        setMessage(restored.company_name + " (" + restored.book_code + ") is available in Open Books.");
      } else if (mode === "restore") {
        await restoreBook(active.book_code, drive);
        setMessage("Current book restored.");
      } else if (mode === "backup") {
        const backup = await backupBook(active.book_code, drive);
        setMessage("Backup saved to " + backup.backup_zip_path);
      } else {
        const result = await backupAllBooks(drive);
        setMessage("Backup saved to " + result.backup_zip_path);
      }
    } catch (failure) {
      if (browsed) clearSelection();
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4 bg-white p-6">
      <h1 className="text-xl font-bold">{title}</h1>
      <form onSubmit={submit} className="space-y-4" aria-busy={busy}>
        {create && (
          <fieldset className="flex flex-wrap gap-4 text-sm" disabled={busy}>
            <legend className="mb-2 font-semibold">Backup source</legend>
            {[["all", "From All Backup"], ["local", "From Local Backup"]].map(([value, label]) => (
              <label key={value} className="inline-flex items-center gap-2">
                <input type="radio" name="backup-source" value={value} checked={backupMode === value}
                  onChange={() => {
                    clearSelection();
                    setBackupMode(value);
                  }} />
                {label}
              </label>
            ))}
          </fieldset>
        )}
        {create && (
          <div className="flex flex-wrap items-center gap-3">
            <label className="cursor-pointer rounded-md border px-3 py-2 text-sm font-semibold focus-within:ring-2 focus-within:ring-blue-500">
              Browse ZIP
              <input className="sr-only" type="file" accept=".zip" disabled={busy} onChange={browseZip} />
            </label>
            {browsed && (
              <button type="button" className="text-sm font-semibold text-blue-700 hover:underline"
                disabled={busy} onClick={clearSelection}>Use drive backups</button>
            )}
          </div>
        )}
        <label className="block text-sm font-semibold">
          Target drive
          <input className="mt-1 block w-20 rounded-md border px-3 py-2" value={drive}
            pattern="[A-Za-z]" maxLength={1} required={!browsed} disabled={busy || Boolean(browsed)}
            onChange={(event) => {
              setDrive(event.target.value.toUpperCase());
              clearSelection();
            }} />
        </label>
        {mode === "backup-all" && (
          <p className="text-sm text-slate-600">All books and Profile.db will be saved in one ZIP.</p>
        )}
        {!create && previewPath && (
          <p className="break-all text-sm text-slate-600">
            <strong>{restoring ? "Source ZIP" : "Target ZIP"}</strong>
            <span className="block font-mono text-xs">{previewPath}</span>
          </p>
        )}
        {mode === "restore" && <p className="text-sm text-slate-600">Restoring overwrites the current book database.</p>}
        {fromAllBackup && !browsed && (
          <label className="block text-sm font-semibold">
            All Backup ZIP
            <select className="mt-1 block w-full rounded-md border px-3 py-2" value={selectedArchive}
              required disabled={busy || !archives.length} onChange={(event) => {
                setSelectedArchive(event.target.value);
                setSelectedBook(null);
                setMessage("");
              }}>
              <option value="">{archives.length ? "Select an All Backup ZIP" : "No All Backup ZIPs available"}</option>
              {archives.map((archive) => <option key={archive} value={archive}>{archive.split(/[\\/]/).slice(-2).join("\\")}</option>)}
            </select>
          </label>
        )}
        {create && !fromAllBackup && (
          <BookYearPicker books={books} selectedBook={selectedBook} disabled={busy}
            onSelect={(book) => {
              setSelectedBook(book);
              setMessage("");
              setError("");
            }} />
        )}
        {create && previewPath && (
          <p className="break-all text-sm text-slate-600">
            <strong>Source ZIP</strong>
            <span className="block font-mono text-xs">{previewPath}</span>
          </p>
        )}
        {message && <p role="status" className="break-words text-sm text-green-700">{message}</p>}
        {error && <p role="alert" className="whitespace-pre-line text-sm text-red-700">{error}</p>}
        <div className="flex gap-3">
          <button type="submit" disabled={busy || (!browsed && !drive) || (create && !canRestore)}
            className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            {fromAllBackup ? "Restore All Books" : restoring ? "Restore" : "Back Up"}
          </button>
          <button type="button" disabled={busy} onClick={onDismiss} className="rounded-md border px-4 py-2 text-sm">
            Close
          </button>
        </div>
      </form>
    </section>
  );
}
