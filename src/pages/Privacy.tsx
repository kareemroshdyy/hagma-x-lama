import { PageShell } from "@/components/site/PageShell";
import { useLang } from "@/lib/i18n";

/** Privacy page (Release 1). Draft text per the screen requirements —
 *  the owner approves the final wording and fills the contact before launch. */
export default function Privacy() {
  const { t } = useLang();
  return (
    <PageShell color="cream" width="reading" title="Privacy">
      <DraftNote />

      <Section title="What we keep">
        For fans who sign in: a leaderboard name, the sign-in email, a followed team, alert
        choices and language, and the predictions and votes you make. For players in the
        tournament: name, photo, shirt number, position and the stats calculated from match
        events. Nothing else.
      </Section>

      <Section title="What we never store or show">
        Phone numbers and student IDs never appear on a public page or in a page's code. We do
        not sell data or run third-party advertising trackers.
      </Section>

      <Section title="Why we keep it">
        To show live scores, tables and player records, to run the free fan games, and to send
        the alerts you turn on.
      </Section>

      <Section title="Who can see it">
        Scores, tables and player stats are public. Your email and alert settings are seen only
        by you and the organizers who run the site. The server checks every action, so no
        private field is exposed by the interface.
      </Section>

      <Section title="How long">
        Fan data is kept while your account exists and the games need it. You can delete your
        account yourself at any time, which removes your name, email, picks and votes. Player
        photos are removed within a day of consent being withdrawn.
      </Section>

      <Section title="Your choices">
        Change your name, team, language and alerts, or delete your account, from your fan
        account page. A player can ask for their photo to be taken down at any time.
      </Section>

      <Section title="Contact">
        <span className="opacity-70">
          [ Public email or phone for corrections and photo removal — to be added before launch. ]
        </span>
      </Section>

      <p className="text-xs text-text-muted">{t("Volume 2")} · هجمة و لمة</p>
    </PageShell>
  );
}

function DraftNote() {
  const { t } = useLang();
  return (
    <div className="rounded-[18px] border-[3px] border-ink bg-mustard px-4 py-2.5 text-sm font-bold text-ink">
      {t("Draft — pending the owner's approval before launch.")}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const { t } = useLang();
  return (
    <section className="flex flex-col gap-2">
      <h2 className="hx-h" style={{ fontSize: 20 }}>{t(title)}</h2>
      <p className="text-[15px] leading-relaxed text-text-muted">{children}</p>
    </section>
  );
}
