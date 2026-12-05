import { useCallback, useEffect, useState } from "react";

export interface DeviceOption {
  id: string;
  name: string;
}

/** Speakers only exist where the browser can actually route a stream to one of them. */
function canRouteOutput(): boolean {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.enumerateDevices) return false;
  return typeof HTMLMediaElement !== "undefined" && "setSinkId" in HTMLMediaElement.prototype;
}

/** The browser hides device names until that kind has been allowed once; name what we can. */
function nameFor(kind: MediaDeviceKind, device: MediaDeviceInfo, index: number): string {
  if (device.label) return device.label;
  if (device.deviceId === "default") return "System default";
  if (kind === "audioinput") return `Microphone ${index + 1}`;
  if (kind === "videoinput") return `Camera ${index + 1}`;
  return `Speaker ${index + 1}`;
}

/**
 * The microphones, cameras or speakers this browser offers, kept current as devices are plugged
 * in and out. `reveal` asks for the device once so the list comes back with its real names.
 */
export function useDevices(kind: MediaDeviceKind) {
  const [devices, setDevices] = useState<DeviceOption[]>([]);
  const supported = kind !== "audiooutput" || canRouteOutput();

  const refresh = useCallback(() => {
    if (!supported || typeof navigator === "undefined") return;
    const md = navigator.mediaDevices;
    if (!md?.enumerateDevices) return;
    void md
      .enumerateDevices()
      .then((all) => {
        const seen = new Set<string>();
        const list: DeviceOption[] = [];
        for (const device of all) {
          if (device.kind !== kind || !device.deviceId || seen.has(device.deviceId)) continue;
          seen.add(device.deviceId);
          list.push({ id: device.deviceId, name: nameFor(kind, device, list.length) });
        }
        setDevices(list);
      })
      .catch(() => {});
  }, [kind, supported]);

  useEffect(() => {
    refresh();
    if (typeof navigator === "undefined") return;
    const md = navigator.mediaDevices;
    md?.addEventListener?.("devicechange", refresh);
    return () => md?.removeEventListener?.("devicechange", refresh);
  }, [refresh]);

  const reveal = useCallback(async () => {
    if (!supported || typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia(kind === "videoinput" ? { video: true } : { audio: true });
      stream.getTracks().forEach((t) => t.stop());
    } catch {
      // Refused or unavailable: the list stays as it is.
    }
    refresh();
  }, [kind, supported, refresh]);

  return { devices, refresh, reveal };
}
