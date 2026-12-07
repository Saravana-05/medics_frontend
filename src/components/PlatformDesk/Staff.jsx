import PersonnelProfile from "./PersonnelProfile/PersonnelProfile";

export default function Staff({ hospitalId }) {
  return <PersonnelProfile key={hospitalId} hospitalId={hospitalId} />;
}
