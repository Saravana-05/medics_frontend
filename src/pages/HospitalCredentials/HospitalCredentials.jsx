import { useNavigate } from "react-router-dom";
import { BOOKS_API_BASE_URL } from "../../config/apiConfig";
import { readActiveBook } from "../../services/bookService";
import FileManagementShell from "../Home/FileManagementShell";
import credentialsDesign from "./hospitalCredentials.html?raw";
import credentialsBridge from "./credentialsBridge.js?raw";
import "./hospitalCredentials.css";

export default function HospitalCredentials() {
  const navigate = useNavigate();

  function initializeFrame(event) {
    const frame = event.currentTarget;
    const book = readActiveBook();
    frame.contentWindow.credentialsRequest = async (section, method = "GET", payload) => {
      if (!book?.book_code) throw new Error("Open a book first.");
      const base = BOOKS_API_BASE_URL.replace(/\/$/, "");
      const response = await fetch(`${base}/api/v1/business-credentials/${section}`, {
        method,
        headers: { "X-Book-Code": book.book_code, "Content-Type": "application/json" },
        body: payload === undefined ? undefined : JSON.stringify(payload),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result) {
        throw new Error(typeof result?.detail === "string" ? result.detail : `Request failed (HTTP ${response.status}).`);
      }
      return result;
    };
    frame.contentWindow.loadBusinessCredentials();
  }

  return (
    <FileManagementShell
      workspaceOnly
      onMainMenu={() => navigate("/main-menu-2")}
      headerAction={
        <button
          type="button"
          className="credentials-close"
          title="Cancel and return to Main Menu"
          aria-label="Cancel and return to Main Menu"
          onClick={() => navigate("/main-menu-2")}
        >
          <svg width="26" height="26" viewBox="0 0 28 28" fill="none" stroke="currentColor"
            strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 6L22 22M22 6L6 22" />
          </svg>
        </button>
      }
    >
      <iframe
        className="hospital-credentials-frame"
        title="Hospital Credentials"
        srcDoc={credentialsDesign.replace("</head>", () => `<script>${credentialsBridge}</script></head>`)}
        onLoad={initializeFrame}
      />
    </FileManagementShell>
  );
}
