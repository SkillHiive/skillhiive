import { Text } from "@skillhiive/ui";
import { useTokens } from "@/theme";
import { PieceCard } from "./PieceCard";
import { CRAFT_LABEL, type Craft, type Piece, type ProfileLayout } from "@/lib/wall";

function Grid({ pieces, showPrivate }: { pieces: Piece[]; showPrivate?: boolean }) {
  const { spacing } = useTokens();
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
        gap: spacing.md,
      }}
    >
      {pieces.map((p) => (
        <PieceCard key={p.id} piece={p} showPrivate={showPrivate} />
      ))}
    </div>
  );
}

/**
 * What someone made.
 *
 * It reads in the order the work was done unless its owner groups it by craft, because grouping
 * leaves most people with several nearly empty sections and hides the thing worth seeing, which
 * is that they shipped a logo in March and an essay in April.
 *
 * Someone who has finished nothing yet is not broken, so a visitor sees no Wall at all and the
 * owner is told plainly, without a prompt to go and make something.
 */
export function Wall({
  pieces,
  layout,
  isOwn,
}: {
  pieces: Piece[];
  layout: ProfileLayout;
  isOwn: boolean;
}) {
  const { colors, spacing } = useTokens();

  if (pieces.length === 0) {
    if (!isOwn) return null;
    return (
      <Text variant="bodySm" tone="tertiary">
        Nothing finished yet.
      </Text>
    );
  }

  if (layout.wallBy === "time") {
    return <Grid pieces={pieces} showPrivate={isOwn} />;
  }

  const byCraft = layout.crafts
    .map((craft: Craft) => ({ craft, items: pieces.filter((p) => p.craft === craft) }))
    .filter((group) => group.items.length > 0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: spacing.xl }}>
      {byCraft.map((group) => (
        <div key={group.craft}>
          <Text
            variant="caption"
            tone="tertiary"
            style={{
              fontFamily: "ui-monospace, monospace",
              textTransform: "uppercase",
              letterSpacing: 2,
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginBottom: spacing.sm,
            }}
          >
            <span
              aria-hidden="true"
              style={{ width: 8, height: 8, borderRadius: 2, background: colors.craft[group.craft] }}
            />
            {CRAFT_LABEL[group.craft]}
          </Text>
          <Grid pieces={group.items} showPrivate={isOwn} />
        </div>
      ))}
    </div>
  );
}
