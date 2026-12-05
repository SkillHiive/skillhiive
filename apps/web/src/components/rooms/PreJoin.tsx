import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronUp, Mic, MicOff, SwitchCamera, Video, VideoOff } from "lucide-react";
import { Button, Text } from "@skillhiive/ui";
import { useTokens } from "@/theme";
import { Avatar } from "@/components/ui/Avatar";
import { BackLink } from "@/components/ui/BackLink";
import { PhaseRing } from "@/components/rooms/PhaseRing";
import { DeviceMenu } from "@/components/rooms/DeviceMenu";
import { useServerPhase } from "@/hooks/useServerPhase";
import { useDevices } from "@/hooks/useMediaDevices";
import { clockLabel, MONO, ROOM_CAP } from "@/lib/room";

/** What the pre-join screen brings into the room: whether the camera starts on, and from where. */
export interface PreJoinChoice {
  withCam: boolean;
  frontCam: boolean;
  micDeviceId: string | null;
  camDeviceId: string | null;
}

interface PreJoinProps {
  roomName: string;
  username: string;
  avatar: string | null;
  /** People inside right now, or null while the rooms list loads (or the room isn't open yet). */
  count: number | null;
  sessionStartedAt: string | null;
  clockOffsetMs: number;
  onJoin: (choice: PreJoinChoice) => void;
}

