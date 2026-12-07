// src/pages/PlatformDeskScreen.jsx
import { useState } from "react";
import Navbar from "../components/PlatformDesk/Navbar";
import Sidebar from "../components/Sidebar/Sidebar";
import Footer from "../components/PlatformDesk/Footer";
import Body from "../components/PlatformDesk/Body";

export default function PlatformDeskScreen({ user, onLogout }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [activeMenu, setActiveMenu] = useState("clinic");

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };
  const selectMenu = (menu) => {
    setActiveMenu(menu);
    if (menu === "staff" && window.matchMedia("(max-width: 639px)").matches) {
      setIsSidebarOpen(false);
    }
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden" style={{ background: "var(--color-surface-alt)", fontFamily: "var(--font-body)" }}>
      {/* Navbar */}
      <Navbar 
        user={user} 
        onLogout={onLogout} 
        toggleSidebar={toggleSidebar} 
        isSidebarOpen={isSidebarOpen} 
      />

      {/* Main Content Area */}
      <div className="relative flex-1 flex overflow-hidden min-h-0">
        {/* Sidebar */}
        <div className={activeMenu === "staff" && isSidebarOpen
          ? "absolute inset-y-0 left-0 z-20 flex shadow-lg sm:contents"
          : "contents"}>
          <Sidebar
            activeMenu={activeMenu}
            onMenuChange={selectMenu}
            isOpen={isSidebarOpen}
          />
        </div>

        {/* Body Content */}
        <Body activeMenu={activeMenu} hospitalId={user?.hospital_id ?? user?.clinic_id} />
      </div>

      {/* Footer */}
      <Footer />
    </div>
  );
}
