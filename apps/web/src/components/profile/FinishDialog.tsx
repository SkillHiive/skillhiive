import { useState } from "react";
import { Dialog, DialogPanel, DialogTitle, Transition, TransitionChild } from "@headlessui/react";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/lib/toast";
import { loadErrorMessage } from "@/lib/load";
import { CRAFTS, CRAFT_LABEL, finishPiece, type Craft } from "@/lib/wall";
import { useTokens } from "@/theme";

/**
 * Marking something finished.
 *
 * It asks only for what a person knows: what it is, what to call it, and where it went. Everything
 * measurable is read from the project, because a number someone types is a timesheet.
 *
 * Finishing is not publishing. A new piece is private, and goes on the Wall by its own separate
 * act, so nothing becomes visible as a side effect of saying "done".
 */
export function FinishDialog({
  open,
  onClose,
  onFinished,
  projectId,
  projectName,
  defaultCraft = "code",
}: {
  open: boolean;
  onClose: () => void;
  onFinished?: (pieceId: string) => void;
  projectId?: string | null;
  projectName?: string | null;
  defaultCraft?: Craft;
}) {
  const { colors, radii, spacing } = useTokens();
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState("");
  const [url, setUrl] = useState("");
  const [craft, setCraft] = useState<Craft>(defaultCraft);
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setTitle("");
    setKind("");
    setUrl("");
    setCraft(defaultCraft);
  };

  const submit = async () => {
    const clean = title.trim();
    if (!clean || busy) return;
    setBusy(true);
    try {
      const id = await finishPiece({
        title: clean,
        craft,
        kind: kind.trim() || null,
        url: url.trim() || null,
        projectId: projectId ?? null,
      });
      toast("Finished. It is yours until you put it on your Wall.");
      reset();
      onClose();
      onFinished?.(id);
    } catch (e) {
      toast(loadErrorMessage(e, "that"), { tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  const field: React.CSSProperties = {
    width: "100%",
    background: colors.surface.secondary,
    border: `1px solid ${colors.border.subtle}`,
    borderRadius: radii.lg,
    padding: "10px 12px",
    color: colors.text.primary,
    fontSize: 15,
    outline: "none",
  };

  return (
    <Transition show={open} appear>
      <Dialog onClose={onClose} className="relative z-[1150]">
        <TransitionChild>
          <div
            aria-hidden="true"
            className="fixed inset-0 bg-black/50 transition-opacity duration-[var(--dur-sheet)] ease-[var(--ease-ui)] data-[closed]:opacity-0"
          />
        </TransitionChild>
        <div className="fixed inset-0 flex items-end justify-center sm:items-center sm:p-4">
          <TransitionChild>
            <DialogPanel
              className="w-full max-w-[460px] rounded-t-3xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-primary)] p-5 transition duration-[var(--dur-sheet)] ease-[var(--ease-ui)] data-[closed]:translate-y-4 data-[closed]:opacity-0 sm:rounded-3xl"
            >
              <DialogTitle as="h2" style={{ margin: 0, fontSize: 24, lineHeight: "30px", letterSpacing: -0.6, fontWeight: 800 }}>
                Finished something
              </DialogTitle>
              {projectName && (
                <Text variant="caption" tone="tertiary" style={{ display: "block", marginTop: 2, fontFamily: "ui-monospace, monospace" }}>
                  in {projectName}
                </Text>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: spacing.md, marginTop: spacing.lg }}>
                <label style={{ display: "block" }}>
                  <Text variant="caption" tone="tertiary" style={{ display: "block", marginBottom: 6 }}>
                    What is it called
                  </Text>
                  <input
                    autoFocus
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={160}
                    style={field}
                    placeholder="The Long Quiet"
                  />
                </label>

                <label style={{ display: "block" }}>
                  <Text variant="caption" tone="tertiary" style={{ display: "block", marginBottom: 6 }}>
                    What kind of thing
                  </Text>
                  <input
                    value={kind}
                    onChange={(e) => setKind(e.target.value)}
                    maxLength={40}
                    style={field}
                    placeholder="essay, release, track"
                  />
                </label>

                <label style={{ display: "block" }}>
                  <Text variant="caption" tone="tertiary" style={{ display: "block", marginBottom: 6 }}>
                    Where it lives, if anywhere
                  </Text>
                  <input
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    inputMode="url"
                    style={field}
                    placeholder="https://"
                  />
                </label>

                <div>
                  <Text variant="caption" tone="tertiary" style={{ display: "block", marginBottom: 6 }}>
                    Craft
                  </Text>
                  <div role="group" aria-label="Craft" style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {CRAFTS.map((c) => {
                      const on = c === craft;
                      return (
                        <button
                          key={c}
                          type="button"
                          aria-pressed={on}
                          onClick={() => setCraft(c)}
                          className="ui-press"
                          style={{
                            fontFamily: "ui-monospace, monospace",
                            fontSize: 12,
                            padding: "6px 11px",
                            borderRadius: radii.pill,
                            border: `1px solid ${on ? colors.craft[c] : colors.border.subtle}`,
                            background: "transparent",
                            color: on ? colors.text.primary : colors.text.tertiary,
                            cursor: "pointer",
                          }}
                        >
                          <span
                            aria-hidden="true"
                            style={{
                              display: "inline-block",
                              width: 7,
                              height: 7,
                              borderRadius: 2,
                              background: colors.craft[c],
                              marginRight: 7,
                              opacity: on ? 1 : 0.5,
                            }}
                          />
                          {CRAFT_LABEL[c]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", gap: spacing.sm, marginTop: spacing.xl }}>
                <Button label="Not yet" variant="secondary" onClick={onClose} disabled={busy} />
                <Button
                  label="Finished"
                  onClick={() => void submit()}
                  disabled={!title.trim() || busy}
                  loading={busy}
                  style={{ marginLeft: "auto" }}
                />
              </div>
            </DialogPanel>
          </TransitionChild>
        </div>
      </Dialog>
    </Transition>
  );
}
