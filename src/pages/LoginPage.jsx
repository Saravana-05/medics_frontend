// src/pages/LoginPage.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginSetup, loginUser } from "../services/loginService";
import LoginUI from "../components/Login/LoginUI";
import { findHospitalByUsername } from "../services/hospitalRegistry";

// How long the animated success popup stays up before redirecting.
const SUCCESS_POPUP_MS = 1400;

export default function LoginPage({ onLogin }) {
  const navigate = useNavigate();
  const [clientId, setClientId] = useState("");
  const [desktop, setDesktop] = useState(import.meta.env.MODE === "desktop");
  // Pre-filled with the demo doctor login so the form works out of the box —
  // no separate quick-login tiles needed.
  const [username, setUsername] = useState("opdesk@gmail.com");
  const [password, setPassword] = useState("Password@123");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [focusEmail, setFocusEmail] = useState(false);
  const [focusPwd, setFocusPwd] = useState(false);
  const currentYear = new Date().getFullYear();

  useEffect(() => {
    let active = true;
    loginSetup().then(setup => {
      if (!active || (!setup.desktop && import.meta.env.MODE !== "desktop")) return;
      setDesktop(true);
      setClientId(setup.client_id || "");
      if (!setup.client_id) setError("No Client ID configured for this desktop.");
    }).catch(() => {
      if (active && import.meta.env.MODE === "desktop") setError("Cannot load desktop Client ID.");
    });
    return () => { active = false; };
  }, []);

  // Logs the user in immediately (so the rest of the app already has the
  // session) but delays navigation behind the animated success popup.
  const completeLogin = user => {
    onLogin(user, rememberMe);
    setLoading(false);
    setShowSuccess(true);
    setTimeout(() => navigate("/welcome", { replace: true }), SUCCESS_POPUP_MS);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const id = clientId.trim();
    if (!id) {
      setError("Client ID is required.");
      setLoading(false);
      return;
    }

    // Existing browser-only registrations use their generated hospital ID.
    const hospital = !desktop && /^HOSP-\d+$/i.test(id) && findHospitalByUsername(username);
    if (hospital && hospital.id.toLowerCase() === id.toLowerCase() && hospital.password === password) {
      completeLogin({
        id: hospital.id, client_id: hospital.id, name: hospital.adminName,
        email: hospital.username, role: "doctor", roleName: hospital.hospitalName,
      });
      return;
    }

    try {
      const user = await loginUser(id, username.trim(), password);
      completeLogin(user);
    } catch (failure) {
      setError(failure.response ? "Invalid Client ID, email or password." : "Cannot reach the login service.");
      setLoading(false);
    }
  };

  return (
    <LoginUI
      clientId={clientId}
      setClientId={setClientId}
      desktop={desktop}
      username={username}
      setUsername={setUsername}
      password={password}
      setPassword={setPassword}
      showPwd={showPwd}
      setShowPwd={setShowPwd}
      error={error}
      loading={loading}
      showSuccess={showSuccess}
      rememberMe={rememberMe}
      setRememberMe={setRememberMe}
      focusEmail={focusEmail}
      setFocusEmail={setFocusEmail}
      focusPwd={focusPwd}
      setFocusPwd={setFocusPwd}
      handleSubmit={handleSubmit}
      currentYear={currentYear}
    />
  );
}
