import { useEffect, useRef, useState } from "react";
import reportsScript from "stimulsoft-reports-js/Scripts/stimulsoft.reports.pack.js?url";
import viewerScript from "stimulsoft-reports-js/Scripts/stimulsoft.viewer.pack.js?url";
import designerScript from "stimulsoft-reports-js/Scripts/stimulsoft.designer.pack.js?url";
import blocklyScript from "stimulsoft-reports-js/Scripts/stimulsoft.blockly.editor.pack.js?url";

function loadScript(document, src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = new URL(src, window.location.href).href;
    script.onload = resolve;
    script.onerror = () => reject(new Error("Could not load the local Stimulsoft scripts."));
    document.head.append(script);
  });
}

export default function StimulsoftFrame({ title, templateJson, reportData, designer = false, mount }) {
  const host = useRef(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const frame = document.createElement("iframe");
    frame.title = title;
    frame.className = "block h-full w-full border-0";
    host.current.append(frame);
    let disposed = false;
    let control;
    const doc = frame.contentDocument;
    const policy = doc.createElement("meta");
    policy.httpEquiv = "Content-Security-Policy";
    policy.content = "connect-src 'none'; img-src 'self' data: blob:; font-src 'self' data: blob:; object-src 'none'";
    doc.head.append(policy);
    doc.body.style.cssText = "margin:0;height:100vh;overflow:hidden";
    const container = doc.createElement("div");
    container.style.height = "100%";
    doc.body.append(container);

    async function start() {
      const scripts = designer ? [reportsScript, viewerScript, designerScript, blocklyScript] : [reportsScript, viewerScript];
      for (const script of scripts) {
        await loadScript(doc, script);
        if (disposed) return;
      }
      const Stimulsoft = frame.contentWindow.Stimulsoft;
      const license = import.meta.env.VITE_STIMULSOFT_LICENSE_KEY;
      if (license) Stimulsoft.Base.StiLicense.key = license;
      const report = new Stimulsoft.Report.StiReport();
      report.load(JSON.stringify(templateJson));
      const dataSet = new Stimulsoft.System.Data.DataSet("ReportData");
      dataSet.readJson(JSON.stringify(reportData));
      report.dictionary.databases.clear();
      report.regData("ReportData", "ReportData", dataSet);
      if (designer) report.dictionary.synchronize();
      control = mount(Stimulsoft, report);
      control.renderHtml(container);
      setError("");
    }

    start().catch((failure) => {
      if (!disposed) setError(failure.message || "Stimulsoft could not open the report.");
    });

    return () => {
      disposed = true;
      try {
        control?.dispose?.();
      } finally {
        frame.remove();
      }
    };
  }, [title, templateJson, reportData, designer, mount]);

  return (
    <div className="relative h-full min-h-0">
      {error && <p className="absolute inset-x-0 top-0 z-10 bg-red-50 p-3 text-red-800" role="alert">{error}</p>}
      <div className="h-full" ref={host} />
    </div>
  );
}
