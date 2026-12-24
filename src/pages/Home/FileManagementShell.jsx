import { useEffect, useRef, useState } from "react";
import { readActiveBook } from "../../services/bookService";
import "./fileManagement.css";

export function sessionName() {
  try {
    const user = JSON.parse(localStorage.getItem("medix_user") || sessionStorage.getItem("medix_user"));
    return user?.full_name || user?.name || user?.username || "Admin";
  } catch {
    return "Admin";
  }
}

export default function FileManagementShell({ title, subtitle, isolatedWorkspace = false, workspaceOnly = false, onMainMenu, onClose, closeDisabled, closeId, headerAction, titleBarName, titleText, credentialBrandTagline = false, shellClassName = "", children }) {
  const page = useRef(null);
  const [error, setError] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(
    () => Boolean(document.fullscreenElement || document.webkitFullscreenElement),
  );
  const book = readActiveBook();

  useEffect(() => {
    const syncFullscreen = () =>
      setIsFullscreen(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
    document.addEventListener("fullscreenchange", syncFullscreen);
    document.addEventListener("webkitfullscreenchange", syncFullscreen);
    return () => {
      document.removeEventListener("fullscreenchange", syncFullscreen);
      document.removeEventListener("webkitfullscreenchange", syncFullscreen);
    };
  }, []);

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        await exit?.call(document);
      } else {
        const enter = page.current?.requestFullscreen || page.current?.webkitRequestFullscreen;
        await enter?.call(page.current);
      }
      setError("");
    } catch {
      setError("Fullscreen is unavailable.");
    }
  }
  const close = onClose ?? onMainMenu;
  const header = (
    <>
      <div className="fm-title-strip">
        <span>{titleText ?? `Trident Skiode${(titleBarName ?? book?.company_name) ? ": " + (titleBarName ?? book.company_name) : ""}`}</span>
        <button
          type="button"
          onClick={toggleFullscreen}
          title={isFullscreen ? "Exit full screen" : "Enter full screen"}
          aria-label="Toggle full screen"
          aria-pressed={isFullscreen}
        >
          ⛶
        </button>
      </div>
      <div className="fm-brand" style={close ? { cursor: "default" } : undefined}>
        <strong>E-Medic</strong><span className={credentialBrandTagline || close ? "credentials-brand-tagline" : undefined}>... <em>for</em> Doctor's Desk</span>
        {workspaceOnly && headerAction}
        {close && <button type="button" id={closeId} className="credentials-close" title="Close" aria-label="Close"
          disabled={closeDisabled} onClick={close}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M2 2l12 12M14 2L2 14" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </button>}
      </div>
    </>
  );
  return (
    <main ref={page} className={isolatedWorkspace ? "h-dvh flex flex-col" : "fm-page"}>
      {isolatedWorkspace ? <div className="fm-page" style={{ display: "contents" }}>{header}</div> : header}
      {workspaceOnly ? (
        <>
          {error && <p className="fm-error" role="alert">{error}</p>}
          {children}
        </>
      ) : (
      <div className="fm-workspace"><div className="fm-surface">
        <section className={shellClassName ? `fm-shell ${shellClassName}` : "fm-shell"}>
          <header className="fm-heading">
            <div><h1>{title}</h1><p>{subtitle}</p></div>
            {headerAction}
          </header>
          {error && <p className="fm-error" role="alert">{error}</p>}
          {children}
        </section>
      </div></div>
      )}
    </main>
  );
}
