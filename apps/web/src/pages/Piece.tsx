import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { ExternalLink, Lock, Trash2 } from "lucide-react";
import { BackLink } from "@/components/ui/BackLink";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import SEO from "@/components/SEO";
import { pieceMeta } from "@/lib/seo";
import { useConfirm } from "@/lib/confirm";
import { useToast } from "@/lib/toast";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { loadErrorMessage } from "@/lib/load";
import { supabase } from "@/lib/supabase";
import { deletePiece, receipts, setPieceVisibility, spanWeeks, type Piece as PieceModel } from "@/lib/wall";
import { spacing, useTokens } from "@/theme";

/** Row level security decides what comes back: the owner's own piece, or a published one. */
async function loadPiece(pieceId: string): Promise<PieceModel | null> {
  const { data, error } = await supabase.from("pieces").select("*").eq("id", pieceId).maybeSingle();
  if (error) throw error;
  return (data as PieceModel) ?? null;
}

/** One finished thing, and how it got here. */
export default function Piece() {
  const { pieceId = "" } = useParams<{ pieceId: string }>();
  const { colors, radii } = useTokens();
  const session = useAuth();
  const { profile: me } = useProfile();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const toast = useToast();

  const [piece, setPiece] = useState<PieceModel | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    loadPiece(pieceId).then(
      (next) => {
        if (cancelled) return;
        setError(null);
        setPiece(next);
      },
      (e: unknown) => {
        if (!cancelled) setError(loadErrorMessage(e, "this piece"));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [pieceId, attempt]);

  if (error) {
    return (
      <>
        <SEO meta={{ title: "A piece — SkillHiive", description: "This piece is not available.", noIndex: true, noFollow: true }} />
        <ErrorState message={error} onRetry={() => setAttempt((n) => n + 1)} />
      </>
    );
  }

  if (!piece) {
    return (
      <div style={{ maxWidth: 640, margin: "0 auto", padding: spacing.base }}>
        <Skeleton style={{ height: 28 }} />
      </div>
    );
  }

  const isOwn = !!session && !!me && me.id === piece.user_id;
  const facts = receipts(piece);
  const weeks = spanWeeks(piece.started_on, piece.finished_at);

  const publish = async (next: boolean) => {
    setBusy(true);
    try {
      await setPieceVisibility(piece.id, next);
      setPiece({ ...piece, is_public: next });
      // Publishing a piece says nothing about the project it was made in.
      toast(next ? "On your Wall" : "Off your Wall");
    } catch (e) {
      toast(loadErrorMessage(e, "that change"), { tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (
      !(await confirm({
        title: "Delete this piece?",
        description: "The work stays. Only this record of it goes.",
        confirmLabel: "Delete",
      }))
    )
      return;
    setBusy(true);
    try {
      await deletePiece(piece.id);
      navigate(-1);
    } catch (e) {
      toast(loadErrorMessage(e, "the delete"), { tone: "error" });
      setBusy(false);
    }
  };

  return (
    <div style={{ maxWidth: 640, margin: "0 auto", padding: `0 ${spacing.base}px`, paddingBottom: 160 }}>
      <SEO meta={pieceMeta(piece)} />
      <BackLink to="/home" label="Home" />

      <div style={{ height: 3, background: colors.craft[piece.craft], borderRadius: 999, marginBottom: spacing.lg }} aria-hidden="true" />

      <Text
        variant="caption"
        tone="tertiary"
        style={{ fontFamily: "ui-monospace, monospace", textTransform: "uppercase", letterSpacing: 2, display: "block" }}
      >
        {piece.kind ?? piece.craft}
      </Text>
      <Text as="h1" variant="display" style={{ display: "block", marginTop: spacing.xs }}>
        {piece.title}
      </Text>

      {piece.url && (
        <a
          href={piece.url}
          target="_blank"
          rel="noreferrer noopener"
          className="ui-press mt-3 inline-flex items-center gap-2 text-sm no-underline"
          style={{ color: colors.text.primary, borderBottom: `1px solid ${colors.tint.primary}` }}
        >
          {piece.url.replace(/^https?:\/\/(www\.)?/, "")}
          <ExternalLink size={13} aria-hidden="true" />
        </a>
      )}

      {/* What it took. Nothing here was typed by hand. */}
      {facts.length > 0 && (
        <div
          style={{
            display: "flex",
            gap: spacing.xl,
            marginTop: spacing.xl,
            paddingTop: spacing.lg,
            borderTop: `1px solid ${colors.border.subtle}`,
          }}
        >
          {weeks !== null && <Fact value={String(weeks)} label={weeks === 1 ? "week" : "weeks"} />}
          {piece.days > 0 && <Fact value={String(piece.days)} label={piece.days === 1 ? "day" : "days"} />}
          {piece.revisions > 0 && (
            <Fact value={String(piece.revisions)} label={piece.revisions === 1 ? "draft" : "drafts"} />
          )}
          {piece.seconds > 0 && <Fact value={`${Math.round(piece.seconds / 3600)}h`} label="at it" />}
        </div>
      )}

      {isOwn && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: spacing.sm,
            marginTop: spacing.xxl,
            paddingTop: spacing.lg,
            borderTop: `1px solid ${colors.border.subtle}`,
          }}
        >
          <Button
            label={piece.is_public ? "Take off the Wall" : "Put on my Wall"}
            variant={piece.is_public ? "secondary" : "primary"}
            onClick={() => void publish(!piece.is_public)}
            disabled={busy}
          />
          {!piece.is_public && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: colors.text.tertiary, fontSize: 13 }}>
              <Lock size={13} aria-hidden="true" />
              Only you
            </span>
          )}
          <button
            type="button"
            onClick={() => void remove()}
            disabled={busy}
            aria-label="Delete this piece"
            className="ui-press ml-auto rounded-full border p-2"
            style={{ borderColor: colors.border.subtle, color: colors.text.tertiary, borderRadius: radii.pill }}
          >
            <Trash2 size={15} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

function Fact({ value, label }: { value: string; label: string }) {
  const { colors } = useTokens();
  return (
    <div>
      <Text as="div" variant="headline" style={{ fontVariantNumeric: "tabular-nums" }}>
        {value}
      </Text>
      <span style={{ fontFamily: "ui-monospace, monospace", fontSize: 11, color: colors.text.tertiary }}>{label}</span>
    </div>
  );
}
