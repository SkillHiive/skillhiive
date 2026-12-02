import { describe, expect, it } from "vitest";
import { fitWithin, MAX_UPLOAD_EDGE } from "./uploadImage";

describe("sizing a picture for upload", () => {
  it("leaves a picture that is already small enough alone", () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });

  it("brings the longest edge down and keeps the shape", () => {
    // A phone photo, landscape.
    expect(fitWithin(4032, 3024)).toEqual({ width: 1600, height: 1200 });
    // The same photo held upright.
    expect(fitWithin(3024, 4032)).toEqual({ width: 1200, height: 1600 });
  });

  it("measures the longest edge, whichever way round it is", () => {
    expect(fitWithin(4000, 500).width).toBe(MAX_UPLOAD_EDGE);
    expect(fitWithin(500, 4000).height).toBe(MAX_UPLOAD_EDGE);
  });

  it("never collapses a long thin picture to nothing", () => {
    const out = fitWithin(8000, 3);
    expect(out.width).toBe(MAX_UPLOAD_EDGE);
    expect(out.height).toBeGreaterThanOrEqual(1);
  });

  it("says nothing rather than guessing when there is no picture", () => {
    expect(fitWithin(0, 0)).toEqual({ width: 0, height: 0 });
  });
});
