import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router";
import {
  absoluteUrl,
  canonicalUrl,
  generateJsonLd,
  getPageMeta,
  siteConfig,
  type PageMeta,
} from "@/lib/seo";

/**
 * Everything a page puts in `<head>`: the title, the description, the card a link unfurls into,
 * the canonical URL, and the structured data a search engine reads.
 *
 * The route supplies sensible defaults (lib/seo.ts); a page that has loaded real data passes its
 * own `meta` and wins, because it renders later in the tree.
 */
export default function SEO({ meta = {} }: { meta?: Partial<PageMeta> }) {
  const location = useLocation();
  const route = getPageMeta(location.pathname);

  const title = meta.title ?? route.title;
  const description = meta.description ?? route.description;
  const ogType = meta.ogType ?? route.ogType ?? "website";
  const canonical = canonicalUrl(meta.canonicalPath ?? location.pathname);

  const imagePath = meta.ogImage ?? route.ogImage ?? siteConfig.ogImage;
  const image = absoluteUrl(imagePath) ?? absoluteUrl(siteConfig.ogImage)!;
  const imageIsSiteCard = imagePath === siteConfig.ogImage;
  const imageAlt = meta.ogImageAlt ?? route.ogImageAlt ?? siteConfig.ogImageAlt;

  const noIndex = meta.noIndex ?? route.noIndex ?? false;
  const noFollow = meta.noFollow ?? route.noFollow ?? false;
  // Rich results only matter where the page is indexable; on a noindex page they are noise.
  const robots = [
    noIndex ? "noindex" : "index",
    noFollow ? "nofollow" : "follow",
    ...(noIndex ? [] : ["max-image-preview:large", "max-snippet:-1"]),
  ].join(", ");

  const article = meta.article ?? route.article;
  const profileUsername = meta.profileUsername ?? route.profileUsername;
  const jsonLd = meta.jsonLd ?? route.jsonLd ?? [];

  return (
    <Helmet>
      <html lang="en" />
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta name="robots" content={robots} />
      <link rel="canonical" href={canonical} />

      <meta property="og:type" content={ogType} />
      <meta property="og:site_name" content={siteConfig.name} />
      <meta property="og:locale" content={siteConfig.locale} />
      <meta property="og:url" content={canonical} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image} />
      <meta property="og:image:alt" content={imageAlt} />
      {imageIsSiteCard && <meta property="og:image:width" content={String(siteConfig.ogImageWidth)} />}
      {imageIsSiteCard && <meta property="og:image:height" content={String(siteConfig.ogImageHeight)} />}
      {ogType === "article" && article?.publishedTime && (
        <meta property="article:published_time" content={article.publishedTime} />
      )}
      {ogType === "article" && article?.author && <meta property="article:author" content={article.author} />}
      {ogType === "profile" && profileUsername && (
        <meta property="profile:username" content={profileUsername} />
      )}

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:site" content={siteConfig.twitterHandle} />
      <meta name="twitter:url" content={canonical} />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />
      <meta name="twitter:image:alt" content={imageAlt} />

      <meta name="theme-color" content={siteConfig.themeColor} />

      {jsonLd.length > 0 && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: generateJsonLd(jsonLd) }} />
      )}
    </Helmet>
  );
}
