import fs from "fs";
import path from "path";

/**
 * The sitemap and robots.txt, written at build time.
 *
 * Only pages that are public and worth indexing are listed. The app's own surfaces (Today, the
 * Feed, rooms, settings) are disallowed and marked noindex by the client as well, so the two
 * never disagree. Profiles and pieces are public but cannot be enumerated without a database
 * query at build time, so they are left to be discovered through links.
 */
/** The app's own host. www is the Astro marketing site, with its own sitemap. */
const SITE_URL = (process.env.VITE_SITE_URL || "https://space.skillhiive.com").replace(/\/+$/, "");

const staticRoutes = [
  { path: "/", changefreq: "weekly", priority: 1.0 },
  { path: "/register", changefreq: "monthly", priority: 0.7 },
  { path: "/terms", changefreq: "yearly", priority: 0.2 },
  { path: "/privacy", changefreq: "yearly", priority: 0.2 },
  { path: "/cookies", changefreq: "yearly", priority: 0.2 },
  { path: "/subprocessors", changefreq: "yearly", priority: 0.2 },
  { path: "/dpa", changefreq: "yearly", priority: 0.2 },
];

const lastmod = new Date().toISOString().split("T")[0];

function generateSitemap() {
  const urls = staticRoutes.map((route) => {
    return `  <url>
    <loc>${SITE_URL}${route.path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>`;
  });

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>`;

  const publicDir = path.resolve("public");
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }

  fs.writeFileSync(path.join(publicDir, "sitemap.xml"), sitemap);
  console.log("✅ sitemap.xml generated at public/sitemap.xml");
}

function generateRobots() {
  const robots = `# SkillHiive robots.txt
User-agent: *
Allow: /

# Behind sign-in: nothing here is a public page
Disallow: /home
Disallow: /feed
Disallow: /focus
Disallow: /rooms
Disallow: /profile
Disallow: /notifications
Disallow: /settings
Disallow: /post/
Disallow: /login
Disallow: /reset-password
Disallow: /link

# The Projects list is the owner's app page; /projects/<id> is a public project
Disallow: /projects$

Sitemap: ${SITE_URL}/sitemap.xml
`;

  fs.writeFileSync(path.join(path.resolve("public"), "robots.txt"), robots);
  console.log("✅ robots.txt generated at public/robots.txt");
}

generateSitemap();
generateRobots();
