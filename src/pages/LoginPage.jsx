// src/pages/LoginPage.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import LoginUI from "../components/Login/LoginUI";
import { findHospitalByUsername } from "../services/hospitalRegistry";

const HARDCODED_CREDENTIALS = {
  "opdesk@gmail.com": {
    password: "Password@123",
    role: "doctor",
    name: "Dr. Aravind Kumar",
    roleName: "OP Desk"
  },
  "frontdesk@gmail.com": {
    password: "Password@123",
    role: "office",
    name: "Priya Subramanian",
    roleName: "Front Desk"
  },
  "platformdesk@gmail.com": {
    password: "Password@123",
    role: "platform",
    name: "Platform Admin",
    roleName: "Platform Desk"
  }
};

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

    const userCred = HARDCODED_CREDENTIALS[username.trim()];
    const hospital = !userCred ? findHospitalByUsername(username.trim()) : null;
    if (userCred && userCred.password === password) {
      completeLogin({
        id: `hardcoded-${Date.now()}`,
        name: userCred.name,
        username: username.trim(),
        email: username.trim(),
        role: userCred.role,
        roleName: userCred.roleName,
      });
    } else if (hospital && hospital.password === password) {
      completeLogin({
        id: hospital.id, name: hospital.adminName,
        username: hospital.username, role: "doctor", roleName: hospital.hospitalName,
      });
    } else {
      setError("Invalid username or password.");
      setLoading(false);
    }
  };

  return (
    <LoginUI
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
