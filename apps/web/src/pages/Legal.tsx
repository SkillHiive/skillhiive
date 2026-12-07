import type { ReactNode } from "react";
import { Link } from "react-router";
import { useTokens } from "@/theme";
import { CUE_SYNC_DISCLOSURE } from "@/lib/cueSyncFields";
import { LEGAL, LEGAL_DOCS, LEGAL_UPDATED, LEGAL_VERSION } from "@/lib/legal";

/**
 * The legal centre. One shell, one set of styles, five documents.
 *
 * These pages describe what the code actually does. When the schema or a processor
 * changes, the change lands here and in `docs/legal/data-inventory.md` in the same
 * commit, and LEGAL_VERSION goes up so the new version is visibly not the old one.
 */

type DocPath = (typeof LEGAL_DOCS)[number]["path"];

function LegalPage({
  title,
  current,
  children,
}: {
  title: string;
  current: DocPath;
  children: ReactNode;
}) {
  const { colors } = useTokens();
  return (
    <main
      className="focus-ring"
      style={{
        ["--ring-inner" as string]: colors.bg.canvas,
        ["--ring-outer" as string]: colors.text.primary,
        minHeight: "100vh",
        background: colors.bg.canvas,
        color: colors.text.primary,
        fontFamily: '"popreg", system-ui, sans-serif',
        padding: "120px 20px 80px",
      }}
    >
      <article style={{ maxWidth: 720, margin: "0 auto", lineHeight: 1.7, fontSize: 16 }}>
        <nav aria-label="Legal" style={{ display: "flex", flexWrap: "wrap", gap: 14, marginBottom: 28 }}>
          {LEGAL_DOCS.map((doc) => {
            const active = doc.path === current;
            return (
              <Link
                key={doc.path}
                to={doc.path}
                aria-current={active ? "page" : undefined}
                style={{
                  fontSize: 12,
                  letterSpacing: 0.6,
                  textTransform: "uppercase",
                  textDecoration: "none",
                  paddingBottom: 2,
                  borderBottom: `1px solid ${active ? colors.text.primary : "transparent"}`,
                  color: active ? colors.text.primary : colors.text.secondary,
                }}
              >
                {doc.label}
              </Link>
            );
          })}
        </nav>

        <h1 style={{ fontSize: 32, fontWeight: 700, marginBottom: 4 }}>{title}</h1>
        <p style={{ color: colors.text.secondary, marginBottom: 8 }}>
          Version {LEGAL_VERSION}. In force {LEGAL_UPDATED}.
        </p>
        <p style={{ color: colors.text.secondary, marginBottom: 32, fontSize: 14 }}>
          {LEGAL.product} is operated by {LEGAL.operator}, {LEGAL.address}. Privacy questions:{" "}
          <A href={`mailto:${LEGAL.contact}`}>{LEGAL.contact}</A>. Grievances:{" "}
          <A href={`mailto:${LEGAL.grievance}`}>{LEGAL.grievance}</A>.
        </p>

        {children}

        <nav
          aria-label="Other documents"
          style={{
            marginTop: 48,
            paddingTop: 20,
            borderTop: `1px solid ${colors.border.subtle}`,
            display: "flex",
            flexWrap: "wrap",
            gap: 14,
            color: colors.text.secondary,
            fontSize: 14,
          }}
        >
          {LEGAL_DOCS.filter((doc) => doc.path !== current).map((doc) => (
            <Link key={doc.path} to={doc.path} style={{ color: colors.text.secondary, textDecoration: "underline" }}>
              {doc.label}
            </Link>
          ))}
        </nav>
      </article>
    </main>
  );
}

function A({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} style={{ color: "inherit", textDecoration: "underline", textUnderlineOffset: 2 }}>
      {children}
    </a>
  );
}

function Section({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section style={{ marginBottom: 30 }}>
      <h2 style={{ fontSize: 20, fontWeight: 650, marginBottom: 8 }}>{heading}</h2>
      {children}
    </section>
  );
}

