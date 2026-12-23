import "./superPassword.css";

export function submitSuperPasswordOnEnter(event) {
  if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
  event.preventDefault();
  event.currentTarget.form?.requestSubmit();
}

export default function SuperPasswordButton({ validated, disabled }) {
  return <button type="submit" className="super-password-go" disabled={disabled || validated}
    title={validated ? "Super Password validated" : "Validate Super Password"}
    aria-label={validated ? "Super Password validated" : "Validate Super Password"}>
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {validated ? <path d="m5 12 5 5 9-10"/> : <path d="M4 12h15m-6-6 6 6-6 6"/>}
    </svg>
  </button>;
}
