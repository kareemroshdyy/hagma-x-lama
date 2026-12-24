import { PageShell } from "@/components/site/PageShell";
import { useLang } from "@/lib/i18n";

/** Game rules / terms (Release 1). Draft text per the screen requirements —
 *  no prize is announced until the owner finalises this page. */
export default function GameRules() {
  const { t } = useLang();
  return (
    <PageShell color="cream" width="reading" title="Game rules">
      <div className="rounded-[18px] border-[3px] border-ink bg-mustard px-4 py-2.5 text-sm font-bold text-ink">
        {t("Draft — pending the owner's approval before launch.")}
      </div>

      <Section title="Entry">
        Every game is free and takes no money or stakes. Anyone can play once they sign in.
      </Section>

      <Section title="Accounts">
        One verified account per fan. Playing with more than one account, or impersonating
        someone, can have the accounts and their scores removed.
      </Section>

      <Section title="Lock times">
        Predictions lock at each match's scheduled kick-off, checked on the server — not on your
        phone. Other fans' picks stay hidden until the lock. A pick sent after the lock is
        refused.
      </Section>

      <Section title="Changed matches">
        If a match is postponed, its predictions reopen until the new kick-off. A match won by
        walkover scores no prediction points for anyone.
      </Section>

      <Section title="How ties are settled">
        On the prediction leaderboard, fans level on points are split by the number of exact
        scores; anyone still level shares the rank. Each game states its own tie rule on its
        screen.
      </Section>

      <Section title="Prizes">
        Prizes, if any, are given only through the organizers or sponsors.{" "}
        <span className="opacity-70">[ What each game gives, who pays and how winners collect — to be announced. ]</span>
      </Section>

      <Section title="Fair play">
        Leaderboard names are filtered for offensive words, and organizers can hide a name.
        Cheating, abuse or trying to break the games removes the account.
      </Section>

      <Section title="Contact">
        <span className="opacity-70">[ Public email or phone — to be added before launch. ]</span>
      </Section>
    </PageShell>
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
