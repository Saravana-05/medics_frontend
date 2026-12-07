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
  phone1: "", phone2: "", email: "", latitude: "", longitude: "",
  qualification: "", workStatus: workStatuses[0], profileStatus: profileStatuses[0],
  clinicalDivision: "", clinicalField: "", assignedTo: "", assignedShift: "",
  relationship: "", careName: "", carePhone1: "", carePhone2: "",
  designationHistory: [], qualificationHistory: [], assignmentOptions: [],
};

const samples = [
  ["Sundararajan", "R.", "Dr.", "Male", 0, "Medical Director", "MD (General Medicine)"],
  ["Meenakshi Subramanian", "", "Dr.", "Female", 0, "Head of Department", "MD (Paediatrics)"],
  ["Balasubramaniam", "K.", "Dr.", "Male", 0, "Senior Consultant", "MS (General Surgery)"],
  ["Kavitha", "J.", "Dr.", "Female", 0, "Consultant", "MD (Internal Medicine)"],
  ["Nandhini Rajendran", "", "Ms.", "Female", 1, "Nursing Superintendent", "M.Sc. Nursing"],
  ["Joseph", "A.", "Mr.", "Male", 1, "ICU Staff Nurse", "B.Sc. Nursing"],
  ["Priya Narayanan", "", "Ms.", "Female", 2, "Physiotherapist", "MPT (Orthopaedics)"],
  ["Karthikeyan", "S.", "Mr.", "Male", 2, "Radiology Technologist", "B.Sc. Radiology"],
  ["Aparna", "V.", "Dr.", "Female", 3, "Dental Surgeon", "MDS (Periodontics)"],
  ["Faisal Ahmed", "", "Mr.", "Male", 4, "Clinical Pharmacist", "Pharm.D"],
  ["Revathi Shanmugam", "", "Ms.", "Female", 5, "Operations Manager", "MBA (Hospital Management)"],
  ["Dinesh Kumar", "P.", "Mr.", "Male", 6, "Facilities Supervisor", "Diploma in Electrical Engineering"],
  ["Deepa", "A.", "Ms.", "Female", 6, "Patient Transport Coordinator", "B.Com"],
];

export const personnelMockData = samples.map(([name, initial, salutation, gender, disciplineIndex, designation, qualification], index) => ({
  ...blankPersonnel,
  staffId: `STF${String(index + 1).padStart(4, "0")}`,
  name, initial, salutation, gender, qualification,
  birthDate: index === 0 ? "12-08-1963" : `15-06-${1974 + index * 2}`,
  maritalStatus: index === 0 ? "Living Together" : index % 2 ? "Single" : "Married",
  bloodGroup: index === 0 ? "AB+" : index % 2 ? "O+" : "A+",
  discipline: personnelDisciplines[disciplineIndex],
  city: "Coimbatore", state: "Tamil Nadu", country: "India", pin: "641008",
  email: `staff${String(index + 1).padStart(4, "0")}@emedic.example`,
  address1: index === 0 ? "14, Cross Street" : "",
  address2: index === 0 ? "Kuniyamuthur" : "",
  phone1: index === 0 ? "+91 90000 00001" : "",
  phone2: index === 0 ? "+91 90100 00001" : "",
  relationship: index === 0 ? "Parent" : "",
  careName: index === 0 ? "Usha Sundararajan" : "",
  carePhone1: index === 0 ? "+91 90200 00001" : "",
  clinicalDivision: assignmentFields[0][2][disciplineIndex === 1 ? 2 : disciplineIndex >= 5 ? 4 : 0],
  clinicalField: assignmentFields[1][2][[0, 2, 4, 3, 5, 6, 7][disciplineIndex]],
  assignedTo: index === 5 ? "ICU" : "OP Department",
  assignedShift: assignmentFields[3][2][disciplineIndex === 0 ? 0 : 1],
  workStatus: index === 2 ? "On Leave" : workStatuses[0],
  designationHistory: [
    {
      designation,
      roleClassification: index === 0 ? "Medical Director" : ["Doctor", index === 4 ? "Senior Nurse" : "Nurse", "Allied Staff", "Doctor", "Allied Staff", "Admin", "Support"][disciplineIndex],
      date: index === 0 ? "2005-08-14" : "2022-04-01",
      type: index === 0 ? "Promoted" : "Appointed",
    },
    ...(index === 0 ? [
      { designation: "Consultant", roleClassification: "Doctor", date: "1998-05-09", type: "Appointed" },
      { designation: "Registrar", roleClassification: "Doctor", date: "1992-02-04", type: "Joined" },
    ] : []),
  ],
  qualificationHistory: [
    {
      qualification, date: index === 0 ? "1991-08-14" : "2019-05-01", discipline: personnelDisciplines[disciplineIndex],
      ...(index === 0 ? { courseName: qualification, courseLongName: "Doctor of Medicine in General Medicine" } : {}),
    },
    ...(index === 0 ? [{ qualification: "MBBS", courseName: "MBBS", courseLongName: "Bachelor of Medicine, Bachelor of Surgery", date: "1986-08-14", discipline: personnelDisciplines[0] }] : []),
  ],
}));
