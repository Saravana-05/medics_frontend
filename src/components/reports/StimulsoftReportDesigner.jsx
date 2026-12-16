import { useCallback } from "react";
import StimulsoftFrame from "./StimulsoftFrame";

export default function StimulsoftReportDesigner({ templateJson, reportData, onSave }) {
  const mount = useCallback(({ Designer }, report) => {
    const options = new Designer.StiDesignerOptions();
    options.width = "100%";
    options.height = "100%";
    options.appearance.showSaveDialog = false;
    options.toolbar.showSaveButton = true;
    options.toolbar.showFileMenuSave = true;
    options.toolbar.showFileMenuNew = false;
    options.toolbar.showFileMenuOpen = false;
    options.toolbar.showFileMenuSaveAs = false;
    const designer = new Designer.StiDesigner(options, "ReportDesigner", false);
    designer.report = report;
    designer.onSaveReport = (args, done) => {
      args.preventDefault = true;
      args.async = true;
      Promise.resolve().then(() => {
        const template = JSON.parse(args.report.saveToJsonString());
        if (template.Dictionary) delete template.Dictionary.Databases;
        return onSave(template);
      }).finally(() => (done ?? args.callback)?.()).catch(console.error);
    };
    return designer;
  }, [onSave]);

  return <StimulsoftFrame title="Report template designer" templateJson={templateJson} reportData={reportData} designer mount={mount} />;
}
