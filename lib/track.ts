// Goals for DataBull, our own analytics (analytics.shrix1.com). The script is only on the published site (app/layout.tsx).
// Plain links carry data-dc-goal attributes instead and need no code. Never send what somebody typed.
type Tracker = (goal: string, props?: Record<string, string>) => void;

export function track(goal: string, props: Record<string, string | number> = {}) {
  const send = (window as { datacheap?: Tracker }).datacheap;
  send?.(goal, Object.fromEntries(Object.entries(props).map(([k, v]) => [k, String(v)])));
}
