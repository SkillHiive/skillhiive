import { describe, expect, it } from "vitest";
import { firstRunLine } from "./firstRun";

const base = { sessions: 0, tasks: 0, openRooms: 3, focusMinutes: 50, breakMinutes: 10 };

describe("what a newcomer is told", () => {
  it("says what the clock is, and what is happening right now", () => {
    expect(firstRunLine(base)).toBe("Rooms run on one clock: 50 minutes of focus, then 10 to talk. 3 are open now.");
  });

  it("counts one room as one", () => {
    expect(firstRunLine({ ...base, openRooms: 1 })).toContain("One is open now.");
  });

  it("offers the empty floor rather than apologising for it", () => {
    expect(firstRunLine({ ...base, openRooms: 0 })).toContain("None are open, so the first one is yours.");
  });

  it("takes the minutes from the clock, so the words cannot drift from the timer", () => {
    expect(firstRunLine({ ...base, focusMinutes: 25, breakMinutes: 5 })).toContain("25 minutes of focus, then 5 to talk");
  });
});

describe("when it stops", () => {
  it("stops for good once they have worked once", () => {
    expect(firstRunLine({ ...base, sessions: 1 })).toBeNull();
  });

  it("stops for someone who has planned their day, who is not standing in the doorway", () => {
    expect(firstRunLine({ ...base, tasks: 2 })).toBeNull();
  });

  it("says nothing while it does not know, rather than greeting a regular", () => {
    expect(firstRunLine({ ...base, sessions: null })).toBeNull();
  });
});
