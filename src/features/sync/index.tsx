export default function Sync() {
  return (
    <article className="allow-select mx-auto mt-6 max-w-[38rem] space-y-8">
      <section>
        <h1 className="section-label !m-0">
          <span>Sync</span>
        </h1>
        <p className="mt-4 text-[1.0625rem] leading-relaxed text-muted">
          Sync is an optional feature planned for Lectum. It is designed for people who use Lectum
          on multiple devices and want their books, reading progress, and preferences to stay in
          sync automatically.
        </p>
      </section>

      <section>
        <h2 className="font-display text-xl font-semibold text-strong">What sync will do</h2>
        <p className="mt-2 text-[1.0625rem] leading-relaxed text-muted">
          When sync is available, Lectum will keep a secure copy of your personal app data up to
          date so you can move between devices without manual transfers. The goal is simple: open
          Lectum anywhere and continue with the same library, reading state, completed books, and
          settings.
        </p>
      </section>

      <section>
        <h2 className="font-display text-xl font-semibold text-strong">What sync will not do</h2>
        <p className="mt-2 text-[1.0625rem] leading-relaxed text-muted">
          Sync will not lock core reading tracking behind a paywall. Lectum stays fully usable
          without signing in, and local-only use remains supported.
        </p>
      </section>

      <section>
        <h2 className="font-display text-xl font-semibold text-strong">
          Local-first stays the default
        </h2>
        <p className="mt-2 text-[1.0625rem] leading-relaxed text-muted">
          Even with sync, your data will still exist on your device. Sync is intended as
          convenience, not a requirement. If you stay offline, your normal Lectum workflow does not
          change.
        </p>
      </section>

      <section>
        <h2 className="font-display text-xl font-semibold text-strong">
          Export and import remain available
        </h2>
        <p className="mt-2 text-[1.0625rem] leading-relaxed text-muted">
          You can still export backups and import them whenever you want. Sync is meant to reduce
          manual work, not remove your control over data portability.
        </p>
      </section>

      <section>
        <h2 className="font-display text-xl font-semibold text-strong">Why it's a paid feature</h2>
        <p className="mt-2 text-[1.0625rem] leading-relaxed text-muted">
          Sync has ongoing costs: secure servers, storage, and maintenance. A small subscription
          would cover those costs and help support long-term development of Lectum. If you choose to
          pay for sync, you are paying for convenience and reliability across devices, not for
          access to basic reading tracking.
        </p>
      </section>

      <section>
        <h2 className="font-display text-xl font-semibold text-strong">Status</h2>
        <p className="mt-2 text-[1.0625rem] leading-relaxed text-muted">
          Sync is not implemented yet. This page exists to document the direction clearly before
          launch. When it becomes available, you will be able to decide whether to enable it, and
          Lectum will remain usable either way.
        </p>
      </section>
    </article>
  );
}
