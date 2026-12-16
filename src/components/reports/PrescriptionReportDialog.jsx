import { useEffect, useRef, useState } from "react";
import { getTemplate } from "../../services/reportApi";
import { getSavedPrescription } from "../../services/clinicalWorkspace";
import StimulsoftReportViewer from "./StimulsoftReportViewer";

export default function PrescriptionReportDialog({ patientId, onClose }) {
  const dialog = useRef(null);
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = dialog.current;
    if (!element.open) element.showModal();
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([getTemplate("prescription.mrt", signal, { params: { version: Date.now() } }), getSavedPrescription(patientId, signal)]).then(([template, data]) => {
      if (!signal.aborted) setReport({ template, data });
    }).catch((failure) => {
      if (!controller.signal.aborted) setError(failure.message);
    });
    return () => controller.abort();
  }, [patientId]);

  return (
    <dialog ref={dialog} onCancel={(event) => { event.preventDefault(); onClose(); }}
      aria-labelledby="prescription-report-title" className="m-auto h-[90dvh] w-[min(96vw,72rem)] max-w-none overflow-hidden rounded-lg bg-white text-slate-900 backdrop:bg-slate-900/60">
      <div className="flex h-full flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 px-4 py-2">
          <h2 id="prescription-report-title" className="text-base font-semibold">Prescription preview</h2>
          <button type="button" onClick={onClose} className="rounded border border-slate-300 px-3 py-1 text-sm">Close</button>
        </header>
        {error && <p role="alert" className="p-4 text-red-800">{error}</p>}
        {!error && !report && <p role="status" className="p-4">Loading prescription…</p>}
        {report && <div className="min-h-0 flex-1"><StimulsoftReportViewer templateJson={report.template} reportData={report.data} /></div>}
      </div>
    </dialog>
  );
}
