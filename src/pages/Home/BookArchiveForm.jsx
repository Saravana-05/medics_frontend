import { useEffect, useState } from "react";
import {
  backupAllBooks, backupBook, getBackups, getBackupSettings, readActiveBook, restoreBook, restoreCreateBook,
} from "../../services/bookService";

const archiveTitles = {
  backup: "Backup Current Book",
  "backup-all": "Back-Up All Books",
  restore: "Restore Current Backup",
  "restore-create": "Restore Data by Creating Books",
};

export default function BookArchiveForm({ mode, onDismiss }) {
  const [drive, setDrive] = useState("");
  const [backups, setBackups] = useState(null);
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const active = readActiveBook();
  const create = mode === "restore-create";
  const title = archiveTitles[mode];

  useEffect(() => {
    const controller = new AbortController();
    getBackupSettings(controller.signal)
      .then(({ source_drive }) => setDrive((current) => current || source_drive))
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure.message);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!create || !/^[A-Z]$/.test(drive)) return;
    const controller = new AbortController();
    getBackups(drive, controller.signal).then(setBackups).catch((failure) => {
      if (!controller.signal.aborted) setError(failure.message);
    });
    return () => controller.abort();
  }, [create, drive]);

  async function submit(event) {
    event.preventDefault();
    if (busy || (create && !selected)) return;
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
      if (create) {
        const restored = await restoreCreateBook(selected);
        setMessage(restored.company_name + " (" + restored.book_code + ") is available in Open Books.");
      } else if (mode === "restore") {
        await restoreBook(active.book_code, drive);
        setMessage("Current book restored.");
      } else if (mode === "backup") {
        const backup = await backupBook(active.book_code, drive);
        setMessage("Backup saved to " + backup.backup_zip_path);
      } else {
        const result = await backupAllBooks(drive);
        setMessage(result.backups.length + " book backup(s) created.");
        if (result.failed.length) {
          setError(result.failed.map((item) => item.book_code + " — " + item.detail).join("\n"));
        }
      }
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4 p-6">
      <h1 className="text-xl font-bold">{title}</h1>
      <form onSubmit={submit} className="space-y-4" aria-busy={busy}>
        <label className="block text-sm font-semibold">
          Target drive
          <input className="mt-1 block w-20 rounded-md border px-3 py-2" value={drive}
            pattern="[A-Za-z]" maxLength={1} required disabled={busy}
            onChange={(event) => {
              setDrive(event.target.value.toUpperCase());
              setBackups(null);
              setSelected("");
              setError("");
              setMessage("");
            }} />
        </label>
        {create && (
          <label className="block text-sm font-semibold">
            Backup
            <select className="mt-1 block w-full rounded-md border px-3 py-2" value={selected}
              required disabled={busy || !backups?.length} onChange={(event) => setSelected(event.target.value)}>
              <option value="">{backups?.length ? "Select a backup" : "No backups available"}</option>
              {backups?.map((backup) => (
                <option key={backup.backup_zip_path} value={backup.backup_zip_path}>
                  {[backup.company_name, backup.financial_year, backup.backup_zip_path.split(/[\\/]/).at(-1)]
                    .filter(Boolean).join(" · ")}
                </option>
              ))}
            </select>
          </label>
        )}
        {message && <p role="status" className="break-words text-sm text-green-700">{message}</p>}
        {error && <p role="alert" className="whitespace-pre-line text-sm text-red-700">{error}</p>}
        <div className="flex gap-3">
          <button type="submit" disabled={busy || !drive || (create && !selected)}
            className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            {mode.startsWith("restore") ? "Restore" : "Back Up"}
          </button>
          <button type="button" disabled={busy} onClick={onDismiss} className="rounded-md border px-4 py-2 text-sm">
            Close
          </button>
        </div>
      </form>
    </section>
  );
}
