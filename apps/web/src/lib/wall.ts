import { supabase } from "@/lib/supabase";
import { withTimeout } from "@/lib/load";

/**
 * The Wall: what someone finished, rather than how long they sat down.
 *
 * Hours only ever answered "how much", which serves coders and nobody else, and sits close to the
 * vanity metrics the brief rules out. A piece answers the questions people actually ask: can you
 * finish, how long have you really done this, and is the work yours. So a piece carries its own
 * provenance, and hours appear inside it rather than above it.
 */

export const CRAFTS = ["code", "writing", "design", "audio", "video", "other"] as const;
export type Craft = (typeof CRAFTS)[number];

export const CRAFT_LABEL: Record<Craft, string> = {
  code: "code",
  writing: "writing",
  design: "design",
  audio: "audio",
  video: "video",
  other: "other",
};

export interface Piece {
  id: string;
  /** Only comes back when a piece is read from the table; get_wall does not return it. */
  user_id?: string;
  craft: Craft;
  title: string;
  kind: string | null;
  url: string | null;
  finished_at: string;
  started_on: string | null;
  days: number;
  revisions: number;
  seconds: number;
  is_public: boolean;
  project_id: string | null;
  /** Only ever set when the project is public too, so a private project's name stays home. */
  project_name: string | null;
}

/** Whole weeks from the first day of work to the day it was finished, at least one. */
export function spanWeeks(startedOn: string | null, finishedAt: string): number | null {
  if (!startedOn) return null;
  const start = new Date(`${startedOn}T00:00:00Z`).getTime();
  const end = new Date(finishedAt).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return null;
  return Math.max(1, Math.ceil((end - start) / (7 * 24 * 3600 * 1000)));
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

/**
 * The line under a piece. Only facts we actually have: anything we cannot derive is left out
 * rather than shown as a zero, because a zero reads as a judgement on the work.
 */
export function receipts(piece: Piece): string[] {
  const out: string[] = [];
  const weeks = spanWeeks(piece.started_on, piece.finished_at);
  if (weeks !== null) out.push(plural(weeks, "week"));
  if (piece.days > 0) out.push(plural(piece.days, "day"));
  if (piece.revisions > 0) out.push(plural(piece.revisions, "draft"));
  const hours = Math.round(piece.seconds / 3600);
  if (hours > 0) out.push(`${hours}h`);
  return out;
}

/** The share each craft had of the time, biggest first, as whole percents that total 100. */
export function craftMix(byCraft: Partial<Record<Craft, number>>): { craft: Craft; percent: number }[] {
  const rows = CRAFTS.map((craft) => ({ craft, seconds: byCraft[craft] ?? 0 })).filter((r) => r.seconds > 0);
  const total = rows.reduce((sum, r) => sum + r.seconds, 0);
  if (total <= 0) return [];
  const scaled = rows
    .map((r) => ({ craft: r.craft, exact: (r.seconds / total) * 100 }))
    .sort((a, b) => b.exact - a.exact)
    .map((r) => ({ craft: r.craft, percent: Math.floor(r.exact), rest: r.exact % 1 }));
  // Hand the rounding loss to the biggest remainders so the line always fills exactly.
  let left = 100 - scaled.reduce((sum, r) => sum + r.percent, 0);
  for (const row of [...scaled].sort((a, b) => b.rest - a.rest)) {
    if (left <= 0) break;
    row.percent += 1;
    left -= 1;
  }
  return scaled.filter((r) => r.percent > 0).map(({ craft, percent }) => ({ craft, percent }));
}

/**
 * Languages, and anything else there can be any number of, get a lightness ramp rather than the
 * craft palette: the palette is a fixed set of meanings, and inventing a hue per language would
 * both run out and mean nothing.
 */
export const NEUTRAL_RAMP = ["#9a9a9a", "#7a7a7a", "#5e5e5e", "#484848", "#343434", "#242424"];

/** What a profile shows and in what order. An empty stored layout means these defaults. */
export const DEFAULT_SECTIONS = ["wall", "practice", "projects", "posts"] as const;
export type SectionKey = (typeof DEFAULT_SECTIONS)[number];

export interface ProfileLayout {
  sections: { key: SectionKey; on: boolean }[];
  crafts: Craft[];
  /** The Wall reads in the order the work was done unless its owner groups it by craft. */
  wallBy: "time" | "craft";
  hours: boolean;
}

export function layoutFrom(raw: unknown): ProfileLayout {
  const base: ProfileLayout = {
    sections: DEFAULT_SECTIONS.map((key) => ({ key, on: true })),
    crafts: [...CRAFTS],
    wallBy: "time",
    hours: true,
  };
  if (!raw || typeof raw !== "object") return base;
  const o = raw as Record<string, unknown>;

  if (Array.isArray(o["sections"])) {
    const seen = new Set<string>();
    const ordered: { key: SectionKey; on: boolean }[] = [];
    for (const entry of o["sections"]) {
      const key = (entry as { key?: unknown })?.key;
      if (typeof key !== "string" || seen.has(key)) continue;
      if (!(DEFAULT_SECTIONS as readonly string[]).includes(key)) continue;
      seen.add(key);
      ordered.push({ key: key as SectionKey, on: (entry as { on?: unknown }).on !== false });
    }
    // A section added after this layout was saved is still shown, at the end.
    for (const key of DEFAULT_SECTIONS) if (!seen.has(key)) ordered.push({ key, on: true });
    base.sections = ordered;
  }

  if (Array.isArray(o["crafts"])) {
    const seen = new Set<string>();
    const ordered: Craft[] = [];
    for (const c of o["crafts"]) {
      if (typeof c !== "string" || seen.has(c)) continue;
      if (!(CRAFTS as readonly string[]).includes(c)) continue;
      seen.add(c);
      ordered.push(c as Craft);
    }
    for (const c of CRAFTS) if (!seen.has(c)) ordered.push(c);
    base.crafts = ordered;
  }

  if (o["wallBy"] === "craft") base.wallBy = "craft";
  if (o["hours"] === false) base.hours = false;
  return base;
}

export async function fetchWall(userId: string): Promise<Piece[]> {
  const { data, error } = await withTimeout(supabase.rpc("get_wall", { p_user_id: userId }));
  if (error) throw error;
  return (data ?? []) as Piece[];
}

export async function finishPiece(input: {
  title: string;
  craft: Craft;
  kind?: string | null;
  url?: string | null;
  projectId?: string | null;
}): Promise<string> {
  const { data, error } = await withTimeout(
    supabase.rpc("finish_piece", {
      p_title: input.title,
      p_craft: input.craft,
      p_kind: input.kind ?? null,
      p_url: input.url ?? null,
      p_project_id: input.projectId ?? null,
    }),
  );
  if (error) throw error;
  return data as string;
}

export async function setPieceVisibility(pieceId: string, isPublic: boolean): Promise<void> {
  const { error } = await withTimeout(
    supabase.rpc("set_piece_visibility", { p_piece_id: pieceId, p_is_public: isPublic }),
  );
  if (error) throw error;
}

export async function deletePiece(pieceId: string): Promise<void> {
  const { error } = await withTimeout(supabase.rpc("delete_piece", { p_piece_id: pieceId }));
  if (error) throw error;
}

export async function saveProfileLayout(layout: ProfileLayout): Promise<void> {
  const { error } = await withTimeout(supabase.rpc("set_profile_layout", { p_layout: layout }));
  if (error) throw error;
}
