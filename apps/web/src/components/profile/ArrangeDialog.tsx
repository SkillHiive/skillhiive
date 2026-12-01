import { useState } from "react";
import { Dialog, DialogPanel, DialogTitle, Transition, TransitionChild } from "@headlessui/react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/lib/toast";
import { loadErrorMessage } from "@/lib/load";
import { saveProfileLayout, type ProfileLayout, type SectionKey } from "@/lib/wall";
import { useTokens } from "@/theme";

const SECTION_LABEL: Record<SectionKey, { name: string; note: string }> = {
  wall: { name: "Wall", note: "what you finished" },
  practice: { name: "Practice", note: "the year, and the mix" },
  projects: { name: "Projects", note: "what you are in the middle of" },
  posts: { name: "Posts", note: "what you put in Space" },
};

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}

/**
 * The shape of a profile belongs to the person whose profile it is.
 *
 * Order is changed with the arrows rather than by dragging: dragging needs a pointer, and this is
 * the one screen where someone decides what the world sees of them.
 *
 * Crafts cannot be hidden here, only ordered. Hiding a craft would be another way of saying what
 * each piece already says for itself, and two switches for one thing is how they end up disagreeing.
 */
export function ArrangeDialog({
  open,
  onClose,
  layout,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  layout: ProfileLayout;
  onSaved: (layout: ProfileLayout) => void;
}) {
  const { colors, radii, spacing } = useTokens();
  const toast = useToast();
  const [draft, setDraft] = useState<ProfileLayout>(layout);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      await saveProfileLayout(draft);
      onSaved(draft);
      onClose();
    } catch (e) {
      toast(loadErrorMessage(e, "that"), { tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  const rowStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: spacing.sm,
    background: colors.surface.secondary,
    border: `1px solid ${colors.border.subtle}`,
    borderRadius: radii.lg,
    padding: "11px 12px",
  };

  const moveSection = (i: number, by: number) =>
    setDraft({ ...draft, sections: move(draft.sections, i, i + by) });

  return (
    <Transition show={open} appear>
      <Dialog onClose={onClose} className="relative z-[1150]">
        <TransitionChild>
          <div
            aria-hidden="true"
            className="fixed inset-0 bg-black/50 transition-opacity duration-[var(--dur-sheet)] ease-[var(--ease-ui)] data-[closed]:opacity-0"
          />
        </TransitionChild>
        <div className="fixed inset-0 flex items-end justify-center overflow-y-auto sm:items-center sm:p-4">
          <TransitionChild>
            <DialogPanel className="w-full max-w-[480px] rounded-t-3xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-primary)] p-5 transition duration-[var(--dur-sheet)] ease-[var(--ease-ui)] data-[closed]:translate-y-4 data-[closed]:opacity-0 sm:rounded-3xl">
              <DialogTitle as="h2" style={{ margin: 0, fontSize: 24, lineHeight: "30px", letterSpacing: -0.6, fontWeight: 800 }}>
                Arrange
              </DialogTitle>
              <Text variant="bodySm" tone="tertiary" style={{ display: "block", marginTop: 4 }}>
                Anything hidden stays yours. Nobody is told it is there.
              </Text>

              <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: spacing.lg }}>
                {draft.sections.map((section, i) => {
                  const meta = SECTION_LABEL[section.key];
                  return (
                    <div key={section.key} style={{ ...rowStyle, opacity: section.on ? 1 : 0.45 }}>
                      <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
                        <Nudge
                          label={`Move ${meta.name} up`}
                          icon={<ChevronUp size={16} />}
                          disabled={i === 0}
                          onClick={() => moveSection(i, -1)}
                        />
                        <Nudge
                          label={`Move ${meta.name} down`}
                          icon={<ChevronDown size={16} />}
                          disabled={i === draft.sections.length - 1}
                          onClick={() => moveSection(i, 1)}
                        />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <Text variant="body" weight={600} style={{ display: "block" }}>
                          {meta.name}
                        </Text>
                        <Text variant="caption" tone="tertiary" style={{ fontFamily: "ui-monospace, monospace" }}>
                          {meta.note}
                        </Text>
                      </div>
                      <Toggle
                        on={section.on}
                        label={`${meta.name}, ${section.on ? "shown" : "hidden"}`}
                        onClick={() =>
                          setDraft({
                            ...draft,
                            sections: draft.sections.map((s) =>
                              s.key === section.key ? { ...s, on: !s.on } : s,
                            ),
                          })
                        }
                      />
                    </div>
                  );
                })}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: spacing.lg }}>
                <Text variant="caption" tone="tertiary" style={{ fontFamily: "ui-monospace, monospace", textTransform: "uppercase", letterSpacing: 2 }}>
                  the wall reads
                </Text>
                <div style={{ display: "flex", gap: 6 }}>
                  {(["time", "craft"] as const).map((by) => (
                    <button
                      key={by}
                      type="button"
                      aria-pressed={draft.wallBy === by}
                      onClick={() => setDraft({ ...draft, wallBy: by })}
                      className="ui-press"
                      style={{
                        fontFamily: "ui-monospace, monospace",
                        fontSize: 12,
                        padding: "7px 13px",
                        borderRadius: radii.pill,
                        border: `1px solid ${draft.wallBy === by ? colors.border.strong : colors.border.subtle}`,
                        background: "transparent",
                        color: draft.wallBy === by ? colors.text.primary : colors.text.tertiary,
                        cursor: "pointer",
                      }}
                    >
                      {by === "time" ? "in the order you made it" : "grouped by craft"}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ ...rowStyle, marginTop: spacing.md, opacity: draft.hours ? 1 : 0.45 }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <Text variant="body" weight={600} style={{ display: "block" }}>
                    Hours
                  </Text>
                  <Text variant="caption" tone="tertiary" style={{ fontFamily: "ui-monospace, monospace" }}>
                    the total, under the year
                  </Text>
                </div>
                <Toggle
                  on={draft.hours}
                  label={`Hours, ${draft.hours ? "shown" : "hidden"}`}
                  onClick={() => setDraft({ ...draft, hours: !draft.hours })}
                />
              </div>

              <div style={{ display: "flex", gap: spacing.sm, marginTop: spacing.xl }}>
                <Button label="Cancel" variant="secondary" onClick={onClose} disabled={busy} />
                <Button label="Save" onClick={() => void save()} loading={busy} disabled={busy} style={{ marginLeft: "auto" }} />
              </div>
            </DialogPanel>
          </TransitionChild>
        </div>
      </Dialog>
    </Transition>
  );
}

function Nudge({
  label,
  icon,
  disabled,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  disabled: boolean;
  onClick: () => void;
}) {
  const { colors } = useTokens();
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: 26,
        height: 19,
        border: 0,
        background: "transparent",
        color: disabled ? colors.border.subtle : colors.text.tertiary,
        cursor: disabled ? "default" : "pointer",
      }}
    >
      {icon}
    </button>
  );
}

/** Being seen is the default here, not a prize, so nothing is painted in the accent. */
function Toggle({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  const { colors, radii } = useTokens();
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={onClick}
      className="ui-press"
      style={{
        marginLeft: "auto",
        fontFamily: "ui-monospace, monospace",
        fontSize: 11,
        padding: "5px 12px",
        borderRadius: radii.pill,
        border: `1px solid ${on ? colors.border.strong : colors.border.subtle}`,
        background: "transparent",
        color: on ? colors.text.primary : colors.text.tertiary,
        cursor: "pointer",
      }}
    >
      {on ? "shown" : "hidden"}
    </button>
  );
}
