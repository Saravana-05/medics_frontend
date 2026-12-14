export function patientReports(patient) {
  if (Array.isArray(patient.reports)) return patient.reports;
  return (patient.consultation?.labs ?? []).filter(item => item.name).map(item => ({
    report: item.name,
    type: "Lab",
    status: item.observedValue ? "Ready" : "Pending",
    date: item.date ?? "",
    reportedAt: item.reportedAt ?? "",
  }));
}

export function queueEntry(patient) {
  if (!patient) return { patient, reports: [], types: [], posted: [] };
  const record = patient.consultation;
  const reports = patientReports(patient);
  const types = new Set(reports.map(report => report.type));
  if (record?.labs?.length) types.add("Lab");
  if (record?.services?.length) types.add("Service");
  const posted = [];
  if (patient.listSection === "parked" || patient.appointmentStatus === "parked") posted.push("Parked");
  if (reports.length) posted.push("Reports");
  if (!patient.emergencyDismissed && [patient.priority, patient.appointment?.priority].some(value => /^(emergency|urgent)$/i.test(value || ""))) posted.push("Emergency");
  return { patient, reports, types: [...types], posted };
}