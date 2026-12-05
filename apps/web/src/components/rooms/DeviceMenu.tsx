import { useEffect, useRef } from "react";
import { Check } from "lucide-react";
import { useTokens } from "@/theme";
import type { DeviceOption } from "@/hooks/useMediaDevices";

/**
 * The drop-up a microphone, camera or speaker button opens: every device of that kind, a tick
 * beside the one in use. It closes on a pick, a click elsewhere or Escape.
 *
 * With no `style` it sits just above the room's control bar, which is where its buttons are.
 */
export function DeviceMenu({
  label,
  devices,
  activeId,
  onPick,
  onClose,
  reveal,
  style,
}: {
  label: string;
  devices: DeviceOption[];
  activeId: string;
  onPick: (id: string) => void;
  onClose: () => void;
  /** Ask the browser for names the first time the menu opens, then list again. */
  reveal?: () => void;
  style?: React.CSSProperties;
}) {
  const { colors, radii } = useTokens();
  const ref = useRef<HTMLDivElement>(null);
  // Only on the first open: the names it brings back are kept by the list from then on.
  const revealRef = useRef(reveal);
  useEffect(() => {
    revealRef.current?.();
  }, []);

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div
      ref={ref}
      role="menu"
      aria-label={label}
      className="ui-rise"
      style={{
        position: "fixed",
        bottom: 84,
        left: "50%",
        // Centred with `translate`, not `transform`: the entrance animates transform, and the two
        // would fight, leaving the panel half a width off until the animation ended.
        translate: "-50% 0",
        minWidth: 220,
        maxWidth: "calc(100vw - 24px)",
        maxHeight: 260,
        overflowY: "auto",
        padding: 6,
        borderRadius: radii.lg,
        background: colors.surface.raised,
        border: `1px solid ${colors.border.strong}`,
        boxShadow: "0 12px 40px rgba(0,0,0,0.25)",
        zIndex: 1200,
        boxSizing: "border-box",
        ...style,
      }}
    >
      {devices.length === 0 && (
        <div style={{ padding: "10px 12px", fontSize: 13, color: colors.text.tertiary }}>No devices found</div>
      )}
      {devices.map((d) => (
        <button
          key={d.id}
          type="button"
          role="menuitemradio"
          aria-checked={d.id === activeId}
          onClick={() => onPick(d.id)}
          className="ui-press"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            width: "100%",
            padding: "10px 12px",
            border: "none",
            borderRadius: radii.md,
            background: "transparent",
            color: colors.text.primary,
            fontSize: 13,
            fontWeight: d.id === activeId ? 700 : 500,
            textAlign: "left",
            cursor: "pointer",
            fontFamily: "inherit",
          }}
        >
          <Check size={14} style={{ opacity: d.id === activeId ? 1 : 0, flexShrink: 0 }} aria-hidden="true" />
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.name}</span>
        </button>
      ))}
    </div>
  );
}
