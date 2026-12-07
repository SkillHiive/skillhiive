/**
 * The facts every legal page repeats.
 *
 * Operators: replace every string that starts with UNSET before publishing. The
 * pages show them in the product so they cannot ship silently. `docs/legal/README.md`
 * has the full checklist, and bumping LEGAL_VERSION is what makes a change to these
 * pages visible to people who already agreed to the old ones.
 */
export const LEGAL_VERSION = "2026-12-07";
export const LEGAL_UPDATED = "7 December 2026";

export const LEGAL = {
  product: "SkillHiive",
  /** Registered name of the entity that operates SkillHiive. */
  operator: "UNSET: registered legal name",
  /** Registered address. India's DPDP Act and the EU GDPR both require one. */
  address: "UNSET: registered address, city, state, PIN, India",
  contact: "privacy@skillhiive.com",
  grievance: "grievance@skillhiive.com",
  grievanceOfficer: "UNSET: name of the Grievance Officer",
  dpo: "UNSET: name of the Data Protection Officer, or “not appointed”",
  jurisdiction: "India",
  courts: "UNSET: city",
  minimumAge: 18,
} as const;

/** The pages in the legal centre, in the order the nav shows them. */
export const LEGAL_DOCS = [
  { path: "/terms", label: "Terms" },
  { path: "/privacy", label: "Privacy" },
  { path: "/cookies", label: "Cookies" },
  { path: "/subprocessors", label: "Subprocessors" },
  { path: "/dpa", label: "DPA" },
] as const;
