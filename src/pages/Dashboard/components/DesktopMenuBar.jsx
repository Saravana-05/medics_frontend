import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { ACTIVE_BOOK_EVENT, closeBook, deleteBook, getActiveBook, readActiveBook } from "../../../services/bookService";
import { mainMenuItems } from "../mainMenuData";

function MenuItems({ items, onSelect, submenu = false }) {
  return (
    <div className={submenu ? "em-submenu" : "em-dropdown"} role="menu">
      {items.map((item, index) => item.separator ? (
        <div key={`separator-${index}`} className="em-menu-separator" role="separator" />
      ) : (
        <div key={item.label} className="em-menu-item-host">
          <button type="button" className="em-menu-item" role="menuitem" onClick={() => !item.children && onSelect(item.action)}>
            <span>{item.label}</span>
            {item.children && <ChevronRight size={16} aria-hidden="true" />}
          </button>
          {item.children && <MenuItems items={item.children} onSelect={onSelect} submenu />}
        </div>
      ))}
    </div>
  );
}

export default function DesktopMenuBar({ onLogout, welcome }) {
  const [openMenu, setOpenMenu] = useState(null);
  const menuRef = useRef(null);
  const navigate = useNavigate();
  const [activeBook, setActiveBook] = useState(() => welcome ? null : readActiveBook());

  useEffect(() => {
    if (welcome) return;
    const controller = new AbortController();
    const syncBook = () => setActiveBook(readActiveBook());
    window.addEventListener(ACTIVE_BOOK_EVENT, syncBook);
    window.addEventListener("storage", syncBook);
    if (readActiveBook()) getActiveBook(controller.signal).catch(() => {});
    return () => {
      controller.abort();
      window.removeEventListener(ACTIVE_BOOK_EVENT, syncBook);
      window.removeEventListener("storage", syncBook);
    };
  }, [welcome]);

  useEffect(() => {
    const closeOnOutsideClick = event => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setOpenMenu(null);
    };
    const closeOnEscape = event => event.key === "Escape" && setOpenMenu(null);
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  const handleSelect = async action => {
    setOpenMenu(null);
    if (action === "create-book") navigate("/main-menu-2?books=create");
    if (action === "open-books") navigate(welcome ? "/company-books" : "/main-menu-2?books=open");
    if (["backup", "backup-all", "restore", "restore-create"].includes(action)) {
      navigate("/main-menu-2?books=" + action);
    }
    if (action === "delete-book") {
      const book = readActiveBook();
      if (!book || !window.confirm(
        "Permanently delete the currently open book for " + book.company_name + " (" + book.financial_year
        + ")? Take a backup first. This will remove its database folder and profile record."
      )) return;
      try {
        await deleteBook(book.book_code);
      } catch (failure) {
        window.alert(failure.message);
      }
    }
    if (action === "close-book" && readActiveBook()) {
      try {
        await closeBook();
      } catch (failure) {
        window.alert(failure.message);
      }
    }
    if (action === "op-appointments") navigate("/op-appointments");
    if (action === "op-desk") navigate("/opdesk");
    if (action === "dropdown-list") navigate("/dropdowns");
    if (action === "staff-list") navigate("/personnel");
    if (action === "business-credentials") navigate("/business-credentials");
    if (action === "logout") onLogout?.();
  };

  const visibleMenus = activeBook
    ? mainMenuItems
    : mainMenuItems.filter(({ label }) => label === "Open" || label === "Assist");

  return (
    <nav ref={menuRef} className="em-menu-bar" aria-label="Main menu">
      {visibleMenus.map(menu => (
        <div key={menu.label} className={`em-menu ${openMenu === menu.label ? "is-open" : ""}`}>
          <button type="button" className="em-menu-trigger" aria-haspopup="menu" aria-expanded={openMenu === menu.label}
            onClick={() => welcome && menu.label === "Open"
              ? navigate("/company-books")
              : setOpenMenu(current => current === menu.label ? null : menu.label)}
            onKeyDown={event => {
              if (event.key === "ArrowDown") setOpenMenu(menu.label);
            }}
            onMouseEnter={() => (openMenu || (welcome && menu.label === "Open")) && setOpenMenu(menu.label)}>
            {menu.label}
          </button>
          {openMenu === menu.label && <MenuItems items={menu.items.filter(item => activeBook || !item.requiresBook)} onSelect={handleSelect} />}
        </div>
      ))}
      <span className="em-active-book" aria-live="polite">
        {activeBook ? activeBook.company_name + " (" + activeBook.financial_year + ")" : null}
      </span>
    </nav>
  );
}
