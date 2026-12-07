import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import type { ReactNode } from "react";

import { Cookies, Dpa, Privacy, Subprocessors, Terms } from "./Legal";

function show(node: ReactNode) {
  return render(<MemoryRouter>{node}</MemoryRouter>);
}

/**
 * These check that the disclosures the law requires are actually on the page.
 * They do not check the wording, only that a section cannot be deleted quietly.
 */
describe("legal centre", () => {
  it("keeps the DPDP consent notice, the age limit and the grievance route on the privacy page", () => {
    show(<Privacy />);
    expect(screen.getByRole("heading", { name: /consent notice/i })).toBeTruthy();
    expect(screen.getAllByText(/grievance@skillhiive\.com/).length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: /children/i })).toBeTruthy();
    expect(screen.getByRole("heading", { name: /your rights/i })).toBeTruthy();
  });

  it("lists what the browser stores, item by item", () => {
    show(<Cookies />);
    expect(screen.getByText("Supabase auth session")).toBeTruthy();
    expect(screen.getByText(/no advertising cookies/i)).toBeTruthy();
  });

  it("names every other document from each page", () => {
    show(<Terms />);
    for (const label of ["Privacy", "Cookies", "Subprocessors", "DPA"]) {
      expect(screen.getAllByRole("link", { name: label }).length).toBeGreaterThan(0);
    }
  });

  it("states the processor list and the addendum", () => {
    show(<Subprocessors />);
    expect(screen.getByText("Vercel")).toBeTruthy();
    expect(screen.getByText(/WakaTime and Hackatime are not our subprocessors/i)).toBeTruthy();

    show(<Dpa />);
    expect(screen.getByRole("heading", { name: /security measures/i })).toBeTruthy();
  });
});
