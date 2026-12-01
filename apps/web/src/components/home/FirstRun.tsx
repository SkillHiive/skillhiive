import { Text } from "@skillhiive/ui";
import { BREAK_MS, FOCUS_MS } from "@/hooks/sessionPhase";
import { firstRunLine } from "@/lib/firstRun";
import { useTokens } from "@/theme";

/**
 * The one thing a newcomer cannot work out on their own: the room's clock is not theirs, it is
 * already running, and it is shared with whoever is in there.
 *
 * It sits above the card that starts a room, so it reads as the explanation of the button rather
 * than a second button. There is nothing to dismiss and no next step: it is gone the moment they
 * have worked once.
 */
export function FirstRun({ sessions, tasks, openRooms }: { sessions: number | null; tasks: number; openRooms: number }) {
  const { colors, spacing } = useTokens();
  const line = firstRunLine({
    sessions,
    tasks,
    openRooms,
    focusMinutes: Math.round(FOCUS_MS / 60000),
    breakMinutes: Math.round(BREAK_MS / 60000),
  });
  if (!line) return null;

  return (
    <div className="ui-rise" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <Text
        variant="caption"
        tone="tertiary"
        style={{ fontFamily: "ui-monospace, monospace", textTransform: "uppercase", letterSpacing: 2 }}
      >
        new here
      </Text>
      <Text variant="body" tone="secondary" style={{ maxWidth: "52ch", marginBottom: spacing.xs, color: colors.text.secondary }}>
        {line}
      </Text>
    </div>
  );
}
