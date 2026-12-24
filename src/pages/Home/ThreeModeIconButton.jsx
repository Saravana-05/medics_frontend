import { useState } from "react";

const ICON_FAMILIES = {
  go: "13_Go_1F",
  refresh: "15_Refresh_2G",
  browse: "18_Browse_3H",
  copy: "19_Copy_3D",
  list: "23_List_3F",
  options: "25_Options_3B",
  previous: "27_Previous_3E",
};

export default function ThreeModeIconButton({
  family,
  type = "button",
  id,
  title,
  ariaLabel,
  disabled = false,
  active = false,
  onClick,
}) {
  const [pressed, setPressed] = useState(false);
  const mode = disabled ? "Disabled" : active || pressed ? "Active" : "Enabled";
  const icon = ICON_FAMILIES[family];

  return (
    <button
      type={type}
      id={id}
      title={title}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onClick}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onKeyDown={event => {
        if (event.key === "Enter" || event.key === " ") setPressed(true);
      }}
      onKeyUp={() => setPressed(false)}
      onBlur={() => setPressed(false)}
      style={{
        width: 30,
        height: 30,
        minWidth: 30,
        minHeight: 30,
        padding: 0,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flex: "none",
        boxSizing: "border-box",
        border: 0,
        borderRadius: 0,
        background: "transparent",
        boxShadow: "none",
        opacity: disabled ? 0.42 : 1,
        filter: disabled ? "saturate(0.55) brightness(0.95)" : "none",
        cursor: disabled ? "not-allowed" : "pointer",
        pointerEvents: disabled ? "none" : "auto",
      }}
    >
      <img
        src={`/icons/${icon}_${mode} (1).webp`}
        alt=""
        width="30"
        height="30"
        style={{ objectFit: "contain" }}
        draggable="false"
      />
    </button>
  );
}
