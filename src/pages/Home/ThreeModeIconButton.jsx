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

const ICON_LABELS = {
  go: "Go",
  refresh: "Refresh",
  browse: "Browse",
  copy: "Copy",
  list: "Show List",
  options: "Options",
  previous: "Previous",
};

export default function ThreeModeIconButton({
  family,
  type = "button",
  id,
  disabled = false,
  active = false,
  activeWhenDisabled = false,
  onClick,
}) {
  const [pressed, setPressed] = useState(false);
  const mode = disabled ? (activeWhenDisabled ? "Active" : "Disabled") : active || pressed ? "Active" : "Enabled";
  const icon = ICON_FAMILIES[family];
  const label = ICON_LABELS[family] + (mode === "Enabled" ? "" : "-" + mode);

  const button = (
    <button
      type={type}
      id={id}
      title={label}
      aria-label={label}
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
        opacity: 1,
        filter: "none",
        cursor: disabled ? "not-allowed" : "pointer",
        pointerEvents: disabled ? "none" : "auto",
      }}
    >
      <img
        src={`/icons/${icon}_${mode}.png`}
        alt=""
        width="30"
        height="30"
        style={{ objectFit: "contain" }}
        draggable="false"
      />
    </button>
  );

  return (
    <span
      title={label}
      style={{ display: "inline-flex", flex: "none", cursor: disabled ? "not-allowed" : "pointer", pointerEvents: "auto" }}
    >
      {button}
    </span>
  );
}
