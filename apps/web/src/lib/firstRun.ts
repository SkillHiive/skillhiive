/**
 * What someone is told the first time, and when to stop telling them.
 *
 * Not a tour and not a tooltip. The rule the brief sets is to show state rather than explain it, so
 * the one thing a newcomer genuinely cannot work out is said once, in the place it matters, as a
 * fact about what is happening right now.
 *
 * It is a condition, not a flag. Nothing is stored and nothing is dismissed: it is true until they
 * have worked once, and then it is false forever, by itself. A remembered "seen it" would need
 * client storage we are not allowed, and would go stale the day the thing it described changed.
 */

export interface FirstRunInput {
  /** Focus sessions ever. Null while it is still unknown, which says nothing either way. */
  sessions: number | null;
  /** Tasks written down today. Somebody who has planned their day is not standing in the doorway. */
  tasks: number;
  /** Rooms with people in them right now. */
  openRooms: number;
  focusMinutes: number;
  breakMinutes: number;
}

/**
 * The line for Home, or null when there is nothing to say. Null is the normal answer: this is true
 * for a few minutes of someone's life and false for the rest of it.
 */
export function firstRunLine(input: FirstRunInput): string | null {
  const { sessions, tasks, openRooms, focusMinutes, breakMinutes } = input;
  if (sessions === null) return null;
  if (sessions > 0 || tasks > 0) return null;

  const clock = `Rooms run on one clock: ${focusMinutes} minutes of focus, then ${breakMinutes} to talk.`;
  if (openRooms <= 0) return `${clock} None are open, so the first one is yours.`;
  if (openRooms === 1) return `${clock} One is open now.`;
  return `${clock} ${openRooms} are open now.`;
}
