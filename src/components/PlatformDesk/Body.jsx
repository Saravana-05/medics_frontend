// src/components/PlatformDesk/Body.jsx
import Clinic from "./Clinic";
import ClinicBranches from "./ClinicBranches";
import Departments from "./Departments";
import Staff from "./Staff";
import Doctors from "./Doctors";
import Nurses from "./Nurses";
import Patients from "./Patients";
import UsersManagement from "./Users";
import Roles from "./Roles";
import Reports from "./Reports";
import Settings from "./Settings";

export default function Body({ activeMenu, hospitalId }) {
  return (
    <div className="flex-1 overflow-y-auto" style={{ background: "var(--color-surface-alt)" }}>
      {activeMenu === "clinic" && <Clinic />}
      {activeMenu === "clinicBranches" && <ClinicBranches />}
      {activeMenu === "departments" && <Departments />}
      {activeMenu === "staff" && <Staff hospitalId={hospitalId} />}
      {activeMenu === "doctors" && <Doctors />}
      {activeMenu === "nurses" && <Nurses />}
      {activeMenu === "patients" && <Patients />}
      {activeMenu === "users" && <UsersManagement  />}
      {activeMenu === "roles" && <Roles />}
      {activeMenu === "reports" && <Reports />}
      {activeMenu === "settings" && <Settings />}
    </div>
  );
}
