export const personnelDisciplines = [
  "Medical Discipline", "Nursing Discipline", "Allied Healthcare", "Dental Discipline",
  "Pharmacy Discipline", "Admin Discipline", "Support Discipline",
];

export const workStatuses = ["Currently Employed", "On Leave", "On Permission", "Suspended"];
export const profileStatuses = ["Active & Visible", "Inactive & Hidden", "Deceased"];
export const assignmentFields = [
  ["clinicalDivision", "Clinical Division", ["Medicine & Allied", "Surgery & Allied", "Nursing Services", "Diagnostics", "Hospital Operations"]],
  ["clinicalField", "Clinical Field", ["Medicine: General Medicine", "Emergency Care", "Critical Care", "Dental Care", "Physiotherapy", "Pharmacy", "Administration", "Facilities"]],
  ["assignedTo", "Assigned To", ["OP Department", "IP Department", "ICU", "OT"]],
  ["assignedShift", "Assigned Shift", ["Doctor-1: 8.00am to 3.00pm", "Morning: 7.00am to 2.00pm", "Evening: 2.00pm to 9.00pm", "Night: 9.00pm to 7.00am"]],
];

export const blankPersonnel = {
  staffId: "", initial: "", salutation: "", name: "", gender: "", birthDate: "",
  maritalStatus: "", bloodGroup: "", discipline: personnelDisciplines[0], photo: "",
  address1: "", address2: "", city: "", pin: "", state: "", country: "",
  phone1: "", phone2: "", username: "", latitude: "", longitude: "",
  qualification: "", workStatus: workStatuses[0], profileStatus: profileStatuses[0],
  clinicalDivision: "", clinicalField: "", assignedTo: "", assignedShift: "",
  relationship: "", careName: "", carePhone1: "", carePhone2: "",
  designationHistory: [], qualificationHistory: [], assignmentOptions: [],
};
