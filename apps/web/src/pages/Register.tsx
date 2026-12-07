import { useState, useCallback, type FormEvent, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { supabase } from "@/lib/supabase";
import { authErrorMessage } from "@/lib/authMessages";
import { safeNext, withNext } from "@/lib/returnTo";
import { normalizeUsername, profileErrorMessage } from "@/hooks/useProfile";
import { LEGAL_VERSION } from "@/lib/legal";
import { useTokens } from "@/theme";
import { Text } from "@skillhiive/ui";
import still from "@/assets/register-still.webp";

type FieldId = "displayName" | "username" | "email" | "password" | "confirm";

interface FormValues {
  displayName: string;
  username: string;
  email: string;
  password: string;
  confirm: string;
}

type TouchedMap = Partial<Record<FieldId, boolean>>;
type ErrorMap = Record<FieldId, string | null>;

export interface SignUpScreenProps {
  onBack?: () => void;
  onSubmit?: (values: FormValues) => Promise<void>;
}

type Tokens = ReturnType<typeof useTokens>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateField(id: FieldId, values: FormValues): string | null {
  switch (id) {
    case "displayName":
      return values.displayName.trim() ? null : "Enter your display name.";
    case "username":
      return values.username.trim() ? null : "Pick a username.";
    case "email":
      return EMAIL_RE.test(values.email.trim())
        ? null
        : "Enter a valid email address.";
    case "password": {
      const pw = values.password;
      if (pw.length < 8) return "At least 8 characters required.";
      if (!/[A-Z]/.test(pw)) return "Add an uppercase letter.";
      if (!/[0-9]/.test(pw)) return "Add a number.";
      return null;
    }
    case "confirm":
      return values.confirm === values.password
        ? null
        : "Passwords don't match.";
  }
}

function passwordScore(pw: string): number {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw)) s++;
  if (/[0-9]/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}

const PW_LABEL_TEXT: Record<number, string> = {
  0: "",
  1: "Weak",
  2: "Fair",
  3: "Strong",
  4: "Strong",
};

const monoFont = 'ui-monospace, "SF Mono", "Cascadia Code", Menlo, Consolas, monospace';

interface FieldProps {
  id: FieldId;
  label: string;
  tag?: string;
  type?: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  error: string | null;
  isValid: boolean;
  touched: boolean | undefined;
  showToggle?: boolean;
  showEye?: boolean;
  onToggleEye?: () => void;
  children?: ReactNode;
  colors: Tokens["colors"];
  radii: Tokens["radii"];
}

