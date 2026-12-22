// routes/Router.jsx
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useSyncExternalStore } from "react";
import { ACTIVE_BOOK_EVENT, readActiveBook } from "../services/bookService";
import LoginPage from "../pages/LoginPage";
import CreateHospital from "../pages/Home/CreateHospital";
import CompanyBooks from "../pages/Home/CompanyBooks";
import OPDeskScreen from "../pages/OPDeskScreen";
import FrontOfficeDeskScreen from "../pages/FrontOfficeDeskScreen";
import PlatformDeskScreen from "../pages/PlatformDeskScreen";
import OPAppointmentsScreen from "../pages/OPAppointmentsScreen/OPAppointmentsScreen";
import MainMenu2 from "../pages/MainMenu2/MainMenu2";
import DropdownList from "../pages/DropdownList";
import Staff from "../components/PlatformDesk/Staff";
import FileManagementShell from "../pages/Home/FileManagementShell";
import HospitalCredentials from "../pages/HospitalCredentials/HospitalCredentials";

function subscribeBook(listener) {
  window.addEventListener(ACTIVE_BOOK_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(ACTIVE_BOOK_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

const hasBook = () => Boolean(readActiveBook()?.book_code);

function ProtectedRoute({ children, user, requiredRole, requiresBook = true }) {
  const opened = useSyncExternalStore(subscribeBook, hasBook);
  if (!user) {
    return <Navigate to="/" replace />;
  }
  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to="/" replace />;
  }
  if (requiresBook && !opened) return <Navigate to="/welcome" replace />;
  return children;
}

function MainMenuRoute({ user, onLogout }) {
  const [params] = useSearchParams();
  const setupDialog = ["create", "backup-all", "restore-create"].includes(params.get("books"));
  return (
    <ProtectedRoute user={user} requiredRole="doctor" requiresBook={!setupDialog}>
      <MainMenu2 onLogout={onLogout} />
    </ProtectedRoute>
  );
}

const ROUTES = {
  HOME: "/",
  REGISTER: "/register",
  OP_DESK: "/opdesk",
  FRONT_DESK: "/frontdesk",
  PLATFORM_DESK: "/platformdesk",
  OP_APPOINTMENTS: "/op-appointments",
  MAIN_MENU_2: "/main-menu-2",
  PERSONNEL: "/personnel",
  BUSINESS_CREDENTIALS: "/business-credentials",
};

function PersonnelPage({ user }) {
  const navigate = useNavigate();
  return (
    <FileManagementShell workspaceOnly onMainMenu={() => navigate(ROUTES.MAIN_MENU_2)}>
      <div className="min-h-0 flex-1 bg-slate-100">
        <Staff hospitalId={user?.hospital_id ?? user?.clinic_id} />
      </div>
    </FileManagementShell>
  );
}

export default function AppRouter({ user, onLogin, onLogout }) {
  const destination = { doctor: ROUTES.MAIN_MENU_2, office: ROUTES.FRONT_DESK, platform: ROUTES.PLATFORM_DESK }[user?.role];
  return (
    <BrowserRouter basename="/">
      <Routes>
        {/* Login Route - Home. The very first page anyone sees. */}
        <Route
          path={ROUTES.HOME}
          element={<LoginPage onLogin={onLogin} />}
        />

        <Route path="/welcome" element={
          <ProtectedRoute user={user} requiresBook={false}>
            <MainMenu2 welcome onLogout={onLogout} />
          </ProtectedRoute>
        } />
        <Route
          path={ROUTES.MAIN_MENU_2}
          element={<MainMenuRoute user={user} onLogout={onLogout} />}
        />

        <Route path="/dropdowns" element={<DropdownList />} />

        <Route
          path={ROUTES.PERSONNEL}
          element={
            <ProtectedRoute user={user} requiredRole="doctor">
              <PersonnelPage user={user} />
            </ProtectedRoute>
          }
        />

        <Route
          path={ROUTES.BUSINESS_CREDENTIALS}
          element={
            <ProtectedRoute user={user} requiredRole="doctor">
              <HospitalCredentials />
            </ProtectedRoute>
          }
        />

        {/* Create New Hospital ("new book") Route */}
        <Route
          path={ROUTES.REGISTER}
          element={<CreateHospital />}
        />

        <Route path="/company-books" element={
          <ProtectedRoute user={user} requiresBook={false}>
            <CompanyBooks destination={destination} />
          </ProtectedRoute>
        } />

        {/* OP Desk Route - Protected for doctors */}
        <Route
          path={ROUTES.OP_APPOINTMENTS}
          element={
            <ProtectedRoute user={user} requiredRole="doctor">
              <OPAppointmentsScreen />
            </ProtectedRoute>
          }
        />

        <Route
          path={ROUTES.OP_DESK}
          element={
            <ProtectedRoute user={user} requiredRole="doctor">
              <OPDeskScreen user={user} onLogout={onLogout} />
            </ProtectedRoute>
          }
        />
        
        {/* Front Office Desk Route - Protected for office staff */}
        <Route 
          path={ROUTES.FRONT_DESK} 
          element={
            <ProtectedRoute user={user} requiredRole="office">
              <FrontOfficeDeskScreen user={user} onLogout={onLogout} />
            </ProtectedRoute>
          } 
        />
        
        {/* Platform Desk Route - Protected for platform admin */}
        <Route 
          path={ROUTES.PLATFORM_DESK} 
          element={
            <ProtectedRoute user={user} requiredRole="platform">
              <PlatformDeskScreen user={user} onLogout={onLogout} />
            </ProtectedRoute>
          } 
        />
        
        {/* Redirect /medics to /medics/ */}
        <Route path="" element={<Navigate to="/" replace />} />
        
        {/* Catch all route - redirect to home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
