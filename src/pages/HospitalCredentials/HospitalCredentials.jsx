import { useNavigate } from "react-router-dom";
import credentialsDesign from "./hospitalCredentials.html?raw";
import "./hospitalCredentials.css";

export default function HospitalCredentials() {
  const navigate = useNavigate();

  function initializeFrame(event) {
    const mainMenuButton = event.currentTarget.contentDocument.querySelector(".main-menu-btn");
    mainMenuButton.onclick = () => {
      navigate("/main-menu-2");
    };
  }

  return (
    <main className="hospital-credentials-screen">
      <iframe
        className="hospital-credentials-frame"
        title="Hospital Credentials"
        srcDoc={credentialsDesign}
        onLoad={initializeFrame}
      />
    </main>
  );
}