function P({ children, style }: { children: ReactNode; style?: React.CSSProperties }) {
  return (
    <p style={{ marginBottom: 12, color: "inherit", ...style }}>
      {children}
    </p>
  );
}

function UL({ children }: { children: ReactNode }) {
  return <ul style={{ paddingLeft: 24, listStyle: "disc", marginBottom: 12 }}>{children}</ul>;
}

function LI({ children }: { children: ReactNode }) {
  return <li style={{ marginBottom: 6 }}>{children}</li>;
}

function Table({ columns, rows }: { columns: string[]; rows: ReactNode[][] }) {
  const { colors } = useTokens();
  return (
    <div style={{ overflowX: "auto", marginBottom: 14 }}>
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: 14,
          lineHeight: 1.5,
        }}
      >
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column}
                scope="col"
                style={{
                  textAlign: "left",
                  padding: "8px 10px",
                  borderBottom: `1px solid ${colors.border.subtle}`,
                  color: colors.text.secondary,
                  fontWeight: 600,
                  fontSize: 12,
                  textTransform: "uppercase",
                  letterSpacing: 0.5,
                }}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {row.map((cell, cellIndex) => (
                <td
                  key={cellIndex}
                  style={{
                    padding: "8px 10px",
                    verticalAlign: "top",
                    borderBottom: `1px solid ${colors.border.subtle}`,
                  }}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------------- */
/* Terms                                                                      */
/* ------------------------------------------------------------------------- */

export function Terms() {
  return (
    <LegalPage title="Terms of service" current="/terms">
      <Section heading="1. This agreement">
        <P>
          These terms are between you and {LEGAL.operator}, which operates {LEGAL.product}. By creating an account
          or using the service you accept them. If you do not accept them, do not use the service.
        </P>
      </Section>

      <Section heading="2. Who can use it">
        <P>
          You must be {LEGAL.minimumAge} or older and able to enter into a contract. Accounts are for one person.
          Do not create an account for someone else, or share yours.
        </P>
        <P>
          We do not knowingly allow anyone under {LEGAL.minimumAge}. If we learn that an account belongs to a
          younger person we close it and delete its data.
        </P>
      </Section>

      <Section heading="3. Your account">
        <P>
          Give accurate details and keep them current. Keep your password to yourself. You are responsible for what
          happens under your account, so tell us at <A href={`mailto:${LEGAL.contact}`}>{LEGAL.contact}</A> if you
          think someone else has access to it.
        </P>
      </Section>

      <Section heading="4. What is not allowed">
        <UL>
          <LI>Harassing, threatening or defaming anyone, or targeting them with unwanted attention.</LI>
          <LI>Posting spam, malware, phishing, or content that is illegal where you or they are.</LI>
          <LI>Impersonating a person, a project or {LEGAL.product} itself.</LI>
          <LI>Publishing sexual content involving minors, or any content that exploits a child. We report it.</LI>
          <LI>Recording or streaming another person’s audio or video in a room without their clear agreement.</LI>
          <LI>Scraping, crawling or bulk-downloading other people’s content, or probing for accounts and data.</LI>
          <LI>Breaking, overloading or attempting to bypass the service’s security, rate limits or access rules.</LI>
          <LI>Submitting coding time or finished work you know to be false, or automating activity to inflate it.</LI>
          <LI>Using the service to build a competing dataset of other people’s personal data.</LI>
        </UL>
        <P>
          We may remove content or suspend an account that breaks these rules. Where it is safe to do so, we tell
          you why and you can reply to <A href={`mailto:${LEGAL.grievance}`}>{LEGAL.grievance}</A>.
        </P>
      </Section>

      <Section heading="5. Your work stays yours">
        <P>
          You own what you post: notes, projects, pieces, profile content, messages. You give us a worldwide,
          non-exclusive, royalty-free licence to store, copy, transmit and display that content only as far as
          running and improving the service for you requires, including showing it to the people you have chosen
          to share it with. That licence ends when the content is deleted, except for copies in backups that age
          out on their own.
        </P>
        <P>
          You are responsible for having the right to post what you post, including any image or file that belongs
          to someone else.
        </P>
      </Section>

      <Section heading="6. Rooms">
        <P>
          Rooms carry live audio and video, relayed by our media server so participants can see and hear each
          other. {LEGAL.product} does not record rooms. Other people in a room may not record you without your
          agreement, and these terms forbid it. Treat rooms as shared space: other people are there to work, and a
          host or {LEGAL.product} can remove someone who disrupts one.
        </P>
      </Section>

      <Section heading="7. Coding time and connected services">
        <P>
          Coding time is optional. If you connect WakaTime, Hackatime or Cue, we store what those services report,
          as described in the <Link to="/privacy">Privacy Policy</Link>. Those services have their own terms and
          their own accuracy; we show their numbers, we do not verify them. You can disconnect at any time in
          Settings, and the time already imported stays until you delete it.
        </P>
      </Section>

      <Section heading="8. Open source">
        <P>
          The {LEGAL.product} code is open source under the licences in its repository. Those licences give you
          rights in the code that these terms do not limit. They do not give you rights in other people’s data, in
          the name or marks of {LEGAL.product}, or in the hosted service.
        </P>
      </Section>

      <Section heading="9. Ending it">
        <P>
          You can stop using {LEGAL.product} at any time and ask us to delete your account. We can suspend or close
          an account that breaks these terms, that we are required to close by law, or that puts other people at
          risk. If we close your account for a reason other than a serious breach, we tell you and give you a
          reasonable chance to take your content with you.
        </P>
      </Section>

      <Section heading="10. Beta, and no warranty">
        <P>
          {LEGAL.product} is in active development. It is provided as it is and as available, without warranties of
          any kind, including fitness for a particular purpose and uninterrupted or error-free operation. It may
          change, lose data or be unavailable. Do not rely on it as the only record of anything important, and keep
          your own copy of work you cannot afford to lose.
        </P>
      </Section>

      <Section heading="11. Limits on liability">
        <P>
          To the extent the law allows, neither party is liable for indirect or consequential loss, loss of profit,
          loss of goodwill or loss of data, and our total liability for all claims relating to the service is
          limited to the greater of the amount you paid us in the twelve months before the claim and INR 5,000.
        </P>
        <P>
          Nothing here limits liability that cannot be limited by law, including for fraud, wilful misconduct,
          death or personal injury caused by negligence, or your statutory rights as a consumer.
        </P>
      </Section>

      <Section heading="12. Indemnity">
        <P>
          If a third party claims against us because of content you posted or your breach of these terms, you
          defend that claim and cover the costs and damages a court awards against us. We will tell you promptly,
          let you direct the defence, and not settle in a way that admits your fault without your agreement.
        </P>
      </Section>

      <Section heading="13. Law and disputes">
        <P>
          These terms are governed by the laws of {LEGAL.jurisdiction}. The courts at {LEGAL.courts} have exclusive
          jurisdiction, subject to any right you have to bring a claim where you live as a consumer. Before going
          to court, write to <A href={`mailto:${LEGAL.grievance}`}>{LEGAL.grievance}</A>: we will try to resolve it
          there first, within 30 days.
        </P>
      </Section>

      <Section heading="14. Changes">
        <P>
          We may change these terms as the service changes. If a change materially affects your rights we tell you
          in the product at least 30 days before it takes effect, and the version number at the top of this page
          goes up. Continuing to use the service after that date means you accept the new terms. If you do not,
          you can close your account before it takes effect.
        </P>
      </Section>

      <Section heading="15. Contact">
        <P>
          {LEGAL.operator}, {LEGAL.address}. <A href={`mailto:${LEGAL.contact}`}>{LEGAL.contact}</A>.
        </P>
      </Section>
    </LegalPage>
  );
}

/* ------------------------------------------------------------------------- */
/* Privacy                                                                    */
/* ------------------------------------------------------------------------- */

export function Privacy() {
  return (
    <LegalPage title="Privacy policy" current="/privacy">
      <Section heading="The short version">
        <P>
          We run a place to focus and to keep a record of work. To do that we store your account, what you choose
          to post, your allies, when you were in a room, and the coding time you connect. We do not sell it, we do
          not run advertising or analytics trackers, and we do not record rooms. You can ask for a copy, ask us to
          correct it, or ask us to delete it.
        </P>
      </Section>

      <Section heading="1. Consent notice (India, DPDP Act)">
        <P>
          This is the notice under section 5 of the Digital Personal Data Protection Act, 2023. It is written to be
          understood, and it is the same for everyone.
        </P>
        <Table
          columns={["Personal data", "Why", "Required?"]}
          rows={[
            [
              "Email address, username, display name, avatar, banner, bio",
              "To make your account and show your profile",
              "Required to have an account",
            ],
            [
              "Posts, comments, pieces, projects, notes and focus sessions",
              "To store and show the work you choose to keep",
              "Required for those features",
            ],
            [
              "Your allies and ally requests",
              "To show your posts to the people you chose and to let them find you",
              "Required for the feed",
            ],
            [
              "Rooms you joined and when",
              "To show who is in a room and to keep it working",
              "Required for rooms",
            ],
            [
              "Coding time from WakaTime, Hackatime or Cue",
              "To show the time behind your work, if you want it shown",
              "Optional. Consent, withdrawable any time",
            ],
            [
              "IP address and request logs",
              "To keep the service secure and to fix faults",
              "Automatic when you visit",
            ],
          ]}
        />
        <P>
          You consent to the required items by creating an account. The optional item is off until you connect a
          source. You may withdraw consent at any time by disconnecting the source or deleting your data, and
          withdrawal does not affect processing already done. Giving consent is as easy as withdrawing it: both are
          in Settings, and both can be done by writing to{" "}
          <A href={`mailto:${LEGAL.grievance}`}>{LEGAL.grievance}</A>.
        </P>
        <P>
          We do not use your data for behavioural monitoring, targeted advertising or tracking across other
          websites. Your data is stored and processed in India and in the countries where our hosting providers
          operate (see section 8).
        </P>
      </Section>

      <Section heading="2. What we collect">
        <Table
          columns={["What", "Where it comes from", "Examples"]}
          rows={[
            [
              "Account",
              "You, at sign-up",
              "Email address, username, display name, avatar, banner, bio, the order you arrange your profile in",
            ],
            [
              "What you make",
              "You",
              "Posts, replies, pieces on your Wall, project names and descriptions, focus sessions, notes and tasks",
            ],
            [
              "Your people",
              "You and them",
              "Ally requests, who you are allied with, who viewed your profile where the product shows it",
            ],
            [
              "Rooms",
              "You, while connected",
              "Which room you are in, when you joined, and a heartbeat while you stay connected. The row is removed when you leave. Audio and video are relayed live and are not recorded: the service that would record or stream them is not deployed",
            ],
            [
              "Coding time, from a tracker",
              "WakaTime or Hackatime, if you connect one",
              "The API key you paste, project names, languages, daily totals",
            ],
            [
              "Coding time, from Cue",
              "The Cue program on your computer, if you link it",
              "Daily totals, time zone, device name and platform, a one-way hash of the device id, a device public key. The full list is below",
            ],
            [
              "Technical",
              "Your browser and network",
              "IP address, request time, page requested, browser type, and a session token kept in your browser",
            ],
          ]}
        />
        <P style={{ fontWeight: 600, marginTop: 18 }}>What Cue sends</P>
        <P>
          Cue is the most detailed source, so it is itemised. Unpublished projects are sent as one total with no
          name. Commands, file names, file contents and paths are never sent. Running <code>cue sync --dry-run</code>{" "}
          prints exactly what would be sent.
        </P>
        {CUE_SYNC_DISCLOSURE.map((group) => (
          <div key={group.id} style={{ marginTop: 12 }}>
            <p style={{ fontWeight: 600, marginBottom: 4 }}>{group.heading}</p>
            <UL>
              {group.items.map((item) => (
                <LI key={item.text}>{item.text}</LI>
              ))}
            </UL>
          </div>
        ))}
      </Section>

      <Section heading="3. What we never collect">
        <UL>
          <LI>The contents of your files, your keystrokes, your screen, or your shell history.</LI>
          <LI>Recordings of your camera, microphone or rooms.</LI>
          <LI>Your precise location, your contacts, your address book, or advertising identifiers.</LI>
          <LI>Data from other apps or websites you visit.</LI>
          <LI>Payment or financial data. The service takes no payments today.</LI>
        </UL>
      </Section>

      <Section heading="4. Why we use it, and on what basis">
        <Table
          columns={["Purpose", "Basis (GDPR, for readers in Europe and the UK)"]}
          rows={[
            ["Creating and running your account, and showing what you post to whom you chose", "Performance of a contract"],
            ["Relaying rooms", "Performance of a contract"],
            ["Keeping the service secure, preventing abuse, fixing faults", "Legitimate interests: a safe service"],
            ["Coding time and its visibility", "Your consent, which you can withdraw"],
            ["Telling you about changes that affect you", "Performance of a contract, or legal obligation"],
            ["Answering legal requests and tax duties", "Legal obligation"],
          ]}
        />
        <P>
          We do not profile you, we do not make automated decisions with legal effect about you, and we do not sell
          or share personal data for advertising.
        </P>
      </Section>

      <Section heading="5. Children">
        <P>
          The service is for people aged {LEGAL.minimumAge} and over. We do not knowingly collect data from
          anyone younger, and we do not use children’s data for tracking, behavioural monitoring or targeted
          advertising. If you believe a child has an account, write to{" "}
          <A href={`mailto:${LEGAL.contact}`}>{LEGAL.contact}</A> and we will close it and delete the data.
        </P>
      </Section>

      <Section heading="6. Who can see it">
        <P>
          Posting is not public by default. Posts go to your allies. Public profiles show only what you mark
          public. Coding time and projects from Cue are private until you switch them public, and each project has
          its own switch.
        </P>
        <P>
          In a room, the people in it can see that you are there. Outside one, nothing publishes whether you are
          online: there is no presence status on a profile and none in the feed.
        </P>
        <P>
          We can see what is stored in order to run the service. A small number of people who operate it have
          access, under confidentiality, and only when there is a reason.
        </P>
      </Section>

      <Section heading="7. Who else is involved">
        <P>
          We use a short list of service providers. Each one, what it sees, and where it is, is on the{" "}
          <Link to="/subprocessors">Subprocessors</Link> page. We do not sell personal data. We share it outside
          that list only:
        </P>
        <UL>
          <LI>when you ask us to, including when you connect a tracker or link a device;</LI>
          <LI>when the law requires it, or a valid legal order does, and we may tell you unless we are barred;</LI>
          <LI>to protect someone from serious harm, or to defend a legal claim.</LI>
        </UL>
        <P>
          If the service is ever sold or merged, your data may move to the buyer under the same promises, and we
          would tell you before that happened.
        </P>
      </Section>

      <Section heading="8. Where it lives">
        <P>
          The database, authentication and files run on a Supabase instance that we operate, and the site is served
          from Vercel’s network. Both process data in several countries, including India, the European Union and the
          United States. Where data leaves India, the transfer is permitted under the DPDP Act unless the
          Government restricts a country by notification. Where it leaves the EEA or the UK, it is covered by the
          European Commission’s standard contractual clauses or an equivalent safeguard.
        </P>
      </Section>

      <Section heading="9. How long we keep it">
        <P>
          While your account is open, we keep your data so the service can work. After you delete your account we
          delete your personal data, and copies in backups are overwritten as the backups rotate, within 30 days.
          Some records are kept longer: security logs for up to 30 days so we can investigate abuse and faults,
          records needed to answer a legal claim for as long as the claim is live, and tax records where they
          apply.
        </P>
        <P>
          Content you delete is removed from the service at once. Disconnecting a tracker stops the import; time
          already imported stays until you delete it.
        </P>
      </Section>

      <Section heading="10. Security">
        <P>
          Data is encrypted in transit. Access to the database is governed by row level security, so an account can
          read its own rows and public rows and no others. Passwords are stored only as hashes by the
          authentication service. If a breach affects you, we tell you and the authorities as the law requires,
          without undue delay. See <Link to="/dpa">our data processing addendum</Link> for the security measures we
          commit to in writing.
        </P>
      </Section>

      <Section heading="11. Your rights">
        <P>
          Wherever you live, and whatever your local law says, we will honour these requests:
        </P>
        <UL>
          <LI>a copy of your personal data, in a machine-readable file;</LI>
          <LI>correction of anything wrong, and completion of anything incomplete;</LI>
          <LI>deletion of your account and its data;</LI>
          <LI>withdrawal of consent for coding time, without losing your account;</LI>
          <LI>an explanation of how we handled your data, and a human to complain to.</LI>
        </UL>
        <P>
          If you are in India, the DPDP Act also gives you the right to nominate someone to exercise these rights
          if you die or become unable to, and the right to complain to the Data Protection Board of India after
          using our grievance process. If you are in the EEA or the UK, you also have the right to object to
          processing based on legitimate interests, to restrict it, and to complain to your supervisory authority.
          If you are in California, you have the rights to know, delete, correct, and to be free of discrimination
          for exercising them. We do not sell or share personal information as the CCPA defines those terms, and we
          do not use sensitive personal information for any purpose that would require a limit.
        </P>
      </Section>

      <Section heading="12. How to exercise them">
        <P>
          Write to <A href={`mailto:${LEGAL.contact}`}>{LEGAL.contact}</A> from the email address on your account,
          or tell us your username and prove you control the account another way. We answer within 30 days, and
          sooner where the law requires it: one month under the GDPR, extended by two months if a request is
          complex, and 45 days under the CCPA. We do not charge for this.
        </P>
      </Section>

      <Section heading="13. Cookies and local storage">
        <P>
          We set no advertising or analytics cookies. What the product keeps in your browser, and why, is on the{" "}
          <Link to="/cookies">Cookies</Link> page. Clearing site data in your browser removes all of it, and signs
          you out.
        </P>
      </Section>

      <Section heading="14. Changes">
        <P>
          If this policy changes in a way that matters, we tell you in the product at least 30 days before it takes
          effect, and the version at the top of the page goes up. Older versions are in the repository history, so
          you can always read what you agreed to.
        </P>
      </Section>

      <Section heading="15. Who to contact">
        <P>
          Data fiduciary and controller: {LEGAL.operator}, {LEGAL.address}.
        </P>
        <P>
          Data Protection Officer: {LEGAL.dpo}. Grievance Officer: {LEGAL.grievanceOfficer},{" "}
          <A href={`mailto:${LEGAL.grievance}`}>{LEGAL.grievance}</A>. We acknowledge a complaint within 24 hours and
          resolve it within 15 days. A grievance about your personal data is answered within 30 days.
        </P>
        <P>
          If you are in the EEA or the UK and we are required to appoint a representative there, their details will
          be published on this page before we process data from those regions at scale.
        </P>
      </Section>
    </LegalPage>
  );
}

/* ------------------------------------------------------------------------- */
/* Cookies                                                                    */
/* ------------------------------------------------------------------------- */

export function Cookies() {
  const { colors } = useTokens();
  return (
    <LegalPage title="Cookies and local storage" current="/cookies">
      <Section heading="No tracking, no banner">
        <P>
          {LEGAL.product} sets no advertising cookies, no analytics cookies, and no third-party trackers. There is
          nothing to opt in to, so there is no cookie banner. Everything we keep in your browser is listed below,
          and every item is there to make the product work.
        </P>
      </Section>

      <Section heading="What is stored in your browser">
        <Table
          columns={["Name", "What it holds", "Why", "Lasts"]}
          rows={[
            [
              "Supabase auth session",
              "A signed session token and refresh token for your login",
              "Keeps you signed in",
              "Until you sign out, or the refresh token expires",
            ],
            [
              "vite-ui-theme",
              "Your light, dark or system choice",
              "So the interface does not flash the wrong theme",
              "Until you clear site data",
            ],
            [
              "skillhive:ambience",
              "Your focus sound choice",
              "So Focus opens the way you left it",
              "Until you clear site data",
            ],
            [
              "Today state",
              "Today’s tasks and notes, kept on your device first",
              "So the day survives a reload and works offline",
              "Until the day rolls over, or you clear site data",
            ],
            [
              "skillhive:today-sync-queue",
              "Changes waiting to reach the server",
              "So nothing is lost while offline",
              "Until it is sent",
            ],
            [
              "Focus session",
              "The running timer and its start time",
              "So a session survives a reload",
              "Until the session ends",
            ],
          ]}
        />
        <P style={{ color: colors.text.secondary, fontSize: 14 }}>
          Names are as they appear in your browser’s developer tools; the auth session key includes the project
          reference.
        </P>
      </Section>

      <Section heading="Cookies set by other people">
        <P>
          None. The page loads no font, script, image or embed from an advertising or analytics network. Media in
          rooms comes from our own server, and the status page is a link, not an embed.
        </P>
      </Section>

      <Section heading="Do Not Track and Global Privacy Control">
        <P>
          We honour both by doing nothing to honour: there is no cross-site tracking to switch off. Signals from
          your browser change nothing because nothing is sold or shared.
        </P>
      </Section>

      <Section heading="Removing them">
        <P>
          Clear site data for this domain in your browser, or sign out. To remove what is stored on the server, ask
          us to delete your account: <A href={`mailto:${LEGAL.contact}`}>{LEGAL.contact}</A>.
        </P>
      </Section>
    </LegalPage>
  );
}

/* ------------------------------------------------------------------------- */
/* Subprocessors                                                              */
/* ------------------------------------------------------------------------- */

export function Subprocessors() {
  return (
    <LegalPage title="Subprocessors" current="/subprocessors">
      <Section heading="The list">
        <P>
          These are the only third parties that can process personal data for {LEGAL.product}. Each is bound by a
          data processing agreement, or by the standard terms of its service where that is what applies, and each
          is limited to what the purpose needs.
        </P>
        <Table
          columns={["Provider", "What it does", "What it can see", "Where"]}
          rows={[
            [
              "Vercel",
              "Serves the website and its API routes, and keeps request logs",
              "IP address, request metadata, and the content of requests, which includes the pages you request",
              "Global edge network, including the EU and the US",
            ],
            [
              "Supabase (instance we operate)",
              "Database, authentication, and file storage",
              "Everything stored in the product, including account, content and coding time",
              "Our server, in the region we run it in",
            ],
            [
              "LiveKit (server we operate)",
              "Relays live audio and video in rooms",
              "Media streams while you are in a room. Nothing is recorded or stored",
              "Our server",
            ],
            [
              "Email delivery for our Supabase instance",
              "Sends confirmation, reset and notice email",
              "Your email address and the message",
              "Wherever the SMTP provider configured for the deployment runs",
            ],
          ]}
        />
        <P style={{ fontSize: 14 }}>
          The email provider is the SMTP service configured for our authentication server, named in the deployment
          configuration.
        </P>
      </Section>

      <Section heading="Services you connect yourself">
        <P>
          WakaTime and Hackatime are not our subprocessors. You connect your own account with them and give us a
          key; they act under their own terms and their own privacy policies. Cue runs on your own computer. GitHub
          is read only for public repository information, with no personal data of yours beyond what is already
          public there.
        </P>
      </Section>

      <Section heading="What is never shared">
        <UL>
          <LI>Personal data with advertisers, data brokers or analytics providers. There are none.</LI>
          <LI>Your email address with other people on the service.</LI>
          <LI>Your coding time or private projects with anyone you did not switch them public for.</LI>
        </UL>
      </Section>

      <Section heading="Changes">
        <P>
          We add a provider only when the product needs one, and we publish it here at least 30 days before it
          processes personal data. If you object to a new subprocessor, write to{" "}
          <A href={`mailto:${LEGAL.contact}`}>{LEGAL.contact}</A> before it starts; if we cannot resolve it, you may
          close your account and we will delete your data.
        </P>
      </Section>
    </LegalPage>
  );
}

/* ------------------------------------------------------------------------- */
/* DPA                                                                        */
/* ------------------------------------------------------------------------- */

export function Dpa() {
  return (
    <LegalPage title="Data processing addendum" current="/dpa">
      <Section heading="When this applies">
        <P>
          This addendum applies when you use {LEGAL.product} for an organisation and that organisation is a
          controller of personal data that we process for it, for example because you put other people’s data into
          a team space. For personal accounts, the <Link to="/privacy">Privacy Policy</Link> is the whole story.
        </P>
        <P>
          It sits alongside the Terms of service. If they conflict on data protection, this addendum wins.
        </P>
      </Section>

      <Section heading="1. Roles and scope">
        <P>
          You are the controller and we are the processor. We process personal data only on your documented
          instructions, which are the Terms of service, this addendum, and your configuration of the product. We do
          not decide the purposes. We tell you if an instruction appears to break data protection law.
        </P>
        <Table
          columns={["Subject matter", "Duration", "Categories of data subject", "Categories of personal data"]}
          rows={[
            [
              `Providing the ${LEGAL.product} workspace`,
              "The term of your subscription",
              "Your staff, contractors and allies",
              "Account details, posted content, room participation, coding time",
            ],
          ]}
        />
      </Section>

      <Section heading="2. Our obligations">
        <UL>
          <LI>Keep the data confidential, and require everyone with access to do the same.</LI>
          <LI>Implement the security measures in section 5, and not weaken them.</LI>
          <LI>Help you answer requests from data subjects, within the product’s own tools where possible.</LI>
          <LI>Help you with impact assessments and prior consultations, taking account of what we know.</LI>
          <LI>Tell you without undue delay, and within 48 hours of becoming aware, of a personal data breach.</LI>
          <LI>Delete or return the data at the end of the agreement, and delete what remains within 30 days.</LI>
          <LI>Make available the information you need to show compliance, and allow an audit at reasonable notice.</LI>
        </UL>
      </Section>

      <Section heading="3. Subprocessors">
        <P>
          You authorise the subprocessors on the <Link to="/subprocessors">Subprocessors</Link> page. We impose the
          same obligations on them in writing and remain responsible to you for what they do. We give 30 days’
          notice of a new one, and you may object on reasonable data protection grounds.
        </P>
      </Section>

      <Section heading="4. International transfers">
        <P>
          Where we transfer data out of the EEA or the UK, we rely on the European Commission’s standard contractual
          clauses or the UK addendum, and we complete a transfer impact assessment. Where data leaves India, we
          comply with the DPDP Act and any restriction the Government notifies.
        </P>
      </Section>

      <Section heading="5. Security measures">
        <UL>
          <LI>TLS in transit, and encryption at rest on the database volume.</LI>
          <LI>Row level security on every table, with access limited to the account that owns the row.</LI>
          <LI>Authentication by hashed password or a signed link, with short-lived sessions.</LI>
          <LI>Least privilege for the operators, and no shared accounts.</LI>
          <LI>Backups, taken regularly, with restore tested.</LI>
          <LI>Dependencies kept current, and a written procedure for a breach.</LI>
        </UL>
      </Section>

      <Section heading="6. Liability and law">
        <P>
          Each party’s liability under this addendum follows the limits in the Terms of service. This addendum is
          governed by the laws of {LEGAL.jurisdiction}, and the courts at {LEGAL.courts} have exclusive
          jurisdiction.
        </P>
        <P>
          To sign a copy for your organisation, write to{" "}
          <A href={`mailto:${LEGAL.contact}`}>{LEGAL.contact}</A>.
        </P>
      </Section>
    </LegalPage>
  );
}
