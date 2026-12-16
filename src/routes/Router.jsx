// routes/Router.jsx
import { BrowserRouter, Routes, Route, Navigate, Link } from "react-router-dom";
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
import HospitalCredentials from "../pages/HospitalCredentials/HospitalCredentials";
import { lazy, Suspense } from "react";

const ReportsPage = lazy(() => import("../pages/ReportsPage"));

// Protected Route Component
function ProtectedRoute({ children, user, requiredRole }) {
  if (!user) {
    return <Navigate to="/" replace />;
  }
  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to="/" replace />;
  }
  return children;
}

const ROUTES = {
  HOME: "/",
  REGISTER: "/register",
  OP_DESK: "/opdesk",
  FRONT_DESK: "/frontdesk",
  PLATFORM_DESK: "/platformdesk",
  REPORTS: "/reports",
  OP_APPOINTMENTS: "/op-appointments",
  MAIN_MENU_2: "/main-menu-2",
  PERSONNEL: "/personnel",
  BUSINESS_CREDENTIALS: "/business-credentials",
};

export default function AppRouter({ user, onLogin, onLogout }) {
  return (
    <BrowserRouter basename="/">
      <Routes>
        {/* Login Route - Home. The very first page anyone sees. */}
        <Route
          path={ROUTES.HOME}
          element={<LoginPage onLogin={onLogin} />}
        />

        {/* Main menu — where a doctor lands right after login; OP Desk and
            everything else is reached from its top nav / shortcut rail. */}
        <Route
          path={ROUTES.MAIN_MENU_2}
          element={
            <ProtectedRoute user={user} requiredRole="doctor">
              <MainMenu2 onLogout={onLogout} />
            </ProtectedRoute>
          }
        />

        <Route path="/dropdowns" element={<DropdownList />} />

        <Route
          path={ROUTES.PERSONNEL}
          element={
            <ProtectedRoute user={user} requiredRole="doctor">
              <main className="flex h-dvh min-w-0 flex-col bg-slate-100">
                <header className="bg-slate-900 px-3 py-2 text-sm text-white">
                  <Link to={ROUTES.MAIN_MENU_2} className="font-semibold hover:underline">
                    ← Main Menu
                  </Link>
                </header>
                <div className="min-h-0 flex-1">
                  <Staff hospitalId={user?.hospital_id ?? user?.clinic_id} />
                </div>
              </main>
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

        <Route path="/company-books" element={<CompanyBooks />} />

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
        
        <Route
          path={ROUTES.REPORTS}
          element={
            <ProtectedRoute user={user} requiredRole="platform">
              <main className="flex h-dvh flex-col bg-slate-100">
                <header className="bg-slate-900 px-3 py-2 text-sm text-white">
                  <Link to={ROUTES.PLATFORM_DESK} className="font-semibold hover:underline">← Platform Desk</Link>
                </header>
                <div className="min-h-0 flex-1 overflow-auto">
                  <Suspense fallback={<p className="p-4" role="status">Loading reports…</p>}>
                    <ReportsPage />
                  </Suspense>
                </div>
              </main>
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
