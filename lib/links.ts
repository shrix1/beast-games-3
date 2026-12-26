// Shared with the browser, so nothing here may import the season's data.
export const SITE = "https://beastgames3.shrix1.com";
export const PRIME_URL = "https://www.primevideo.com/detail/0P3CYGEBRJPVPXCBTT883N9SV8";
export const COFFEE_URL = "https://buymeacoffee.com/shrix1";
export const X_URL = "https://x.com/shribuilds";
/** Opens a message to the maker of this site. X only understands the account's number here. */
export const DM_URL = `https://x.com/messages/compose?recipient_id=972455332373872647&text=${encodeURIComponent("Hi Shri! I'd like the sponsor spot on beastgames3.shrix1.com.")}`;

const from = "?utm_source=beastgames3&utm_medium=referral";
/** Shown on every page. The sponsor spot sits next to them (components/apps.tsx). */
export const APPS = [
  { id: "supwriter", name: "SupWriter", url: `https://supwriter.com/${from}`, line: "Make AI text sound like you" },
  { id: "superebook", name: "SuperEbook", url: `https://www.superebook.ai/${from}`, line: "Turn your notes into an ebook" },
  { id: "exemplary", name: "Exemplary AI", url: `https://exemplary.ai/${from}`, line: "Long videos into short clips" },
  { id: "freetoolsfr", name: "FreeToolsfr", url: `https://freetoolsfr.com/${from}`, line: "Free PDF and image tools" },
];
