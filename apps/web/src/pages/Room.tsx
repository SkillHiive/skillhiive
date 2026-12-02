import { useEffect, useRef } from "react";
import { Navigate, useLocation, useParams } from "react-router";
import { useProfile } from "@/hooks/useProfile";
import { useActiveRooms } from "@/hooks/useActiveRooms";
import { useRoomCall } from "@/hooks/roomCall";
import { lastClockOffset, roomSlug } from "@/lib/room";
import { PreJoin } from "@/components/rooms/PreJoin";

/**
 * `/rooms/:roomName`: the pre-join screen, then the room. The call itself lives above the routes
 * (RoomCallProvider), so it keeps going when you open another page; here it shows full size.
 * Old free-text links move to the name the token server accepts.
 */
export default function RoomRoute() {
  const { roomName = "" } = useParams<{ roomName: string }>();
  const slug = roomSlug(roomName);
  const call = useRoomCall();
  const location = useLocation();
  // Home's "start in a room" sends the task along in the navigation, never in storage.
  const sent = (location.state as { task?: { text?: unknown } } | null)?.task;
  const task = typeof sent?.text === "string" && sent.text.trim() ? { text: sent.text } : null;
  const inThisRoom = call.active?.roomName === slug;
  const { profile } = useProfile();
  const { rooms } = useActiveRooms(!inThisRoom);

  // Whether the call has ever been in this room while this page has been open. Recorded after the
  // render that saw it, so the render where the call clears still knows it was there.
  const wasInThisRoom = useRef(false);
  useEffect(() => {
    if (inThisRoom) wasInThisRoom.current = true;
  }, [inThisRoom]);

  if (!slug) return <Navigate to="/rooms" replace />;
  if (slug !== roomName) return <Navigate to={`/rooms/${encodeURIComponent(slug)}`} replace />;
  // The call draws the room over this page.
  if (inThisRoom) return null;
  // Somebody who has just left does not want to be offered the door again, and the pre-join
  // screen opens the camera as it mounts, which is how leaving a room turned the camera back on.
  // Reading a ref while rendering is usually unsafe because the value can differ between the two
  // renders React may do. This one is only ever written in an effect and only ever goes false to
  // true, so both renders read the same thing.
  // eslint-disable-next-line react-hooks/refs
  if (wasInThisRoom.current) return <Navigate to="/rooms" replace />;

  const listed = rooms.find((r) => r.room_name === slug) ?? null;
  return (
    <PreJoin
      key={slug}
      roomName={slug}
      username={profile?.username ?? ""}
      avatar={profile?.avatar ?? null}
      count={listed?.participant_count ?? null}
      sessionStartedAt={listed?.session_started_at ?? null}
      clockOffsetMs={lastClockOffset()}
      onJoin={(withCam, frontCam) => call.start({ roomName: slug, withCam, frontCam, task })}
    />
  );
}
