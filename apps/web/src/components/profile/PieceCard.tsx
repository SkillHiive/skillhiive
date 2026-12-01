import { Link } from "react-router";
import { Lock } from "lucide-react";
import { Text } from "@skillhiive/ui";
import { useTokens } from "@/theme";
import { receipts, type Piece } from "@/lib/wall";

/** Just the site, so a long link does not shout over the title. */
function host(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

/**
 * One finished thing.
 *
 * There is no artefact here yet: a piece carries no image, so the plate shows what kind of thing
 * it is rather than a stand-in picture of it. A fake preview would say less than the word does.
 */
export function PieceCard({ piece, showPrivate }: { piece: Piece; showPrivate?: boolean }) {
  const { colors, radii, spacing } = useTokens();
  const facts = receipts(piece);
  const site = piece.url ? host(piece.url) : null;

  return (
    <Link
      to={`/piece/${piece.id}`}
      className="ui-lift block overflow-hidden border border-[var(--color-border-subtle)] no-underline"
      style={{ background: colors.surface.primary, borderRadius: radii.xl }}
    >
      {/* The craft, as a hairline. Colour belongs to the craft wherever it appears. */}
      <div style={{ height: 3, background: colors.craft[piece.craft] }} aria-hidden="true" />
      <div
        style={{
          height: 88,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: colors.surface.secondary,
          borderBottom: `1px solid ${colors.border.subtle}`,
        }}
      >
        <Text
          variant="caption"
          tone="tertiary"
          style={{ fontFamily: "ui-monospace, monospace", textTransform: "uppercase", letterSpacing: 3 }}
        >
          {piece.kind ?? piece.craft}
        </Text>
      </div>

      <div style={{ padding: spacing.base }}>
        <div style={{ display: "flex", alignItems: "center", gap: spacing.xs, minWidth: 0 }}>
          <Text as="h3" variant="subtitle" numberOfLines={2} style={{ margin: 0, flex: 1, minWidth: 0 }}>
            {piece.title}
          </Text>
          {showPrivate && !piece.is_public && (
            <Lock size={13} aria-label="Only you" style={{ flexShrink: 0, color: colors.text.tertiary }} />
          )}
        </div>

        {site && (
          <Text
            variant="caption"
            tone="secondary"
            style={{ fontFamily: "ui-monospace, monospace", display: "block", marginTop: 3 }}
          >
            {site}
          </Text>
        )}

        {facts.length > 0 && (
          <Text
            variant="caption"
            tone="tertiary"
            style={{
              fontFamily: "ui-monospace, monospace",
              display: "block",
              marginTop: spacing.sm,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {facts.join(" · ")}
          </Text>
        )}
      </div>
    </Link>
  );
}
