/**
 * What a page says about itself: its title, its description, the card social platforms show,
 * and the structured data search engines read.
 *
 * Two rules hold this together.
 *
 *   1. Every public page answers "what is this, in one line" with its own words, never a
 *      template shared by a hundred URLs. A profile is a person; a piece is a finished thing.
 *   2. Anything behind sign-in says so, and asks not to be indexed. A social product's search
 *      surface is its public pages, not its app.
 *
 * The origin is read at runtime so a canonical URL is always the host actually serving the
 * page, whether that is www, app, or a preview. `VITE_SITE_URL` wins when it is set.
 */

/** The product lives on its own host; www is the marketing site, built elsewhere. */
const FALLBACK_ORIGIN = "https://space.skillhiive.com";

function resolveOrigin(): string {
  const configured = import.meta.env?.["VITE_SITE_URL"];
  if (typeof configured === "string" && configured.trim()) {
    return configured.trim().replace(/\/+$/, "");
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, "");
  }
  return FALLBACK_ORIGIN;
}

export const siteConfig = {
  name: "SkillHiive",
  tagline: "A place to work",
  description:
    "Real people, real work. Meet builders around the work they finish, work beside them in live rooms, and keep your work moving while you sleep. No algorithm, no ads, no trackers.",
  url: resolveOrigin(),
  /** 1200×630, the size every platform crops least. */
  ogImage: "/og-image.png",
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: "SkillHiive — a place to work",
  twitterHandle: "@skillhiive",
  locale: "en_US",
  themeColor: "#000000",
  organization: {
    name: "SkillHiive",
    url: resolveOrigin(),
    logo: "/logo-512.png",
    sameAs: ["https://github.com/SkillHiive", "https://twitter.com/skillhiive"],
  },
};

export type PageMeta = {
  title: string;
  description: string;
  /** Kept for reference; the live path comes from the router. */
  path?: string;
  /** Canonical path when it differs from the URL, e.g. a username's stored casing. */
  canonicalPath?: string;
  ogType?: "website" | "article" | "profile";
  ogImage?: string;
  ogImageAlt?: string;
  noIndex?: boolean;
  noFollow?: boolean;
  jsonLd?: Record<string, unknown>[];
  article?: { publishedTime?: string; author?: string };
  /** Drives the `profile:username` Open Graph property. */
  profileUsername?: string;
};

/** A description longer than this is cut by every platform anyway, mid-word. */
const DESCRIPTION_MAX = 158;

/** One flowing line, cut at a word boundary, with an ellipsis when it was too long. */
export function clamp(text: string | null | undefined, max = DESCRIPTION_MAX): string {
  const flat = (text ?? "").replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max - 1);
  const boundary = cut.lastIndexOf(" ");
  const kept = (boundary > max * 0.6 ? cut.slice(0, boundary) : cut).replace(/[,;:.\-—]$/, "");
  return `${kept}…`;
}

/** A stored path or an already-absolute URL, as something a crawler can fetch. */
export function absoluteUrl(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  if (/^https?:\/\//i.test(value)) return value;
  return `${siteConfig.url}${value.startsWith("/") ? "" : "/"}${value}`;
}

export function canonicalUrl(pathname: string): string {
  const clean = pathname.replace(/\/+$/, "") || "/";
  return `${siteConfig.url}${clean === "/" ? "/" : clean}`;
}

export function pageTitle(name: string): string {
  return `${name} — ${siteConfig.name}`;
}

// ---------------------------------------------------------------------------
// Structured data
// ---------------------------------------------------------------------------

export function organizationNode(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.organization.name,
    url: siteConfig.url,
    logo: absoluteUrl(siteConfig.organization.logo),
    sameAs: siteConfig.organization.sameAs,
    description: siteConfig.description,
  };
}

export function websiteNode(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: siteConfig.url,
    description: siteConfig.description,
  };
}

export function breadcrumbNode(items: { name: string; path?: string }[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.path ? absoluteUrl(item.path) : undefined,
    })),
  };
}

