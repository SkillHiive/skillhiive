import { useTokens } from "@/theme";
import { Text } from "@skillhiive/ui";

export interface MixRow {
  label: string;
  percent: number;
  color: string;
}

/**
 * What the time went into, in one line.
 *
 * Four rows of bar, label and percent was a lot of furniture for one fact, and read as four
 * separate comparisons rather than one whole. The segments are ordered largest first so the key
 * below reads in the same order as the line above it.
 */
export function MixLine({ rows, label }: { rows: MixRow[]; label?: string }) {
  const { colors, spacing } = useTokens();
  if (rows.length === 0) return null;

  return (
    <div style={{ marginTop: spacing.lg }}>
      {label && (
        <Text
          variant="caption"
          tone="tertiary"
          style={{ fontFamily: "ui-monospace, monospace", display: "block", marginBottom: spacing.sm }}
        >
          {label}
        </Text>
      )}
      <div style={{ display: "flex", gap: 2, height: 12 }} role="img" aria-label={rows.map((r) => `${r.label} ${r.percent}%`).join(", ")}>
        {rows.map((row, i) => (
          <span
            key={row.label}
            title={`${row.label} ${row.percent}%`}
            style={{
              width: `${row.percent}%`,
              background: row.color,
              borderRadius:
                rows.length === 1
                  ? 999
                  : i === 0
                    ? "999px 2px 2px 999px"
                    : i === rows.length - 1
                      ? "2px 999px 999px 2px"
                      : 2,
            }}
          />
        ))}
      </div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: `6px ${spacing.lg}px`,
          marginTop: spacing.sm,
          fontFamily: "ui-monospace, monospace",
          fontSize: 11,
          color: colors.text.tertiary,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {rows.map((row) => (
          <span key={row.label}>
            <span
              aria-hidden="true"
              style={{
                display: "inline-block",
                width: 8,
                height: 8,
                borderRadius: 2,
                background: row.color,
                marginRight: 7,
                verticalAlign: "middle",
              }}
            />
            {row.label} {row.percent}
          </span>
        ))}
      </div>
    </div>
  );
}
