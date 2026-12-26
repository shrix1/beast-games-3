import { ChatPanel } from "@/components/chat-panel";
import { page } from "@/lib/seo";

export const metadata = page({
  title: "Beast Games Season 3 AI Chat: Ask About Any Player or Episode",
  description: "Ask BeastGamesGPT about any player, game or episode of Beast Games: World Champions. It only knows what you have already watched, so it cannot spoil the rest. Unofficial.",
  path: "/chat",
});

export default function Chat() {
  return (
    <div className="h-[calc(100dvh-var(--head)-3.8rem-env(safe-area-inset-bottom))] md:h-[calc(100dvh-var(--head))]">
      <h1 className="sr-only">Beast Games Season 3 AI chat</h1>
      <ChatPanel wide />
    </div>
  );
}
