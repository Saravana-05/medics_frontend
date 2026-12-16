import { lazy, Suspense, useState, useRef, useLayoutEffect, useEffect } from "react";
import { ChevronLeft, ChevronRight, ListFilter } from "lucide-react";
import AppBar from "../components/AppBar/AppBar";
import PatientInfoBar from "./OPDeskScreen/PatientInfoBarSection/PatientInfoBar";
import LeftSidebar from "./OPDeskScreen/LeftSidebar";
import RightSidebar from "./OPDeskScreen/RightSidebar";
import PrescriptionTabs from "./OPDeskScreen/PrescriptionTabs";
import PrescriptionEntryTab, { ModernToolbar } from "./OPDeskScreen/PrescriptionEntryTab";
import PrescriptionSidePanel from "./OPDeskScreen/PrescriptionSidePanel";
import { TAB_CONFIGS } from "../config/tabConfig";
import { getDeskPatients, getDropdowns, removeDeskPatient, saveDeskPatient } from "../services/clinicalWorkspace";
import "./OPDeskScreen/responsive.css";
import PreviousVisitsTable from "./OPDeskScreen/PreviousVisitsTable";
import Divider from "@mui/material/Divider";
import { transitionPatient } from "./OPDeskScreen/patientWorkflow";
import medicines from "../data/medicines.json";

const PrescriptionReportDialog = lazy(() => import("../components/reports/PrescriptionReportDialog"));

// IP Time-line's Medic column: the doctor assigned to the OP Desk, shown alongside
// whoever is actually logged in when that's someone other than the doctor (e.g. a
// nurse entering notes on the doctor's behalf).

const VISIT_FINANCIAL_PERIODS = ["2020-21", "2021-22", "2022-23", "2023-24", "2024-25", "2025-26", "2026-27"];
const DEFAULT_VISIT_PERIODS = VISIT_FINANCIAL_PERIODS.slice(-2);

const CARE_PLAN_HIDDEN_COLUMN_DEFAULTS = {
  name: false,
  schStatus: false,
  linkedStatus: false,
  activityResult: false,
  messageDoctor: false,
  messagePatient: false,
  messageAttendant: false,
};