function personNode(profile: ProfileLike): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.displayname ?? profile.username ?? "A builder",
    alternateName: profile.username ? `@${profile.username}` : undefined,
    description: profile.bio ? clamp(profile.bio, 300) : undefined,
    image: absoluteUrl(profile.avatar),
    url: profilePagePath(profile),
  };
}

// ---------------------------------------------------------------------------
// Pages that are always behind sign-in
// ---------------------------------------------------------------------------

const PRIVATE: Pick<PageMeta, "noIndex" | "noFollow"> = { noIndex: true, noFollow: true };

export const routeMeta: Record<string, PageMeta> = {
  "/": {
    title: "SkillHiive — a place to work",
    description:
      "Real people, real work. Meet builders around the work they finish, work beside them in live rooms, and keep your work moving while you sleep. No algorithm, no ads.",
    path: "/",
    ogType: "website",
    jsonLd: [organizationNode(), websiteNode()],
  },
  "/register": {
    title: "Join SkillHiive — create your account",
    description:
      "Make a profile, show what you have finished, and work beside builders who ship. Free to belong: no algorithm, no ads, no trackers.",
    path: "/register",
    ogType: "website",
  },
  "/login": {
    title: "Sign in — SkillHiive",
    description: "Sign in to your SkillHiive account to open Today, your Feed and your rooms.",
    path: "/login",
    ...PRIVATE,
  },
  "/reset-password": {
    title: "Choose a new password — SkillHiive",
    description: "Set a new password for your SkillHiive account.",
    path: "/reset-password",
    ...PRIVATE,
  },
  "/link": {
    title: "Link Cue — SkillHiive",
    description: "Approve the device that will send your work time to SkillHiive.",
    path: "/link",
    ...PRIVATE,
  },
  "/home": {
    title: "Today — SkillHiive",
    description: "What must happen today, in one place: plan it, focus on it, and capture what you shipped.",
    path: "/home",
    ...PRIVATE,
  },
  "/focus": {
    title: "Focus — SkillHiive",
    description: "One timer, one task, and nothing else on the screen.",
    path: "/focus",
    ...PRIVATE,
  },
  "/projects": {
    title: "Projects — SkillHiive",
    description: "Everything you are building, and the time it has taken.",
    path: "/projects",
    ...PRIVATE,
  },
  "/feed": {
    title: "Feed — SkillHiive",
    description: "What you and your allies have shipped. No strangers, no algorithm.",
    path: "/feed",
    ...PRIVATE,
  },
  "/rooms": {
    title: "Rooms — SkillHiive",
    description: "Work beside your allies in a room with a shared rhythm.",
    path: "/rooms",
    ...PRIVATE,
  },
  "/profile": {
    title: "Your profile — SkillHiive",
    description: "Your profile, your wallet of finished work, and your allies.",
    path: "/profile",
    ...PRIVATE,
  },
  "/notifications": {
    title: "Notifications — SkillHiive",
    description: "Ally requests and new allies.",
    path: "/notifications",
    ...PRIVATE,
  },
  "/settings": {
    title: "Settings — SkillHiive",
    description: "Your SkillHiive settings.",
    path: "/settings",
    ...PRIVATE,
  },
  "/settings/profile": {
    title: "Profile settings — SkillHiive",
    description: "Your name, your username, your avatar and your banner.",
    path: "/settings/profile",
    ...PRIVATE,
  },
  "/settings/trackers": {
    title: "Coding time — SkillHiive",
    description: "Choose where your work time comes from, and whether your profile shows it.",
    path: "/settings/trackers",
    ...PRIVATE,
  },
  "/terms": {
    title: "Terms — SkillHiive",
    description: "The terms of using SkillHiive, in plain language.",
    path: "/terms",
  },
  "/privacy": {
    title: "Privacy — SkillHiive",
    description: "What SkillHiive stores, what it never collects, and how to take your data with you.",
    path: "/privacy",
  },
  "/cookies": {
    title: "Cookies and local storage — SkillHiive",
    description: "Every item SkillHiive keeps in your browser, why it is there, and how long it lasts.",
    path: "/cookies",
  },
  "/subprocessors": {
    title: "Subprocessors — SkillHiive",
    description: "The short list of services that can process personal data for SkillHiive.",
    path: "/subprocessors",
  },
  "/dpa": {
    title: "Data processing addendum — SkillHiive",
    description: "The terms SkillHiive offers when an organisation processes other people's data through the product.",
    path: "/dpa",
  },
};

