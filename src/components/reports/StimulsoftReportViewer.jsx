import StimulsoftFrame from "./StimulsoftFrame";

function mountViewer({ Viewer }, report) {
  const options = new Viewer.StiViewerOptions();
  options.width = "100%";
  options.height = "100%";
  options.appearance.scrollbarsMode = true;
  options.toolbar.showPrintButton = true;
  options.toolbar.showSaveButton = true;
  options.toolbar.showOpenButton = false;
  options.toolbar.showSendEmailButton = false;
  for (const format of ["Pdf", "Excel", "Word", "Html", "Text"]) options.exports[`showExportTo${format}`] = true;
  const viewer = new Viewer.StiViewer(options, "ReportViewer", false);
  viewer.report = report;
  return viewer;
}

export default function StimulsoftReportViewer({ templateJson, reportData }) {
  return <StimulsoftFrame title="Report preview" templateJson={templateJson} reportData={reportData} mount={mountViewer} />;
}
