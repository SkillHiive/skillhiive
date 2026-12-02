import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import RoomRoute from "./Room";

// The pre-join screen opens the camera as it mounts, which is the whole point of this test, so it
// stands in as a marker here rather than asking a test runner for a webcam.
vi.mock("@/components/rooms/PreJoin", () => ({
  PreJoin: () => <div data-testid="prejoin" />,
}));
vi.mock("@/lib/supabase", () => ({ supabase: {} }));
vi.mock("@/hooks/useProfile", () => ({ useProfile: () => ({ profile: { username: "rohan", avatar: null } }) }));
vi.mock("@/hooks/useActiveRooms", () => ({ useActiveRooms: () => ({ rooms: [] }) }));

let active: { roomName: string } | null = null;
vi.mock("@/hooks/roomCall", () => ({
  useRoomCall: () => ({ active, start: vi.fn(), end: vi.fn() }),
}));

function show() {
  return render(
    <MemoryRouter initialEntries={["/rooms/deep-work"]}>
      <Routes>
        <Route path="/rooms/:roomName" element={<RoomRoute />} />
        <Route path="/rooms" element={<div data-testid="rooms-list" />} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  active = null;
});

describe("the room's own page", () => {
  it("offers the way in when there is no call", () => {
    show();
    expect(screen.getByTestId("prejoin")).toBeTruthy();
  });

  it("gets out of the way while the call is in this room", () => {
    active = { roomName: "deep-work" };
    show();
    expect(screen.queryByTestId("prejoin")).toBeNull();
  });

  it("does not offer the door again to somebody who has just left", () => {
    // Leaving clears the call, and this page used to answer that by mounting the pre-join screen,
    // which opened the camera again for as long as the navigation away took. Seconds after
    // leaving a room, with the camera off throughout the call, the light came back on.
    active = { roomName: "deep-work" };
    const { rerender } = show();
    expect(screen.queryByTestId("prejoin")).toBeNull();

    active = null;
    rerender(
      <MemoryRouter initialEntries={["/rooms/deep-work"]}>
        <Routes>
          <Route path="/rooms/:roomName" element={<RoomRoute />} />
          <Route path="/rooms" element={<div data-testid="rooms-list" />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.queryByTestId("prejoin")).toBeNull();
  });
});
