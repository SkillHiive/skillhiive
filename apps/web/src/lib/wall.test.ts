import { describe, expect, it, vi } from "vitest";

// Only the pure helpers are under test here, but the module they live in reaches the Supabase
// client, which builds itself at import time and needs env vars CI has no reason to hold.
vi.mock("@/lib/supabase", () => ({ supabase: {} }));

import { craftMix, layoutFrom, receipts, spanWeeks, type Piece } from "./wall";

function piece(over: Partial<Piece> = {}): Piece {
  return {
    id: "p1",
    craft: "writing",
    title: "The Long Quiet",
    kind: "essay",
    url: null,
    finished_at: "2026-10-12T00:00:00.000Z",
    started_on: "2026-09-01",
    days: 19,
    revisions: 5,
    seconds: 31 * 3600,
    is_public: true,
    project_id: null,
    project_name: null,
    ...over,
  };
}

describe("a piece's span", () => {
  it("counts whole weeks from the first day of work to the day it was finished", () => {
    expect(spanWeeks("2026-09-01", "2026-10-12T00:00:00.000Z")).toBe(6);
  });

  it("is at least a week, because work done inside one week still took a week", () => {
    expect(spanWeeks("2026-09-01", "2026-09-01T18:00:00.000Z")).toBe(1);
  });

  it("is unknown when nothing says when it started", () => {
    expect(spanWeeks(null, "2026-10-12T00:00:00.000Z")).toBeNull();
  });

  it("is unknown rather than negative when the dates disagree", () => {
    expect(spanWeeks("2026-10-12", "2026-09-01T00:00:00.000Z")).toBeNull();
  });
});

describe("the line under a piece", () => {
  it("reads as the facts we have", () => {
    expect(receipts(piece())).toEqual(["6 weeks", "19 days", "5 drafts", "31h"]);
  });

  it("leaves out what we cannot derive instead of showing a zero", () => {
    // A zero reads as a judgement on the work. A piece with no project simply says less.
    expect(receipts(piece({ started_on: null, days: 0, revisions: 0, seconds: 0 }))).toEqual([]);
  });

  it("counts one of a thing properly", () => {
    const r = receipts(piece({ started_on: "2026-10-10", days: 1, revisions: 1, seconds: 0 }));
    expect(r).toEqual(["1 week", "1 day", "1 draft"]);
  });
});

describe("the mix", () => {
  it("is ordered biggest first and totals exactly a hundred", () => {
    const rows = craftMix({ code: 4700, writing: 2800, design: 1700, audio: 800 });
    expect(rows.map((r) => r.craft)).toEqual(["code", "writing", "design", "audio"]);
    expect(rows.reduce((sum, r) => sum + r.percent, 0)).toBe(100);
  });

  it("still totals a hundred when the shares do not divide evenly", () => {
    const rows = craftMix({ code: 1, writing: 1, design: 1 });
    expect(rows.reduce((sum, r) => sum + r.percent, 0)).toBe(100);
  });

  it("says nothing when no time has been recorded", () => {
    expect(craftMix({})).toEqual([]);
    expect(craftMix({ code: 0 })).toEqual([]);
  });
});

describe("a profile's layout", () => {
  it("falls back to showing everything, in the order we chose", () => {
    const l = layoutFrom(null);
    expect(l.sections.map((s) => s.key)).toEqual(["wall", "practice", "projects", "posts"]);
    expect(l.sections.every((s) => s.on)).toBe(true);
    expect(l.wallBy).toBe("time");
  });

  it("keeps the owner's order and what they hid", () => {
    const l = layoutFrom({
      sections: [
        { key: "practice", on: true },
        { key: "wall", on: false },
      ],
      wallBy: "craft",
      hours: false,
    });
    expect(l.sections[0]!.key).toBe("practice");
    expect(l.sections[1]!.on).toBe(false);
    expect(l.wallBy).toBe("craft");
    expect(l.hours).toBe(false);
  });

  it("shows a section added after the layout was saved, rather than dropping it", () => {
    const l = layoutFrom({ sections: [{ key: "posts", on: true }] });
    expect(l.sections.map((s) => s.key)).toEqual(["posts", "wall", "practice", "projects"]);
    expect(l.sections.every((s) => s.on)).toBe(true);
  });

  it("ignores junk rather than breaking the page", () => {
    const l = layoutFrom({ sections: [{ key: "nope" }, 7, null, { key: "wall", on: false }], crafts: ["zzz", "writing"] });
    expect(l.sections[0]!.key).toBe("wall");
    expect(l.sections[0]!.on).toBe(false);
    expect(l.crafts[0]).toBe("writing");
    expect(l.crafts).toHaveLength(6);
  });
});