/** Before joining: your camera, which devices it comes from, the room's clock and how full it is. */
export function PreJoin({ roomName, username, avatar, count, sessionStartedAt, clockOffsetMs, onJoin }: PreJoinProps) {
  const { colors, radii, spacing } = useTokens();
  const phase = useServerPhase(sessionStartedAt, clockOffsetMs);
  const full = count !== null && count >= ROOM_CAP;

  const hasCamera = typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
  const [camOn, setCamOn] = useState(hasCamera);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [blocked, setBlocked] = useState(!hasCamera);
  const [canFlip, setCanFlip] = useState(false);
  const [micDeviceId, setMicDeviceId] = useState<string | null>(null);
  const [camDeviceId, setCamDeviceId] = useState<string | null>(null);
  const [menu, setMenu] = useState<"mic" | "cam" | null>(null);
  const { devices: micDevices, reveal: revealMics } = useDevices("audioinput");
  const { devices: camDevices, refresh: refreshCams } = useDevices("videoinput");
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  /**
   * Which request for the camera is the one we still want. Asking takes as long as the person takes
   * to answer the browser, and they can leave, flip or switch the camera off in the meantime. Any
   * stream that arrives from an older request is handed straight back, or the camera stays on with
   * nobody holding it and only a reload turns the light off.
   */
  const wantedRef = useRef(0);

  const stopPreview = useCallback(() => {
    wantedRef.current++;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const startPreview = useCallback(
    async (facingMode: "user" | "environment", deviceId: string | null = null) => {
      stopPreview();
      const wanted = ++wantedRef.current;
      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: deviceId ? { deviceId: { exact: deviceId } } : { facingMode },
            audio: false,
          });
        } catch (e) {
          // The camera they picked has gone since the list was read; use what the browser offers.
          if (!deviceId) throw e;
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode }, audio: false });
        }
        // They changed their mind while the browser was asking, so let the device go.
        if (wanted !== wantedRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return false;
        }
        streamRef.current = stream;
        setBlocked(false);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
        // Labels and the full device list only show up once a camera has been allowed.
        const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
        setCanFlip(devices.filter((d) => d.kind === "videoinput").length > 1);
        refreshCams();
        return true;
      } catch {
        setBlocked(true);
        return false;
      }
    },
    [stopPreview, refreshCams],
  );

  useEffect(() => {
    if (!hasCamera) return;
    void startPreview("user").then((ok) => !ok && setCamOn(false));
    return () => stopPreview();
  }, [hasCamera, startPreview, stopPreview]);

  async function toggleCamera() {
    if (camOn) {
      stopPreview();
      setCamOn(false);
    } else {
      setCamOn(await startPreview(facing, camDeviceId));
    }
  }

  async function flipCamera() {
    const next = facing === "user" ? "environment" : "user";
    setFacing(next);
    // Flip is the other side of the camera in use, so a camera picked by name gives way.
    setCamDeviceId(null);
    if (camOn) await startPreview(next);
  }

  function pickCamera(id: string) {
    setMenu(null);
    setCamDeviceId(id);
    // A camera that is off stays off; the room opens it on this device when it joins.
    if (camOn) void startPreview(facing, id);
  }

  function pickMic(id: string) {
    setMenu(null);
    setMicDeviceId(id);
  }

  function join() {
    // The room opens its own camera; let go of the preview first so the device is free.
    stopPreview();
    onJoin({ withCam: camOn, frontCam: camDeviceId ? true : facing === "user", micDeviceId, camDeviceId });
  }

  const pill: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: 48,
    height: 48,
    borderRadius: radii.pill,
    border: `1px solid ${colors.border.subtle}`,
    background: colors.surface.primary,
    color: colors.text.primary,
    cursor: "pointer",
  };

  const arrow: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: 26,
    height: 48,
    padding: 0,
    border: "none",
    background: "transparent",
    color: colors.text.tertiary,
    cursor: "pointer",
  };

  // The menu sits above its button, unlike the control bar's, which sits above the whole bar.
  // Centred with `translate`, not `transform`, so the entrance animation cannot move it.
  const dropup: React.CSSProperties = {
    position: "absolute",
    bottom: "calc(100% + 8px)",
    left: "50%",
    translate: "-50% 0",
  };

  return (
    <div
      className="ui-page"
      style={{
        minHeight: "100dvh",
        background: colors.surface.primary,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: `${spacing.base}px`,
        boxSizing: "border-box",
      }}
    >
      <div style={{ width: "100%", maxWidth: 520, display: "flex", flexDirection: "column", gap: spacing.lg }}>
        <BackLink to="/rooms" label="Rooms" className="w-fit" />

        <div style={{ display: "flex", alignItems: "center", gap: spacing.md }}>
          <PhaseRing phase={phase.phase} progress={phase.progress} size={40} stroke={4} />
          <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
            <Text variant="title" weight={800} style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {roomName}
            </Text>
            <span style={{ fontFamily: MONO, fontSize: 12, color: colors.text.tertiary, display: "flex", gap: 6 }}>
              <span style={{ color: phase.phase === "focus" ? colors.text.skillhive : colors.text.secondary }}>
                {count === null && phase.phase === "waiting" ? "new" : phase.phase}
              </span>
              {phase.phase !== "waiting" && (
                <span style={{ fontVariantNumeric: "tabular-nums" }}>{clockLabel(phase.remainingSeconds)}</span>
              )}
            </span>
          </div>
          {count !== null && (
            <span style={{ fontFamily: MONO, fontSize: 12, color: full ? colors.text.primary : colors.text.tertiary }}>
              {full ? "full" : `${count}/${ROOM_CAP}`}
            </span>
          )}
        </div>

        <div
          style={{
            position: "relative",
            width: "100%",
            aspectRatio: "4 / 3",
            borderRadius: radii.xxl,
            overflow: "hidden",
            background: colors.surface.sunken,
            border: `1px solid ${colors.border.subtle}`,
          }}
        >
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            aria-label="Your camera"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transform: facing === "user" && !camDeviceId ? "scaleX(-1)" : "none",
              display: camOn ? "block" : "none",
            }}
          />
          {!camOn && (
            <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>
              <Avatar source={avatar} name={username} size={88} />
            </div>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: spacing.sm }}>
          <div role="group" aria-label="Camera" style={{ position: "relative", display: "flex", alignItems: "center" }}>
            <button
              type="button"
              className="ui-press"
              onClick={() => void toggleCamera()}
              disabled={!hasCamera}
              aria-label={camOn ? "Turn camera off" : "Turn camera on"}
              aria-pressed={camOn}
              title={blocked && !camOn ? "Camera blocked" : undefined}
              style={{ ...pill, color: camOn ? colors.text.primary : colors.text.tertiary }}
            >
              {camOn ? <Video size={18} /> : <VideoOff size={18} />}
            </button>
            <button
              type="button"
              className="ui-press"
              onClick={() => setMenu((open) => (open === "cam" ? null : "cam"))}
              aria-label="Choose camera"
              aria-haspopup="menu"
              aria-expanded={menu === "cam"}
              style={arrow}
            >
              <ChevronUp size={14} aria-hidden="true" />
            </button>
            {menu === "cam" && (
              <DeviceMenu
                label="Camera"
                devices={camDevices}
                activeId={camDeviceId ?? camDevices[0]?.id ?? "default"}
                onPick={pickCamera}
                onClose={() => setMenu(null)}
                style={dropup}
              />
            )}
          </div>
          {canFlip && camOn && !camDeviceId && (
            <button type="button" className="ui-press" onClick={() => void flipCamera()} aria-label="Switch camera" style={pill}>
              <SwitchCamera size={18} />
            </button>
          )}
          <div role="group" aria-label="Microphone" style={{ position: "relative", display: "flex", alignItems: "center" }}>
            {/* The mic is not a choice here: it opens for everyone at the break. Which one opens is. */}
            <span
              role="img"
              aria-label={phase.micAllowed ? "Mic open, it is the break" : "Mic opens at the break"}
              title={phase.micAllowed ? "Break: mic open" : "Mic opens at the break"}
              style={{ ...pill, cursor: "default", color: phase.micAllowed ? colors.text.primary : colors.text.tertiary, opacity: 0.8 }}
            >
              {phase.micAllowed ? <Mic size={18} /> : <MicOff size={18} />}
            </span>
            <button
              type="button"
              className="ui-press"
              onClick={() => setMenu((open) => (open === "mic" ? null : "mic"))}
              aria-label="Choose microphone"
              aria-haspopup="menu"
              aria-expanded={menu === "mic"}
              style={arrow}
            >
              <ChevronUp size={14} aria-hidden="true" />
            </button>
            {menu === "mic" && (
              <DeviceMenu
                label="Microphone"
                devices={micDevices}
                activeId={micDeviceId ?? micDevices[0]?.id ?? "default"}
                reveal={revealMics}
                onPick={pickMic}
                onClose={() => setMenu(null)}
                style={dropup}
              />
            )}
          </div>
        </div>

        <Button label={full ? "Full" : "Join"} size="lg" fullWidth disabled={full} onClick={join} />
      </div>
    </div>
  );
}