// Sits where Clear/Paste/Preview/Save/Print normally do — Care-Plan has too many
// columns to show all at once, so this replaces the toolbar with a Show/Hide
// Columns control instead, same pattern Previous Information uses.
function ColumnFilterButton({ columns, visible, onToggle, color }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button onClick={() => setOpen(v => !v)} className="flex items-center gap-1.5 px-3 text-[0.7rem] font-normal transition-all"
        style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", color: "var(--color-text-base)", height: "26px", boxSizing: "border-box" }} title="Show/Hide Columns">
        <ListFilter size={13} /> Filter
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 w-44 rounded-lg shadow-xl z-50 animate-fade-in"
          style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)" }}
          onMouseLeave={() => setOpen(false)}>
          <div className="p-2 border-b" style={{ borderColor: "var(--color-border)" }}>
            <span className="text-xs font-semibold">Show/Hide Columns</span>
          </div>
          <div className="p-2 space-y-1">
            {columns.map(col => (
              <label key={col.key} className="flex items-center gap-2 cursor-pointer text-[0.7rem] py-0.5 hover:bg-surface-alt px-1 rounded transition-all">
                <input type="checkbox" checked={visible[col.key] !== false}
                  onChange={() => onToggle(col.key)} className="w-3.5 h-3.5 rounded" style={{ accentColor: color }} />
                <span style={{ color: "var(--color-text-base)" }}>{col.label}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function OPDeskScreen({ user, onLogout }) {
  const [patients, setPatients] = useState([]);
  const [lookupData, setLookupData] = useState([]);
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  const requestInFlight = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    Promise.all([getDeskPatients(controller.signal), getDropdowns(controller.signal)])
      .then(([records, lists]) => {
        if (!controller.signal.aborted) {
          setPatients(records);
          setLookupData(lists.items);
        }
      }).catch(error => { if (!controller.signal.aborted) setFailure(error.message); });
    return () => controller.abort();
  }, []);

  const options = category => lookupData.filter(item => item.category === category).map(item => item.value);
  const configuredMedicines = options("Desk_Drug");
  const medicineList = configuredMedicines.length ? configuredMedicines : medicines;
  const drugOptions = (category, field) => {
    const configured = options(category);
    return configured.length ? configured : TAB_CONFIGS.drugs.fieldOptions[field];
  };
  const labTestList = options("Desk_Lab_Test");
  const serviceList = options("Desk_Service");
  const ipSubjectList = options("Desk_IP_Subject");
  const medConditionList = options("Desk_Condition");
  const tabConfigs = {
    ...TAB_CONFIGS,
    drugs: { ...TAB_CONFIGS.drugs, fieldOptions: {
      ...TAB_CONFIGS.drugs.fieldOptions, period: drugOptions("Desk_Drug_Period", "period"), when: drugOptions("Desk_Drug_When", "when"),
      detail: drugOptions("Desk_Remarks", "detail"),
    } },
    lab: { ...TAB_CONFIGS.lab, fieldOptions: { detail: options("Desk_Remarks") } },
    services: { ...TAB_CONFIGS.services, fieldOptions: { detail: options("Desk_Remarks") } },
    iptime: { ...TAB_CONFIGS.iptime, fieldOptions: {
      ...TAB_CONFIGS.iptime.fieldOptions, notes: options("Desk_Remarks"),
      entryType: options("Desk_IP_Entry_Type"),
    } },
  };
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [activeTab, setActiveTab] = useState("drugs");
  const [leftPanel, setLeftPanel] = useState(null);
  const [patientDropdownOpen, setPatientDropdownOpen] = useState(false);
  const [rightPanel, setRightPanel] = useState(null);
  const [highlightedTab, setHighlightedTab] = useState(null);
  const [leftHighlightedTab, setLeftHighlightedTab] = useState(null);
  const [isRightPanelExpanded, setIsRightPanelExpanded] = useState(false);
  const [isTabletView, setIsTabletView] = useState(window.innerWidth < 1024);
  const [drugs, setDrugs] = useState([]);
  const [prescriptionReport, setPrescriptionReport] = useState(null);
  const [labs, setLabs] = useState([]);
  const [labShowReport, setLabShowReport] = useState(false);
  const [services, setServices] = useState([]);
  const [ipEntries, setIpEntries] = useState([]);
  const [carePlanItems, setCarePlanItems] = useState([]);
  // Care-Plan's Show/Hide Columns state — lives here (not inside PrescriptionEntryTab)
  // since its toggle button sits in this toolbar row, not inside the grid itself.
  const [carePlanVisibleCols, setCarePlanVisibleCols] = useState(CARE_PLAN_HIDDEN_COLUMN_DEFAULTS);
  const [saveMessage, setSaveMessage] = useState(null); // { text, key } — key forces the toast to re-fire even on repeat text
  const [visitPeriods, setVisitPeriods] = useState(DEFAULT_VISIT_PERIODS);

  // Building a new Drug/Lab Group reuses the main grid's own add-row instead of
  // a separate widget: starting a draft swaps that tab's grid to a blank capture
  // list (groupDraftItems) so items added while drafting never mix with the
  // patient's real prescription; Save/Cancel hands back to the real drugs/labs.
  const [groupDraft, setGroupDraft] = useState(null); // null | { tabKey, title }
  const [groupDraftItems, setGroupDraftItems] = useState([]);

  // Page-level shortcuts use Alt plus the underlined letter/number.
  // Never intercept shortcuts while the user is typing or choosing a value.
  useEffect(() => {
    const handlePageShortcut = event => {
      if (event.shiftKey || event.ctrlKey || event.metaKey || event.repeat) return;

      const target = event.target;
      if (target instanceof Element && target.closest("input, textarea, select, [contenteditable='true']")) return;

      const shortcut = String(event.key || "").toLowerCase();
      if (!/^[a-z0-9]$/.test(shortcut)) return;
      const directShortcuts = new Set(["d", "k"]);
      if (!event.altKey && !directShortcuts.has(shortcut)) return;

      // A modal rendered via a portal is appended after the main app root, so
      // when both a background control and a modal's control share the same
      // shortcut, the LAST match in DOM order is the one actually on screen.
      const matches = document.querySelectorAll(`[data-page-shortcut="${shortcut}"]`);
      const control = matches[matches.length - 1];
      if (!(control instanceof HTMLElement)) return;

      event.preventDefault();
      event.stopPropagation();
      control.click();
      control.focus({ preventScroll: true });
    };

    window.addEventListener("keydown", handlePageShortcut);
    return () => window.removeEventListener("keydown", handlePageShortcut);
  }, []);

  // Check window resize for tablet view
  useEffect(() => {
    const handleResize = () => {
      setIsTabletView(window.innerWidth < 1024);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const selectPatient = (p) => {
    if (requestInFlight.current) return;
    const resolvedPatient = p
      ? patients.find(patient => patient.id === (p.id || p.patientId))
        || (p.patientId ? patients.find(patient => patient.id === p.patientId) : null)
        || p
      : null;
    setSelectedPatient(resolvedPatient);
    const record = resolvedPatient?.consultation;
    setDrugs(record?.drugs || []);
    setLabs(record?.labs || []);
    setServices(record?.services || []);
    setIpEntries(record?.ipEntries || []);
    setCarePlanItems(record?.carePlanItems || []);
    setLabShowReport(false);
    setVisitPeriods(DEFAULT_VISIT_PERIODS);
  };

  function handleSave(text) {
    setSaveMessage({ text, key: Date.now() });
  }

  async function commit(action, onSuccess) {
    if (requestInFlight.current) return false;
    requestInFlight.current = true;
    setBusy(true);
    setFailure("");
    try {
      onSuccess(await action());
      return true;
    } catch (error) {
      setFailure(error.message);
      return false;
    } finally {
      requestInFlight.current = false;
      setBusy(false);
    }
  }

  function applySaved(record) {
    setPatients(previous => previous.some(patient => patient.id === record.id)
      ? previous.map(patient => patient.id === record.id ? record : patient)
      : [record, ...previous]);
    setSelectedPatient(record);
  }

  const addPatient = newPatient => commit(
    () => saveDeskPatient({
      ...newPatient, patientId: newPatient.id, listType: "registered", listSection: "registered",
      status: "Registered", appointmentStatus: "registered", complaint: newPatient.chiefComplaint || "",
    }, undefined, true),
    record => {
      applySaved(record);
      setDrugs([]); setLabs([]); setServices([]); setIpEntries([]); setCarePlanItems([]);
      setLabShowReport(false);
    }
  );

  function handleProfileUpdate(changes) {
    if (!selectedPatient) return;
    return commit(() => saveDeskPatient({ ...selectedPatient, ...changes }), applySaved);
  }

  function updatePatientStatus(action) {
    const result = transitionPatient(selectedPatient, action);
    if (result.error) { setFailure(result.error); return; }
    const consultation = { drugs, labs, services, ipEntries, carePlanItems };
    if (action === "finalise") {
      const now = new Date();
      result.patient.previousVisits = [...(selectedPatient.previousVisits ?? []), {
        sl: crypto.randomUUID(),
        entryDt: now.toLocaleDateString("en-GB") + " " + now.toLocaleTimeString("en-GB"),
        docModule: "OP",
        by: user?.name || "",
        complaint: selectedPatient.chiefComplaint || "",
        prescription: consultation,
      }];
    }
    return commit(() => saveDeskPatient(result.patient, consultation, false, user?.name), record => {
      applySaved(record);
      handleSave(action === "park" ? "Patient parked and work saved." : "Consultation finalised and saved.");
    });
  }

  function handleSaveActiveTab() {
    if (!selectedPatient) { setFailure("Select a patient first."); return; }
    const field = { drugs: "drugs", lab: "labs", services: "services", iptime: "ipEntries", carePlan: "carePlanItems" }[activeTab];
    return commit(() => saveDeskPatient(selectedPatient, { [field]: activeItems }, false, user?.name), record => {
      applySaved(record);
      handleSave("Consultation saved.");
    });
  }

  function deletePatient() {
    if (!selectedPatient || !window.confirm("Delete the selected patient and their Doctor’s Desk consultation?")) return;
    const id = selectedPatient.id;
    commit(() => removeDeskPatient(id), () => {
      setPatients(previous => previous.filter(patient => patient.id !== id));
      setSelectedPatient(null);
      setDrugs([]); setLabs([]); setServices([]); setIpEntries([]); setCarePlanItems([]);
    });
  }

  // Loads a Drug/Lab Group's items into that tab's grid, adding to whatever's
  // already there — same computeRowDisplay/enrichItem logic the add-row itself
  // uses, just applied to every item in the group at once. Appending (not
  // replacing) is what lets several groups be applied one after another and
  // have all of their items listed together instead of only the last one.
  // Clicking an already-applied group again (revert=true) removes exactly the
  // items that group added, tracked via each item's groupId.
  const applyGroup = (entry, revert = false) => {
    const config = tabConfigs[activeTab];
    const setItems = { drugs: setDrugs, lab: setLabs }[activeTab];
    if (!config || !setItems) return;
    if (revert) {
      setItems(prev => prev.filter(it => it.groupId !== entry.id));
      return;
    }
    const draftBase = activeTab === "drugs"
      ? { days: String(entry.days || 1), intake: "1", period: "OD", when: "After Food", detail: "—" }
      : { detail: "—" };
    const newItems = (entry.medicines || []).map(name => {
      const draft = { name, ...draftBase };
      const extra = config.enrichItem ? config.enrichItem(draft) : {};
      return { id: Date.now() + Math.random(), groupId: entry.id, ...draft, ...extra, display: config.computeRowDisplay(draft) };
    });
    setItems(prev => [...prev, ...newItems]);
  };

  // New Drug/Lab Group, step 2 (title already confirmed in the side panel):
  // swap the active tab's grid to a blank capture list so items added via the
  // normal add-row go into the group draft, not the patient's real prescription.
  const startGroupDraft = title => { setGroupDraft({ tabKey: activeTab, title }); setGroupDraftItems([]); };
  // Discards whatever was captured — the real drugs/labs items underneath were
  // never touched, so this just switches the grid back to showing them.
  const cancelGroupDraft = () => { setGroupDraft(null); setGroupDraftItems([]); };
  // The side panel has already saved the group entry itself by this point —
  // this just clears the capture state so the grid reverts to real items.
  const finishGroupDraft = () => { setGroupDraft(null); setGroupDraftItems([]); };

  const allVisits = selectedPatient?.previousVisits ?? [];
  const visits = allVisits.filter(visit => {
    const [day, month, year] = String(visit.entryDt || "").split(" ")[0].split("/").map(Number);
    if (!day || !month || !year) return false;
    const financialStartYear = month >= 4 ? year : year - 1;
    const period = `${financialStartYear}-${String(financialStartYear + 1).slice(-2)}`;
    return visitPeriods.includes(period);
  });
  const tabCount = { drugs: drugs.length, lab: labs.length, services: services.length, iptime: ipEntries.length, carePlan: carePlanItems.length };

  const toggleRightPanel = () => {
    setIsRightPanelExpanded(!isRightPanelExpanded);
  };

  const updateLabReportField = (id, field, value) => {
    setLabs(prev => prev.map(l => l.id === id ? { ...l, [field]: value } : l));
  };

  const activeConfig = tabConfigs[activeTab];
  const activeEntryTabRef = useRef(null);
  const activeItems = { drugs, lab: labs, services, iptime: ipEntries, carePlan: carePlanItems }[activeTab];

  // IP Time-line's Medic auto-populates from the session, not manual entry:
  // the logged-in doctor shows alone, but a non-doctor (e.g. a nurse covering
  // for the doctor) shows combined with the assigned doctor's name.
  const currentMedicName = user?.name || "";
  const canPreviewPrescription = Boolean(selectedPatient && drugs.length && !groupDraft);
  function showPrescription() {
    if (!canPreviewPrescription) return;
    if (JSON.stringify(drugs) !== JSON.stringify(selectedPatient.consultation?.drugs)) {
      setFailure("Save the prescription before opening the report.");
      return;
    }
    setFailure("");
    setPrescriptionReport(selectedPatient.id);
  }

  // Pixel-locks the left panel's RIGHT edge to the First Observation card's
  // right edge, measured at runtime (a hand-computed CSS formula can't track
  // a flex-based, remainder-sized layout across viewports). Middle/right
  // panels stay on their static widths — only the left panel is dynamic here.
  const firstObservationCardRef = useRef(null);
  const leftPanelRef = useRef(null);
  // Top edge of the Prescription Tabs row — the Appointments patient dropdown
  // measures this so its open popup's height stops exactly there instead of
  // overlapping the tabs below.
  const prescriptionTabsRowRef = useRef(null);

  useLayoutEffect(() => {
    const syncLeftPanelAlignment = () => {
      const leftPanel = leftPanelRef.current;
      const cardEl = firstObservationCardRef.current;
      if (!leftPanel || !cardEl || window.innerWidth < 1024) {
        leftPanel?.style.removeProperty("width");
        return;
      }
      const leftX = leftPanel.getBoundingClientRect().left;
      const targetRight = cardEl.getBoundingClientRect().right;
      leftPanel.style.width = `${targetRight - leftX}px`;
    };

    syncLeftPanelAlignment();
    window.addEventListener("resize", syncLeftPanelAlignment);
    const t = setTimeout(syncLeftPanelAlignment, 100);

    return () => {
      window.removeEventListener("resize", syncLeftPanelAlignment);
      clearTimeout(t);
    };
  }, [activeTab, activeConfig?.sidePanel, isTabletView, selectedPatient, isRightPanelExpanded]);

  return (
    <div className="doctor-desk h-screen flex flex-col overflow-hidden" style={{ background: "var(--color-surface-alt)", fontFamily: "var(--font-body)" }}>

      {/* ── Fixed App Bar ── */}
      <div className="flex-shrink-0">
        <AppBar
          user={user}
          onLogout={onLogout}
          savedMessage={saveMessage}
          onOPListClick={selectPatient}
          patients={patients}
          screenType="opdesk"
        />
      </div>

      {failure && <p role="alert" className="px-3 py-2 text-red-800">{failure}</p>}
      <div className="flex flex-wrap gap-2 px-3 py-1">
        <button type="button" disabled={busy || !selectedPatient} className="rounded border px-3 py-2 disabled:opacity-50"
          onClick={() => selectPatient(patients.find(patient => patient.id === selectedPatient?.id))}>Reset unsaved changes</button>
        <button type="button" disabled={busy || !selectedPatient} className="rounded border px-3 py-2 text-red-800 disabled:opacity-50"
          onClick={deletePatient}>Delete selected patient</button>
      </div>

      {/* ── Second Row: LeftSidebar + PatientInfoBar + RightSidebar ── */}
      {/* On tablet/mobile this row is capped at 50% of viewport height and scrolls
          internally, so the main workspace below always keeps usable space. */}
      <div className="desk-patient-row flex-shrink-0 flex items-stretch gap-[5px] max-h-screen overflow-y-auto md:max-h-none lg:h-[240px] lg:min-h-[240px] lg:max-h-[240px] lg:overflow-visible">
        <div className="flex-shrink-0 flex mb-[8px]">
          <LeftSidebar
            activePanel={leftPanel}
            onPanelChange={panel => {
              if (panel === "patientFamily") setPatientDropdownOpen(false);
              setLeftPanel(panel);
            }}
            patient={selectedPatient}
            onUpdatePatient={handleProfileUpdate}
            onHoverChange={setLeftHighlightedTab}
            visitPeriods={visitPeriods}
            previousVisits={allVisits}
            onVisitPeriodsRun={setVisitPeriods}
          />
        </div>

        <div className="flex-1 flex">
          <PatientInfoBar
            patientDropdownOpen={patientDropdownOpen}
            onPatientDropdownOpenChange={setPatientDropdownOpen}
            services={services}
            referralDoctors={options("Desk_Referral_Doctor")}
            onPatientDetailsChange={handleProfileUpdate}
            drugs={drugs}
            patients={patients}
            selectedPatient={selectedPatient}
            onSelectPatient={selectPatient}
            onAddPatient={addPatient}
            onPark={() => updatePatientStatus("park")}
            onFinalize={() => updatePatientStatus("finalise")}
            highlightedTab={highlightedTab}
            leftHighlightedTab={leftHighlightedTab}
            tabsRowRef={prescriptionTabsRowRef}
            firstObservationCardRef={firstObservationCardRef}
            activeTab={activeTab}
          />
        </div>

        <div className="flex-shrink-0 flex mb-[8px]">
          <RightSidebar patients={patients} onDismissEmergency={id => {
            const patient = patients.find(row => row.id === id);
            if (patient) commit(() => saveDeskPatient({ ...patient, emergencyDismissed: true }), record => {
              setPatients(previous => previous.map(row => row.id === id ? record : row));
              setSelectedPatient(previous => previous?.id === id ? record : previous);
            });
          }} onSelectPatient={selectPatient} activePanel={rightPanel} onPanelChange={setRightPanel} onHoverChange={setHighlightedTab}/>
        </div>
      </div>
      <Divider sx={{ backgroundColor: "#0a4a6e", height: 2 }} />
      {prescriptionReport && (
        <Suspense fallback={null}>
          <PrescriptionReportDialog patientId={prescriptionReport} onClose={() => setPrescriptionReport(null)} />
        </Suspense>
      )}
      {/* ── Main workspace with responsive split ── */}
      <div className="desk-workspace flex-1 flex gap-[5px] min-h-0 relative px-1" style={{ background: "var(--color-surface-alt)" }}>
        <>
            {/* Left Section - Prescription Tabs + Active Tab Content */}
            <div
              ref={leftPanelRef}
              className={`desk-prescription flex flex-col overflow-hidden min-w-0 mt-[8px] mb-[8px] shadow-sm transition-all duration-300 ${
                isTabletView
                  ? isRightPanelExpanded ? 'flex-[5]' : 'flex-1'
                  : 'flex-none'
              }`}
              style={{
                background: "#ffffff", border: "1px solid var(--color-border)",
                // Desktop: flex-[7]'s flex-basis:0% would silently ignore the
                // width the alignment effect sets below, so it's swapped for
                // flex-none — a plain px width — once !isTabletView.
                ...(isTabletView ? {} : { width: 0, flex: "49 1 0%" }),
              }}
            >
              {/* Tabs + toolbar share one row — tab buttons on the left, action
                  buttons (Clear/Paste/Preview/Save/Print) right-aligned on the right,
                  matching the reference ribbon-tab layout. */}
              <div ref={prescriptionTabsRowRef} className="desk-toolbar flex-shrink-0 flex items-stretch justify-between px-2"
                style={{ background: "var(--color-surface-alt)", borderBottom: "1px solid var(--color-border)" }}>
                <PrescriptionTabs activeTab={activeTab} setActiveTab={setActiveTab} tabCount={tabCount} />
                <div className="flex items-center flex-shrink-0 pl-3">
                  {activeTab === "carePlan" ? (
                    <>
                    <button type="button" className="rounded border px-3 py-1" disabled={busy || !selectedPatient} onClick={handleSaveActiveTab}>Save</button>
                    <ColumnFilterButton
                      columns={TAB_CONFIGS.carePlan.tableColumns.filter(c => c.key !== "no" && c.key !== "actions")}
                      visible={carePlanVisibleCols}
                      onToggle={key => setCarePlanVisibleCols(prev => ({ ...prev, [key]: prev[key] === false ? true : false }))}
                      color={TAB_CONFIGS.carePlan.color}
                    />
                    </>
                  ) : (
                    <ModernToolbar
                      onClear={() => activeEntryTabRef.current?.clearAll()}
                      onSave={handleSaveActiveTab}
                      onPreview={activeTab === "lab" ? () => setLabShowReport(v => !v)
                        : activeTab === "drugs" && canPreviewPrescription ? showPrescription : undefined}
                      onPrint={activeTab === "drugs" && canPreviewPrescription ? showPrescription : undefined}
                      accentColor={activeConfig?.color}
                      accentText={activeTab === "drugs" ? "#111827" : activeConfig?.colorText}
                    />
                  )}
                </div>
              </div>

              {/* Building a new Drug/Lab Group: the grid below is a blank capture
                  list, not the patient's real prescription — Save/Cancel live in
                  the Group panel on the right. */}
              {groupDraft?.tabKey === activeTab && (
                <div className="flex-shrink-0 px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5"
                  style={{ background: activeConfig?.colorLight, color: activeConfig?.textAccent || activeConfig?.color, borderBottom: `1px solid ${activeConfig?.color}` }}>
                  Building group "{groupDraft.title}" — items added here go into the group, not the patient's prescription.
                </div>
              )}

              <div className="flex-1 overflow-y-auto min-h-0">
                {activeTab === "drugs" && (
                  <PrescriptionEntryTab ref={activeEntryTabRef} config={tabConfigs.drugs} searchList={medicineList}
                    items={groupDraft?.tabKey === "drugs" ? groupDraftItems : drugs}
                    setItems={groupDraft?.tabKey === "drugs" ? setGroupDraftItems : setDrugs} />
                )}
                {activeTab === "lab" && (
                  <PrescriptionEntryTab ref={activeEntryTabRef} config={tabConfigs.lab} searchList={labTestList}
                    items={groupDraft?.tabKey === "lab" ? groupDraftItems : labs}
                    setItems={groupDraft?.tabKey === "lab" ? setGroupDraftItems : setLabs} />
                )}
                {activeTab === "services" && (
                  <PrescriptionEntryTab ref={activeEntryTabRef} config={tabConfigs.services} items={services} setItems={setServices} searchList={serviceList} />
                )}
                {activeTab === "iptime" && (
                  <PrescriptionEntryTab ref={activeEntryTabRef} config={tabConfigs.iptime} items={ipEntries} setItems={setIpEntries} searchList={ipSubjectList} currentMedicName={currentMedicName} />
                )}
                {activeTab === "carePlan" && (
                  <PrescriptionEntryTab ref={activeEntryTabRef} config={tabConfigs.carePlan} items={carePlanItems} setItems={setCarePlanItems} searchList={medConditionList} visibleColOverrides={carePlanVisibleCols} />
                )}
              </div>
            </div>

            {/* Toggle Button for Tablet View */}
            {isTabletView && (
              <button
                onClick={toggleRightPanel}
                className="absolute z-20 flex items-center justify-center w-6 h-12 rounded-r-lg shadow-sm transition-all duration-300 hover:scale-105"
                style={{
                  background: "var(--color-primary)",
                  color: "white",
                  right: isRightPanelExpanded ? 'calc(50% - 3px)' : '0',
                  top: '50%',
                  transform: 'translateY(-50%)',
                }}
                title={isRightPanelExpanded ? "Collapse History" : "View History"}
              >
                {isRightPanelExpanded ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
              </button>
            )}

            {/* Middle "report/group" panel — one generic column driven by the active tab's
                config.sidePanel, own top-level column so its top aligns with Previous
                Information (both start right after the divider), independent of the
                Drug/Lab/Service/IP-Time tabs row. Hidden on tablet per the
                "small screen: hide, don't restructure" requirement. */}
            {activeConfig?.sidePanel && !isTabletView && (
              <div
                className="flex-shrink-0 overflow-hidden mt-[8px] mb-[8px] shadow-sm"
                style={{ width: 0, minWidth: 0, flex: "27.5 1 0%", background: "#ffffff", border: "1px solid var(--color-border)" }}
              >
                <PrescriptionSidePanel
                  onEditMirror={item => activeEntryTabRef.current?.editItem(item)}
                  onRemoveMirror={item => {
                    if (!selectedPatient || !window.confirm("Delete this IP timeline entry?")) return;
                    const remaining = ipEntries.filter(entry => entry.id !== item.id);
                    commit(() => saveDeskPatient(selectedPatient, { ipEntries: remaining }), record => {
                      applySaved(record); setIpEntries(record.consultation.ipEntries);
                    });
                  }}
                  catalogList={{ drugs: medicineList, lab: labTestList, services: serviceList, iptime: ipSubjectList, carePlan: medConditionList }[activeTab]}
                  config={activeConfig}
                  showReport={activeTab === "lab" && labShowReport}
                  reportItems={labs}
                  onUpdateReportItem={updateLabReportField}
                  onTogglePreview={() => setLabShowReport(v => !v)}
                  mirrorItems={activeItems}
                  hasPatient={!!selectedPatient}
                  onApplyGroup={["drugs", "lab"].includes(activeTab) ? applyGroup : undefined}
                  onGroupSaved={handleSave}
                  draftActive={groupDraft?.tabKey === activeTab}
                  draftTitle={groupDraft?.title || ""}
                  draftItems={groupDraft?.tabKey === activeTab ? groupDraftItems.map(it => it.name) : []}
                  onStartDraft={startGroupDraft}
                  onSaveDraft={finishGroupDraft}
                  onCancelDraft={cancelGroupDraft}
                />
              </div>
            )}

            {/* Right Section - Previous Visits Table
                Desktop width = TopBar (w-96 = 384px) + RightSidebar (78px) = 462px,
                so its left edge lines up with the TopBar section above. */}
            <div
              className={`flex-shrink-0 overflow-hidden mt-[8px] mb-[8px] shadow-sm transition-all duration-300 ${
                isTabletView
                  ? isRightPanelExpanded
                    ? 'flex-[5] w-auto'
                    : 'w-0 overflow-hidden border-none shadow-none'
                  : 'min-w-0'
              }`}
              style={{
                background: "#ffffff",
                border: isTabletView && !isRightPanelExpanded ? "none" : "1px solid var(--color-border)",
                marginLeft: 0,
                ...(isTabletView ? {} : { width: 0, flex: "23.5 1 0%" }),
              }}
            >
              <PreviousVisitsTable visits={visits} patient={selectedPatient}
                onUpdatePrescription={(id, changes) => handleProfileUpdate({
                  previousVisits: (selectedPatient?.previousVisits ?? []).map(visit => visit.sl === id
                    ? { ...visit, prescription: { ...visit.prescription, ...changes } } : visit),
                })} />
            </div>
        </>
      </div>
    </div>
  );
}
