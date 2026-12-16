import { useCallback, useEffect, useRef, useState } from "react";
import StimulsoftReportViewer from "../components/reports/StimulsoftReportViewer";
import StimulsoftReportDesigner from "../components/reports/StimulsoftReportDesigner";
import { getReportData, getReportSchema, getTemplate, listReports, saveReportTemplate } from "../services/reportApi";

const inputClass = "w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900";
const buttonClass = "rounded border border-slate-300 px-3 py-1.5 text-sm font-semibold disabled:opacity-50";

export default function ReportsPage() {
  const [reports, setReports] = useState([]);
  const [reportId, setReportId] = useState("");
  const [filters, setFilters] = useState({});
  const [view, setView] = useState(null);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState(null);
  const request = useRef(null);
  const adminKey = useRef(null);
  const report = reports.find((entry) => entry.report_id === reportId);

  useEffect(() => {
    const controller = new AbortController();
    listReports(controller.signal).then((items) => {
      setReports(items);
      setReportId(items[0]?.report_id ?? "");
    }).catch((error) => {
      if (!controller.signal.aborted) setMessage({ error: error.message });
    }).finally(() => {
      if (!controller.signal.aborted) setBusy(false);
    });
    return () => {
      controller.abort();
      request.current?.abort();
    };
  }, []);

  async function openReport(design) {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setMessage(null);
    try {
      const { signal } = controller;
      const [template, data] = await Promise.all([
        getTemplate(report.template_filename, signal),
        design ? getReportSchema(reportId, signal) : getReportData(reportId, filters, signal),
      ]);
      if (signal.aborted) return;
      setView({ template, data, design });
      if (!design && data.Records.length === 0) setMessage({ status: "No records matched these filters." });
    } catch (error) {
      if (!controller.signal.aborted) setMessage({ error: error.message });
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  const save = useCallback(async (template) => {
    try {
      const key = adminKey.current?.value;
      if (!key) throw new Error("Enter the report administrator key to save the template.");
      await saveReportTemplate(report.template_filename, template, key);
      setMessage({ status: "Template saved." });
    } catch (error) {
      setMessage({ error: error.message });
    }
  }, [report]);

  return (
    <section className="flex h-full min-h-[36rem] flex-col gap-3 bg-slate-100 p-4 text-slate-900">
      <h1 className="text-xl font-semibold">Report generator</h1>
      <form className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-3" onSubmit={(event) => {
        event.preventDefault();
        if (report && !busy) void openReport(false);
      }}>
        <label className="min-w-48 text-sm">
          Report
          <select className={inputClass} value={reportId} disabled={busy || !reports.length} onChange={(event) => {
            setReportId(event.target.value);
            setFilters({});
            setView(null);
            setMessage(null);
          }}>
            {!reports.length && <option value="">{busy ? "Loading reports…" : "No reports available"}</option>}
            {reports.map((entry) => <option key={entry.report_id} value={entry.report_id}>{entry.name}</option>)}
          </select>
        </label>
        {report?.available_filters.map(({ name, label, type, options }) => {
          const props = {
            className: inputClass,
            value: filters[name] ?? "",
            onChange: (event) => setFilters((current) => {
              const next = { ...current };
              if (event.target.value) next[name] = event.target.value;
              else delete next[name];
              return next;
            }),
          };
          return (
            <label key={name} className="text-sm">
              {label}
              {type === "select" ? <select {...props}><option value="">All</option>{options.map((option) => <option key={option}>{option}</option>)}</select>
                : <input {...props} type={type} maxLength={type === "text" ? 250 : undefined} />}
            </label>
          );
        })}
        <button className={`${buttonClass} bg-slate-900 text-white`} disabled={busy || !report}>Preview Report</button>
        <button type="button" className={buttonClass} disabled={busy || !report} onClick={() => {
          if (view?.design) { setView(null); setMessage(null); }
          else void openReport(true);
        }}>{view?.design ? "Close Designer" : "Edit Template (Designer)"}</button>
        {view?.design && (
          <label className="text-sm">Report administrator key
            <input className={inputClass} ref={adminKey} type="password" autoComplete="off" />
          </label>
        )}
      </form>
      {report && <p className="text-sm text-slate-600">{report.description}</p>}
      {busy && report && <p className="text-sm" role="status">Loading report…</p>}
      {message?.error && <p className="text-sm text-red-800" role="alert">{message.error}</p>}
      {message?.status && <p className="text-sm text-slate-700" role="status">{message.status}</p>}
      <div className="min-h-96 flex-1 overflow-hidden rounded-lg border border-slate-200 bg-white">
        {view?.design && <StimulsoftReportDesigner templateJson={view.template} reportData={view.data} onSave={save} />}
        {view && !view.design && <StimulsoftReportViewer templateJson={view.template} reportData={view.data} />}
        {!view && !busy && report && <p className="p-6 text-sm text-slate-600">Choose your report options and select Preview Report.</p>}
      </div>
    </section>
  );
}
