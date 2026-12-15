import { useNavigate } from "react-router-dom";
import { API_BASE_URL, BOOKS_API_BASE_URL } from "../../config/apiConfig";
import { readActiveBook } from "../../services/bookService";
import credentialsDesign from "./hospitalCredentials.html?raw";
import credentialsBridge from "./credentialsBridge.js?raw";
import "./hospitalCredentials.css";

export default function HospitalCredentials() {
  const navigate = useNavigate();

  function initializeFrame(event) {
    const frame = event.currentTarget;
    const mainMenuButton = frame.contentDocument.querySelector(".main-menu-btn");
    mainMenuButton.onclick = () => {
      navigate("/main-menu-2");
    };
    const book = readActiveBook();
    if (book?.book_code === "26-27-007" && book.company_name === "Client Demo Hospital") {
      frame.contentWindow.credentialsRequest = async (section, method = "GET", payload) => {
        const url = BOOKS_API_BASE_URL.replace(/\/$/, "") + "/api/v1/demo-credentials/" + section;
        const response = await fetch(url, { method, headers: { "X-Book-Code": book.book_code, "Content-Type": "application/json" }, body: payload === undefined ? undefined : JSON.stringify(payload) });
        if (!response.ok) throw new Error("Demo credentials could not be loaded.");
        return response.json();
      };
      frame.contentWindow.loadBusinessCredentials();
      return;
    }
    frame.contentWindow.credentialsRequest = async (section, method = "GET", payload) => {
      const base = API_BASE_URL.replace(/\/$/, "");
      const response = await fetch(`${base}/api/v1/business-credentials/${section}`, {
        method,
        headers: payload === undefined ? undefined : { "Content-Type": "application/json" },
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
    <main className="hospital-credentials-screen">
      <iframe
        className="hospital-credentials-frame"
        title="Hospital Credentials"
        srcDoc={credentialsDesign.replace("</head>", () => `<script>${credentialsBridge}</script></head>`)}
        onLoad={initializeFrame}
      />
    </main>
  );
}
