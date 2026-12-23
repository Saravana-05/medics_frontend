// src/pages/LoginPage.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginUser } from "../services/loginService";
import LoginUI from "../components/Login/LoginUI";
import { findHospitalByUsername } from "../services/hospitalRegistry";

// How long the animated success popup stays up before redirecting.
const SUCCESS_POPUP_MS = 1400;

export default function LoginPage({ onLogin }) {
  const navigate = useNavigate();
  // Pre-filled with the demo doctor login so the form works out of the box —
  // no separate quick-login tiles needed.
  const [username, setUsername] = useState("opdesk@gmail.com");
  const [password, setPassword] = useState("Password@123");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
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

    const hospital = findHospitalByUsername(username.trim());
    if (hospital && hospital.password === password) {
      completeLogin({
        id: hospital.id, name: hospital.adminName,
        username: hospital.username, role: "doctor", roleName: hospital.hospitalName,
      });
      return;
    }

    try {
      const user = await loginUser(username.trim(), password);
      completeLogin(user);
    } catch (failure) {
      const status = failure.response?.status;
      if (status === 401) setError("Invalid username or password.");
      else if (status === 422) setError("The login service rejected the form. Check the required fields and API configuration.");
      else setError(status ? `Login failed (HTTP ${status}). Please try again.` : "Cannot reach the login service.");
      setLoading(false);
    }
  };

  return (
    <LoginUI
      clientId={import.meta.env.VITE_CLIENT_ID || ""}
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
      handleSubmit={handleSubmit}
    />
  );
}
