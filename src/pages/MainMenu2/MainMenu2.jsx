import { useNavigate, useSearchParams } from "react-router-dom";
import Dashboard from "../Dashboard/Dashboard";
import AllDataBackup from "../Home/AllDataBackup";
import BookEditScreen from "../Home/BookEditScreen";
import DayClosureScreen from "../Home/DayClosureScreen";
import RestoreBookScreen from "../Home/RestoreBookScreen";
import CompanyBooks from "../Home/CompanyBooks";
import CreateBookScreen from "../Home/CreateBookScreen";
import CurrentBookBackup from "../Home/CurrentBookBackup";
import "./mainMenu2.css";

const shortcuts = [
  { number: "01", label: "Appointment", color: "#35649d", route: "/op-appointments" },
  { number: "02", label: "Doctor's Desk", color: "#86c93a", route: "/opdesk" },
  { number: "03", label: "IP Management", color: "#df582f" },
  { number: "04", label: "IP Nurse Desk", color: "#ef1829" },
  { number: "05", label: "Lab Service", color: "#7158a6" },
  { number: "06", label: "Medical Service", color: "#09a8aa" },
  { number: "07", label: "Daily Schedule", color: "#3f8f79" },
  { number: "08", label: "House-keeping", color: "#b9722a" },
  { number: "09", label: "Referrals", color: "#547795" },
];

export default function MainMenu2({ onLogout, welcome = false }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const bookDialog = welcome ? null : searchParams.get("books");

  function showBookDialog(mode) {
    const next = new URLSearchParams(searchParams);
    if (mode) next.set("books", mode);
    else next.delete("books");
    setSearchParams(next, { replace: true });
  }

  const openShortcut = shortcut => {
    if (shortcut.route) {
      navigate(shortcut.route);
      return;
    }
    window.dispatchEvent(new CustomEvent("em-main-menu-2-action", { detail: shortcut }));
  };

  const closeScreen = () => showBookDialog(null);
  if (bookDialog === "open") return <CompanyBooks onDismiss={closeScreen} />;
  if (bookDialog === "create") return <CreateBookScreen onDismiss={closeScreen} />;
  if (bookDialog === "backup") return <CurrentBookBackup onDismiss={closeScreen} />;
  if (bookDialog === "backup-all") return <AllDataBackup onDismiss={closeScreen} />;
  if (bookDialog === "modify-book" || bookDialog === "delete-book") return <BookEditScreen key={bookDialog} deleting={bookDialog === "delete-book"} onDismiss={closeScreen} />;
  if (bookDialog === "day-closure") return <DayClosureScreen onDismiss={closeScreen} />;
  if (bookDialog === "restore") return <RestoreBookScreen key="current" onDismiss={closeScreen} />;
  if (bookDialog === "restore-create") return <RestoreBookScreen key="create" creating onDismiss={closeScreen} />;

  return (
    <main className="mm2-screen">
      <div className="mm2-body">
        <aside className="mm2-shortcut-rail" aria-label="Daily Functionality">
          <h1>Daily Functionality</h1>
          <nav className="mm2-shortcuts">
            {shortcuts.map((shortcut, index) => {
              const numberFirst = index % 2 === 0;
              return (
                <button
                  type="button"
                  className={`mm2-shortcut ${numberFirst ? "number-first" : "label-first"}`}
                  style={{ "--shortcut-color": shortcut.color }}
                  key={shortcut.number}
                  onClick={() => openShortcut(shortcut)}
                  title={shortcut.label}
                >
                  <span className="mm2-number">{shortcut.number}</span>
                  <span className="mm2-label">{shortcut.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>
        <section className="mm2-workspace" aria-label="Main Menu 2 workspace">
          <Dashboard welcome={welcome} onLogout={onLogout} hospitalImage="/Team2-enhanced-gray.png" />
        </section>
      </div>
    </main>
  );
}
