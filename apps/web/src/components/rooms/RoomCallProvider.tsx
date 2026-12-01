import { lazy, Suspense, useCallback, useMemo, useState, type ReactNode } from "react";
import { RoomCallContext, type RoomCallRequest } from "@/hooks/roomCall";

/**
 * The room, and the LiveKit client with it, arrives when someone opens one.
 *
 * This provider sits above every page so a room survives moving around the app, but it holds
 * nothing until `active` is set. Importing the call directly put the whole LiveKit client in the
 * first chunk every visitor downloads, including people reading the landing page who will never
 * open a room.
 */
const RoomCall = lazy(() => import("./RoomCall").then((m) => ({ default: m.RoomCall })));

/**
 * Keeps the room connected while you move around the app. The room page shows it full size;
 * anywhere else it floats, and it pops out into its own window when the tab is hidden.
 */
export function RoomCallProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<RoomCallRequest | null>(null);
  const start = useCallback((request: RoomCallRequest) => setActive(request), []);
  const end = useCallback(() => setActive(null), []);
  const value = useMemo(() => ({ active, start, end }), [active, start, end]);
  return (
    <RoomCallContext.Provider value={value}>
      {children}
      {/* A new room remounts the call, which leaves the old one (and saves its time) first. */}
      {active && (
        <Suspense fallback={null}>
          <RoomCall key={active.roomName} request={active} onEnded={end} />
        </Suspense>
      )}
    </RoomCallContext.Provider>
  );
}