const NOT_FOUND: PageMeta = {
  title: "Page not found — SkillHiive",
  description: "That page is not here. The Feed and the profiles are.",
  noIndex: true,
};

// ---------------------------------------------------------------------------
// Pages whose metadata depends on what they load
// ---------------------------------------------------------------------------

export interface ProfileLike {
  id: string;
  username: string | null;
  displayname: string | null;
  bio: string | null;
  avatar: string | null;
}

function profilePagePath(profile: ProfileLike): string | undefined {
  return profile.username ? `/p/${encodeURIComponent(profile.username)}` : undefined;
}

export function profileMeta(profile: ProfileLike): PageMeta {
  const handle = profile.username ? `@${profile.username}` : null;
  const name = profile.displayname ?? handle ?? "A builder";
  const path = profilePagePath(profile);
  const bio = profile.bio?.trim();

  return {
    title: pageTitle(handle ? `${name} (${handle})` : name),
    description: bio
      ? clamp(`${bio} — ${name} on SkillHiive.`)
      : clamp(`${name} on SkillHiive: the work they finished, the projects behind it, and the time it took.`),
    canonicalPath: path,
    ogType: "profile",
    ogImage: profile.avatar ?? undefined,
    ogImageAlt: `${name} on SkillHiive`,
    profileUsername: profile.username ?? undefined,
    jsonLd: [personNode(profile)],
  };
}

export interface PostLike {
  id: string;
  caption: string | null;
  created_at: string;
  author?: { username: string | null; avatar: string | null } | null;
  project?: { title: string; description: string | null } | null;
  images?: string[];
}

export function postMeta(post: PostLike): PageMeta {
  const author = post.author?.username ? `@${post.author.username}` : "Someone";
  const project = post.project;
  const caption = post.caption?.trim() ?? "";
  const headline = project?.title ?? clamp(caption.split("\n")[0], 70);
  const image = post.images?.[0];

  return {
    title: headline ? pageTitle(headline) : pageTitle(`A post by ${author}`),
    description: clamp(
      caption || project?.description || `A post by ${author} on SkillHiive: work they shipped, shared with their allies.`,
    ),
    canonicalPath: `/post/${post.id}`,
    ogType: "article",
    ogImage: image ?? post.author?.avatar ?? undefined,
    ogImageAlt: headline ? `${headline} on SkillHiive` : `A post by ${author} on SkillHiive`,
    article: { publishedTime: post.created_at, author },
    // A post is readable by the author and their allies, not by the open web.
    noIndex: true,
  };
}

export interface PieceLike {
  id: string;
  title: string;
  craft: string;
  kind: string | null;
  url: string | null;
  finished_at: string;
  started_on: string | null;
  days: number;
  revisions: number;
  seconds: number;
  is_public: boolean;
}

