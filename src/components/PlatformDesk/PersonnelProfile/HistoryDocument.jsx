import { useEffect, useRef, useState } from "react";
import { Eye, MoreHorizontal } from "lucide-react";
import { getPersonnelDocument, personnelDocumentPdf } from "../../../services/personnelDocumentService";
import { Action } from "./controls";

export default function HistoryDocument({ label, reference, file, filename, editing, disabled, onFile, onError }) {
  const input = useRef(null);
  const previewDialog = useRef(null);
  const [preview, setPreview] = useState(null);
  const previewName = file ? filename : reference?.filename;

  useEffect(() => {
    if (!preview) return;
    const dialog = previewDialog.current;
    dialog.showModal();
    return () => {
      dialog.close();
      URL.revokeObjectURL(preview.url);
    };
  }, [preview]);

  const showPreview = async () => {
    try {
      const blob = file ? await personnelDocumentPdf(file) : await getPersonnelDocument(reference);
      if (!blob) throw new Error("The document is unavailable in this browser.");
      if (!input.current?.isConnected) return;
      setPreview({ url: URL.createObjectURL(blob) });
    } catch (error) {
      onError(error.message || "Could not open the document.");
    }
  };

  return (
    <div className="grid gap-1 text-xs">
      <span className="font-medium text-slate-700">{label}</span>
      <div className="flex items-center gap-1">
        <input aria-label={label} value={previewName ?? ""} readOnly className="h-8 min-w-0 flex-1 rounded border border-slate-300 bg-slate-100 px-2" />
        <Action disabled={!editing || disabled} aria-label={`Attach ${label}`} onClick={() => input.current.click()}><MoreHorizontal size={15} /></Action>
        <Action disabled={!previewName || disabled} aria-label={`Preview ${label}`} onClick={showPreview}><Eye size={15} /></Action>
        <input type="file" ref={input} hidden accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={(event) => {
          const chosen = event.target.files[0];
          event.target.value = "";
          if (chosen) onFile(chosen);
        }} />
      </div>
      {preview && (
        <dialog ref={previewDialog} aria-label={`Preview ${previewName}`} onCancel={() => setPreview(null)}
          className="m-auto w-[min(95vw,58rem)] rounded bg-white p-3 shadow-xl backdrop:bg-slate-950/45">
          <header className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <strong>{previewName}</strong>
            <div className="flex items-center gap-3">
              <a className="text-teal-800 underline" href={preview.url} target="_blank" rel="noreferrer">Open in new tab</a>
              <Action onClick={() => setPreview(null)}>Close</Action>
            </div>
          </header>
          <iframe src={preview.url} title={previewName} className="h-[72dvh] w-full border border-slate-200" />
        </dialog>
      )}
    </div>
  );
}