function Field({
  id,
  label,
  tag,
  type = "text",
  placeholder,
  value,
  onChange,
  onBlur,
  error,
  isValid,
  touched,
  showToggle,
  showEye,
  onToggleEye,
  children,
  colors,
  radii,
}: FieldProps) {
  const [focused, setFocused] = useState(false);

  const borderColor =
    error && touched
      ? colors.tint.danger
      : isValid && touched
        ? colors.tint.success
        : focused
          ? colors.surface.skillhive
          : colors.border.subtle;

  const labelColor =
    error && touched ? colors.tint.danger : focused ? colors.text.primary : colors.text.secondary;

  const showError = !!error && !!touched;
  const errorId = `${id}-error`;

  const autoComplete =
    id === "password" || id === "confirm"
      ? "new-password"
      : id === "email"
        ? "email"
        : id === "username"
          ? "username"
          : "on";

  return (
    <div>
      <label
        htmlFor={id}
        style={{
          fontSize: 12,
          letterSpacing: 0.3,
          marginBottom: 6,
          display: "block",
          fontWeight: 600,
          color: labelColor,
        }}
      >
        {label}
      </label>

      <div
        style={{
          height: 48,
          borderRadius: radii.sm ?? radii.md,
          display: "flex",
          alignItems: "center",
          padding: "0 12px",
          border: `1px solid ${borderColor}`,
          background: `rgba(0,0,0,0.2)`,
          backdropFilter: focused ? `blur(15px)` : `blur(3px)`, 
        }}
        className="transition-ui"
      >
        <input
          id={id}
          type={showToggle ? (showEye ? "text" : "password") : type}
          placeholder={placeholder}
          value={value}
          autoComplete={autoComplete}
          aria-invalid={showError ? true : undefined}
          aria-describedby={showError ? errorId : undefined}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            onBlur?.();
          }}
          style={{
            flex: 1,
            background: "transparent",
            border: "none",
            outline: "none",
            color: colors.text.primary,
            fontSize: 14,
            height: "100%",
          }}
        />
        {tag && (
          <span
            style={{
              fontSize: 11,
              letterSpacing: 0.5,
              color: colors.text.secondary,
              flexShrink: 0,
              marginLeft: 6,
              fontFamily: monoFont,
            }}
            aria-hidden="true"
          >
            {tag}
          </span>
        )}
        {showToggle ? (
          <button
            type="button"
            onClick={onToggleEye}
            aria-label={showEye ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
            aria-pressed={!!showEye}
            className="transition-ui hover:!text-white"
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              padding: "2px 0 2px 6px",
              color: colors.text.tertiary,
              display: "flex",
              alignItems: "center",
              fontSize: 14,
            }}
          >
            {showEye ? "○" : "●"}
          </button>
        ) : (
          isValid &&
          touched && (
            <span aria-hidden="true" style={{ fontSize: 11, color: colors.tint.success, marginLeft: 6 }}>✓</span>
          )
        )}
      </div>

      {children}
      <div
        id={errorId}
        style={{
          fontSize: 9,
          letterSpacing: 0.3,
          color: colors.tint.danger,
          minHeight: 14,
          lineHeight: "14px",
          marginTop: 3,
          fontFamily: monoFont,
        }}
      >
        {showError ? error : ""}
      </div>
    </div>
  );
}

/* ------------------------------ Password meter ------------------------------ */

function PwMeter({ password, colors }: { password: string; colors: Tokens["colors"] }) {
  const score = passwordScore(password);
  if (!password) return null;

  const barColor =
    score <= 1 ? colors.tint.danger : score === 2 ? colors.surface.skillhive : colors.tint.success;
  const labelColor = score === 0 ? colors.text.tertiary : barColor;

  return (
    <div style={{ display: "flex", gap: 3, alignItems: "center", marginTop: 5 }}>
      {([1, 2, 3, 4] as const).map((i) => (
        <div
          key={i}
          style={{
            flex: 1,
            height: 2,
            borderRadius: 1,
            background: i <= score ? barColor : colors.border.subtle,
            transition: "background 300ms ease",
          }}
        />
      ))}
      <span
        style={{
          fontSize: 8,
          letterSpacing: 1,
          minWidth: 38,
          textAlign: "right",
          color: labelColor,
          fontFamily: monoFont,
        }}
      >
        {PW_LABEL_TEXT[score]}
      </span>
    </div>
  );
}

function SubmitButton({
  loading,
  colors,
  radii,
}: {
  loading: boolean;
  colors: Tokens["colors"];
  radii: Tokens["radii"];
}) {
  return (
    <button
      type="submit"
      disabled={loading}
      aria-label={loading ? "Creating account" : undefined}
      className="transition-ui hover:scale-[1.01] active:scale-[0.99]"
      style={{
        width: "100%",
        height: 50,
        borderRadius: radii.md,
        border: `1px solid ${colors.surface.skillhive}`,
        background: loading ? "transparent" : colors.surface.skillhive,
        color: loading ? colors.surface.skillhive : colors.text.onTint,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        fontFamily: monoFont,
        cursor: loading ? "default" : "pointer",
        opacity: loading ? 0.85 : 1,
      }}
    >
      {loading ? (
        <div
          style={{
            width: 16,
            height: 16,
            borderRadius: "50%",
            border: `2px solid ${colors.text.onTint}55`,
            borderTopColor: colors.text.onTint,
            animation: "skillhive-spin 700ms linear infinite",
          }}
        />
      ) : (
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: 3,
            textTransform: "uppercase",
          }}
        >
          Create account
        </span>
      )}
    </button>
  );
}