export function pieceMeta(piece: PieceLike): PageMeta {
  const finished = new Date(piece.finished_at);
  const when = Number.isFinite(finished.getTime())
    ? finished.toLocaleDateString("en-GB", { month: "long", year: "numeric" })
    : null;
  const facts: string[] = [];
  if (piece.days > 0) facts.push(`${piece.days} ${piece.days === 1 ? "day" : "days"} of work`);
  if (piece.revisions > 0) facts.push(`${piece.revisions} ${piece.revisions === 1 ? "draft" : "drafts"}`);
  const hours = Math.round(piece.seconds / 3600);
  if (hours > 0) facts.push(`${hours}h at it`);

  const kind = piece.kind ?? piece.craft;
  return {
    title: pageTitle(piece.title),
    description: clamp(
      [
        `A ${kind} finished${when ? ` in ${when}` : ""} on SkillHiive.`,
        facts.length > 0 ? facts.join(", ") + "." : "",
      ]
        .filter(Boolean)
        .join(" "),
    ),
    canonicalPath: `/piece/${piece.id}`,
    ogType: "article",
    ogImageAlt: `${piece.title} on SkillHiive`,
    article: { publishedTime: piece.finished_at },
    // A piece that is not on its owner's Wall has no public page.
    noIndex: !piece.is_public,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "CreativeWork",
        name: piece.title,
        genre: kind,
        url: absoluteUrl(`/piece/${piece.id}`),
        dateCreated: piece.finished_at,
        sameAs: piece.url ?? undefined,
      },
    ],
  };
}

export interface ProjectLike {
  name: string;
  description: string | null;
  created_at: string;
  owner_username: string | null;
  total_minutes: number;
  total_sessions: number;
  shipped_count: number;
}

export function projectMeta(project: ProjectLike): PageMeta {
  const owner = project.owner_username ? `@${project.owner_username}` : null;
  const facts = [
    project.total_sessions > 0 ? `${project.total_sessions} ${project.total_sessions === 1 ? "session" : "sessions"}` : "",
    project.shipped_count > 0 ? `${project.shipped_count} shipped` : "",
  ].filter(Boolean);

  return {
    title: pageTitle(project.name),
    description: clamp(
      project.description ||
        `${project.name}${owner ? ` by ${owner}` : ""} on SkillHiive${facts.length > 0 ? `: ${facts.join(", ")}` : ""}.`,
    ),
    canonicalPath: undefined,
    ogType: "article",
    article: { publishedTime: project.created_at, author: owner ?? undefined },
  };
}

// ---------------------------------------------------------------------------
// Route fallbacks
// ---------------------------------------------------------------------------

const DYNAMIC_ROUTES: Array<{ pattern: RegExp; meta: PageMeta }> = [
  {
    pattern: /^\/p\/([^/]+)$/,
    meta: {
      title: pageTitle("Profile"),
      description: "A builder's finished work, the projects behind it, and the time it took.",
      ogType: "profile",
    },
  },
  {
    pattern: /^\/piece\/([^/]+)$/,
    meta: {
      title: pageTitle("A finished piece"),
      description: "One finished thing, and what it took, on SkillHiive.",
      ogType: "article",
    },
  },
  {
    pattern: /^\/projects\/([^/]+)$/,
    meta: {
      title: pageTitle("A project"),
      description: "A project on SkillHiive: what it is, and the time it has taken.",
      ogType: "article",
    },
  },
  {
    pattern: /^\/post\/([^/]+)$/,
    meta: {
      title: pageTitle("A post"),
      description: "A post shared with allies on SkillHiive.",
      ...PRIVATE,
    },
  },
  {
    pattern: /^\/profile\/([^/]+)$/,
    meta: {
      title: pageTitle("A profile"),
      description: "A builder on SkillHiive.",
      ...PRIVATE,
    },
  },
  {
    pattern: /^\/rooms\/([^/]+)$/,
    meta: {
      title: pageTitle("A room"),
      description: "A live work room on SkillHiive.",
      ...PRIVATE,
    },
  },
];

export function getPageMeta(pathname: string): PageMeta {
  const exact = routeMeta[pathname];
  if (exact) return exact;

  for (const route of DYNAMIC_ROUTES) {
    if (route.pattern.test(pathname)) return route.meta;
  }

  return NOT_FOUND;
}

export function generateJsonLd(schemas: Record<string, unknown>[]): string {
  // `<` is escaped so a caption containing "</script>" cannot close the tag it sits in.
  return JSON.stringify(schemas, null, 2).replace(/</g, "\\u003c");
}
