import { APPS, DM_URL } from "@/lib/links";

/** Apps worth a look, and the free spot for a sponsor. A strip to swipe on phones, two rows on tablets, one row beside the chat. */
export function Apps({ className = "" }: { className?: string }) {
  const tile = "flex min-h-[4.6rem] items-center gap-3 rounded-2xl px-3 py-2.5 transition hover:-translate-y-0.5";
  return (
    <section aria-label="Check out these apps" className={`@container ${className}`}>
      <h2 className="tag mb-3 text-[1.05rem]">Check out these apps</h2>
      <ul className="no-bar -mx-4 grid auto-cols-[13.5rem] grid-flow-col gap-3 overflow-x-auto px-4 pb-1 pt-1 @lg:mx-0 @lg:grid-flow-row @lg:grid-cols-3 @lg:px-0 @min-[51rem]:grid-cols-5">
        {APPS.map((a) => (
          <li key={a.id}>
            <a href={a.url} target="_blank" rel="noopener nofollow" data-dc-goal="app_click" data-dc-goal-app={a.id} className={`${tile} h-full border-3 border-black bg-card @min-[51rem]:max-@4xl:gap-2 @min-[51rem]:max-@4xl:px-2`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/made/${a.id}.webp`} alt="" width={38} height={38} loading="lazy" className="size-9.5 shrink-0 rounded-[10px] @min-[51rem]:max-@4xl:size-7" />
              <span className="min-w-0">
                <span className="block truncate font-semibold leading-tight @min-[51rem]:max-@4xl:text-[0.92rem]">{a.name}</span>
                <span className="mt-0.5 block text-[0.8rem] leading-snug text-mute @min-[51rem]:max-@4xl:hidden">{a.line}</span>
              </span>
            </a>
          </li>
        ))}
        <li className="@lg:max-@min-[51rem]:col-span-2">
          <a href={DM_URL} target="_blank" rel="noopener nofollow" data-dc-goal="sponsor_click" className={`${tile} h-full flex-col justify-center gap-0.5! border-3 border-dashed border-ink/50 text-center hover:border-ink`}>
            <span className="font-semibold leading-tight">Your logo here</span>
            <span className="text-[0.8rem] leading-snug text-mute">Message me on X</span>
          </a>
        </li>
      </ul>
    </section>
  );
}