function SuccessScreen({ email, loginTo, colors }: { email: string; loginTo: string; colors: Tokens["colors"] }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        gap: 14,
        minHeight: "60vh",
        padding: "0 32px",
      }}
    >
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: "50%",
          border: `1px solid ${colors.surface.skillhive}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: colors.surface.skillhive,
          fontSize: 22,
        }}
      >
        ✉
      </div>
      <Text as="h2" variant="headline" style={{ color: colors.text.primary }}>
        Check your inbox
      </Text>
      <Text
        variant="bodySm"
        style={{ color: colors.text.tertiary, lineHeight: 1.9, fontFamily: monoFont, fontSize: 10 }}
      >
        A confirmation link was sent to
        <br />
        <span style={{ color: colors.surface.skillhive }}>{email}</span>
        <br />
        <br />
        VERIFY YOUR ADDRESS TO ACTIVATE YOUR ACCOUNT
      </Text>
      <Link to={loginTo} style={{ color: colors.surface.skillhive, fontWeight: 700, fontFamily: monoFont, fontSize: 12.5 }}>
        Then log in
      </Link>
    </div>
  );
}

const ALL_FIELDS: FieldId[] = ["displayName", "username", "email", "password", "confirm"];

export default function SignUpScreen({ onSubmit }: SignUpScreenProps) {
  const { colors, spacing, radii, typography } = useTokens();
  const location = useLocation();
  // Where the visitor was headed (e.g. /link?code=… from Cue); kept through sign-up and back to log in.
  const next = safeNext(location.search);

  const [values, setValues] = useState<FormValues>({
    displayName: "",
    username: "",
    email: "",
    password: "",
    confirm: "",
  });

  const [touched, setTouched] = useState<TouchedMap>({});
  const [showPw, setShowPw] = useState(false);
  const [showCo, setShowCo] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitErr, setSubmitErr] = useState<string | null>(null);
  // Empty on purpose: acceptance has to be the person's own act, not a default.
  const [agreed, setAgreed] = useState(false);
  const [agreedErr, setAgreedErr] = useState<string | null>(null);

  const set = useCallback((field: FieldId, val: string) => {
    setValues((v) => ({ ...v, [field]: val }));
  }, []);

  const touch = useCallback((field: FieldId) => {
    setTouched((t) => ({ ...t, [field]: true }));
  }, []);

  const errors: ErrorMap = Object.fromEntries(
    ALL_FIELDS.map((id) => [id, validateField(id, values)]),
  ) as ErrorMap;

  const fieldIsValid = (id: FieldId) => !errors[id];



  const handleSubmit = useCallback(async (event: FormEvent) => {
    event.preventDefault();
    setTouched(Object.fromEntries(ALL_FIELDS.map((f) => [f, true])) as TouchedMap);
    if (ALL_FIELDS.some((id) => validateField(id, values))) return;
    if (!agreed) {
      setAgreedErr("Confirm your age and accept the terms to continue.");
      return;
    }

    setLoading(true);
    setSubmitErr(null);

    try {
      if (onSubmit) {
        await onSubmit(values);
        setSubmitted(true);
      } else {
        const username = normalizeUsername(values.username);
        const displayname = values.displayName.trim();

        // Say a taken username before the account exists. Best effort: a failed check doesn't block.
        const { count } = await supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("username", username);
        if (count) {
          setSubmitErr("That username is taken. Try another.");
          return;
        }

        const { data, error } = await supabase.auth.signUp({
          email: values.email.trim(),
          password: values.password,
          options: {
            data: {
              username,
              displayname,
              // Evidence of acceptance, kept with the account by the auth service, so it
              // needs no schema change. The Privacy page's version is the one recorded.
              terms_version: LEGAL_VERSION,
              terms_accepted_at: new Date().toISOString(),
            },
            // The confirmation link returns to where the visitor was going. Supabase falls back to the
            // site address when this one isn't on its allow list.
            ...(next ? { emailRedirectTo: window.location.origin + next } : {}),
          },
        });
        if (error) {
          setSubmitErr(authErrorMessage(error, "Couldn't create the account. Try again."));
          return;
        }
        if (!data.user) {
          setSubmitErr("Couldn't create the account. Try again.");
          return;
        }

        if (!data.session) {
          // Email confirmation is on: there is no session to write the profile with yet. It is made on
          // the first sign-in from the username and display name saved above (ProfileProvider).
          setSubmitted(true);
          return;
        }

        const { error: profileError } = await supabase
          .from("profiles")
          .upsert({ id: data.user.id, username, displayname }, { onConflict: "id" });
        if (profileError) setSubmitErr(profileErrorMessage(profileError));
      }
    } catch (err) {
      setSubmitErr(authErrorMessage(err, "Something went wrong. Try again."));
    } finally {
      setLoading(false);
    }
  }, [values, onSubmit, next, agreed]);

  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100%",
        display: "grid",
        gridTemplateColumns: "1.1fr 1fr",

      }}
      className="skillhive-signup-grid relative"
    >
      <img src={still} alt="" aria-hidden="true" className="absolute inset-0 -z-1 size-full object-cover" />
      <style>{`
        @keyframes skillhive-spin { to { transform: rotate(360deg); } }
        @media (max-width: 900px) {
          .skillhive-signup-grid { grid-template-columns: 1fr !important; }
          .skillhive-signup-left { display: none !important; }
        }
      `}</style>
      <div
        className="skillhive-signup-left"
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "end",
          padding: spacing.xxxl,
          borderRight: `1px solid ${colors.border.subtle}`,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: `radial-gradient(${colors.border.subtle} 1px, transparent 1px)`,
            backgroundSize: "28px 28px",
            opacity: 0.4,
            pointerEvents: "none",
          }}
        />
        
        <div style={{ position: "relative", display: "flex", alignItems: "center", gap: spacing.sm }}>
          <span
            style={{
              width: 9,
              height: 9,
              borderRadius: "50%",
              background: colors.tint.success,
              opacity: 0.8,
            }}
          />
          <Text variant="caption" style={{ color: colors.text.tertiary, fontFamily: monoFont }}>
            open source · built in the open
          </Text>
        </div>
      </div>

      {/* Right: form */}
      <div className="backdrop-blur-xs" style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: spacing.xxl }}>
        <div style={{ width: "100%", maxWidth: 460 }}>
          {submitted ? (
            <SuccessScreen email={values.email.trim()} loginTo={withNext("/login", next)} colors={colors} />
          ) : (
            <>

              <form
                onSubmit={(e) => void handleSubmit(e)}
                noValidate
                style={{ display: "flex", flexDirection: "column", gap: spacing.lg }}
              >
                <div className="flex flex-col mb-4 justify-start items-center h-full mix-blend-screen" style={{ position: "relative" }}>
          <div className="" style={{ display: "flex", alignItems: "center", gap: spacing.sm }}>

          </div>

          <Text
            as="h1"
            variant="headline"
            style={{
              color: colors.text.primary,
              marginTop: spacing.xxl,
              lineHeight: `${typography.headline.lineHeight}px`,
              letterSpacing: typography.headline.letterSpacing,
              maxWidth: 420,
            }}
          >
            Join the network.
          </Text>
          <Text
            variant="body"
            className="!text-xs text-center"
            style={{
              display: "block",
              marginTop: spacing.base,
              maxWidth: 380,
              color: colors.text.secondary,
              lineHeight: 1.6,

            }}
          >
            Your coding time, your focus sessions, and the few people you
            build alongside. No leaderboards, no algorithm.
          </Text>
        </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: spacing.md }}>
                  <Field
                    id="displayName"
                    label="Display name"
                    tag="ID"
                    placeholder="Your Name"
                    value={values.displayName}
                    onChange={(v) => set("displayName", v)}
                    onBlur={() => touch("displayName")}
                    error={errors.displayName}
                    isValid={fieldIsValid("displayName")}
                    touched={touched.displayName}
                    colors={colors}
                    radii={radii}
                  />
                  <Field
                    id="username"
                    label="Username"
                    tag="@"
                    placeholder="Your Username"
                    value={values.username}
                    onChange={(v) => set("username", v)}
                    onBlur={() => touch("username")}
                    error={errors.username}
                    isValid={fieldIsValid("username")}
                    touched={touched.username}
                    colors={colors}
                    radii={radii}
                  />
                </div>

                <Field
                  id="email"
                  label="Email address"
                  tag="REQ"
                  type="email"
                  placeholder="you@example.com"
                  value={values.email}
                  onChange={(v) => set("email", v)}
                  onBlur={() => touch("email")}
                  error={errors.email}
                  isValid={fieldIsValid("email")}
                  touched={touched.email}
                  colors={colors}
                  radii={radii}
                />

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: spacing.md }}>
                  <Field
                    id="password"
                    label="Password"
                    placeholder="Min 8 characters"
                    value={values.password}
                    onChange={(v) => set("password", v)}
                    onBlur={() => touch("password")}
                    error={errors.password}
                    isValid={fieldIsValid("password")}
                    touched={touched.password}
                    showToggle
                    showEye={showPw}
                    onToggleEye={() => setShowPw((p) => !p)}
                    colors={colors}
                    radii={radii}
                  >
                    <PwMeter password={values.password} colors={colors} />
                  </Field>
                  <Field
                    id="confirm"
                    label="Confirm password"
                    placeholder="Repeat password"
                    value={values.confirm}
                    onChange={(v) => set("confirm", v)}
                    onBlur={() => touch("confirm")}
                    error={errors.confirm}
                    isValid={fieldIsValid("confirm")}
                    touched={touched.confirm}
                    showToggle
                    showEye={showCo}
                    onToggleEye={() => setShowCo((p) => !p)}
                    colors={colors}
                    radii={radii}
                  />
                </div>

                {submitErr && (
                  <div
                    role="alert"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: spacing.xs,
                      padding: `${spacing.sm}px ${spacing.base}px`,
                      borderRadius: radii.md,
                      border: `1px solid ${colors.tint.danger}`,
                      background: colors.bg.accentDim ?? colors.surface.secondary,
                    }}
                  >
                    <Text
                      variant="caption"
                      style={{ color: colors.tint.danger, fontFamily: monoFont }}
                    >
                      {submitErr}
                    </Text>
                  </div>
                )}

                <div>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: spacing.sm }}>
                    <input
                      id="agree"
                      type="checkbox"
                      checked={agreed}
                      onChange={(e) => {
                        setAgreed(e.target.checked);
                        if (e.target.checked) setAgreedErr(null);
                      }}
                      aria-invalid={agreedErr ? true : undefined}
                      aria-describedby={agreedErr ? "agree-error" : undefined}
                      style={{ marginTop: 3, accentColor: colors.surface.skillhive, flexShrink: 0 }}
                    />
                    <label
                      htmlFor="agree"
                      style={{ fontSize: 12, lineHeight: 1.6, color: colors.text.secondary }}
                    >
                      I am at least 18 years old.
                    </label>
                  </div>
                  <p style={{ fontSize: 11, lineHeight: 1.7, color: colors.text.tertiary, marginTop: 4 }}>
                    Creating an account accepts the{" "}
                    <Link to="/terms" style={{ textDecoration: "underline" }}>Terms of service</Link> and the{" "}
                    <Link to="/privacy" style={{ textDecoration: "underline" }}>Privacy policy</Link>, and confirms
                    you have read the consent notice in it.
                  </p>
                  {agreedErr && (
                    <p
                      id="agree-error"
                      role="alert"
                      style={{ fontSize: 10, color: colors.tint.danger, marginTop: 2, fontFamily: monoFont }}
                    >
                      {agreedErr}
                    </p>
                  )}
                </div>

                <SubmitButton loading={loading} colors={colors} radii={radii} />
              </form>

              <div
                style={{
                  marginTop: spacing.xxl,
                  paddingTop: spacing.xl,
                  borderTop: `1px solid ${colors.border.subtle}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Text variant="caption" style={{ color: colors.text.secondary, fontFamily: monoFont }}>
                  Already have an account?
                </Text>
                <Link
                  to={withNext("/login", next)}
                  className="transition-ui hover:scale-[1.02]"
                  style={{
                    color: colors.surface.skillhive,
                    fontSize: 12.5,
                    fontWeight: 700,
                    fontFamily: monoFont,
                    letterSpacing: 0.5,
                    textDecoration: "none",
                  }}
                >
                  Log in
                </Link>
              </div>

            </>
          )}
        </div>
      </div>
    </div>
  );
}