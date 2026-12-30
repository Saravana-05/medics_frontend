import { useEffect, useRef, useState } from "react";

export default function CredentialIconButton({
  label,
  icon,
  active = false,
  activeWhenDisabled = false,
  disabled = false,
  pressed,
  onClick,
  className = "",
  type = "button",
}) {
  const [held, setHeld] = useState(false);
  const hoverTargetRef = useRef(null);
  const mode = active || (held && !disabled)
    ? "Active"
    : disabled
      ? (activeWhenDisabled ? "Active" : "Disabled")
      : "Enabled";
  const artwork = "Enabled";
  const title = `${label}${mode === "Enabled" ? "" : `-${mode}`}`;

  useEffect(() => {
    if (!disabled) return undefined;
    const target = document.createElement("span");
    target.hidden = true;
    target.style.cssText = "position:fixed;z-index:30001;cursor:not-allowed;pointer-events:auto";
    const showTooltip = event => {
      const rect = hoverTargetRef.current?.getBoundingClientRect();
      if (!rect || event.clientX < rect.left || event.clientX >= rect.right
        || event.clientY < rect.top || event.clientY >= rect.bottom) {
        target.hidden = true;
        return;
      }
      target.title = title;
      Object.assign(target.style, {
        left: `${rect.left}px`,
        top: `${rect.top}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
      });
      target.hidden = false;
    };
    const hideTooltip = () => { target.hidden = true; };
    document.body.appendChild(target);
    document.addEventListener("pointermove", showTooltip, true);
    document.addEventListener("pointerleave", hideTooltip, true);
    return () => {
      document.removeEventListener("pointermove", showTooltip, true);
      document.removeEventListener("pointerleave", hideTooltip, true);
      target.remove();
    };
  }, [disabled, title]);

  return (
    <button
      ref={hoverTargetRef}
      type={type}
      className={`opa-credential-icon-button ${className}${mode === "Active" ? " action-active" : ""}`}
      title={title}
      aria-label={title}
      aria-disabled={disabled ? "true" : undefined}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      onPointerDown={() => setHeld(true)}
      onPointerUp={() => setHeld(false)}
      onPointerLeave={() => setHeld(false)}
      onPointerCancel={() => setHeld(false)}
      onKeyDown={event => {
        if (event.key === "Enter" || event.key === " ") setHeld(true);
      }}
      onKeyUp={() => setHeld(false)}
      onBlur={() => setHeld(false)}
    >
      <img
        src={`/icons/${icon}_${artwork}.png`}
        alt=""
        width="30"
        height="30"
        draggable="false"
        aria-hidden="true"
      />
    </button>
  );
}
