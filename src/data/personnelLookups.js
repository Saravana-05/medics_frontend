import { assignmentFields } from "./personnelMockData";

const [divisions, fields] = assignmentFields.map(([, , options]) => options);
const entries = (labels) => labels.map((label) => ({ label }));

export const masterLookups = {
  clinicalDivision: entries([...divisions, "Women & Child Health", "Dental Services", "Rehabilitation"]),
  clinicalField: entries([...fields, "Cardiology", "Nephrology", "Neurology", "Obstetrics", "Paediatrics", "Oncology"]),
  courseName: [
    { label: "MD (General Medicine)", longName: "Doctor of Medicine in General Medicine" },
    { label: "MBBS", longName: "Bachelor of Medicine, Bachelor of Surgery" },
    { label: "MD (Paediatrics)", longName: "Doctor of Medicine in Paediatrics" },
    { label: "MS (General Surgery)", longName: "Master of Surgery in General Surgery" },
    { label: "B.Sc. Nursing", longName: "Bachelor of Science in Nursing" },
    { label: "M.Sc. Nursing", longName: "Master of Science in Nursing" },
    { label: "MDS (Periodontics)", longName: "Master of Dental Surgery in Periodontics" },
    { label: "Pharm.D", longName: "Doctor of Pharmacy" },
    { label: "BPT", longName: "Bachelor of Physiotherapy" },
    { label: "MBA (Hospital Management)", longName: "Master of Business Administration in Hospital Management" },
  ],
};

export const defaultPickedLookups = {
  clinicalDivision: divisions,
  clinicalField: fields,
  courseName: masterLookups.courseName.slice(0, 2).map(({ label }) => label),
};
