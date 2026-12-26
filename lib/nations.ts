// Nations the way people say, type and draw them. The data itself only has the official name.

/** What else people search for. */
const ALSO: Record<string, string[]> = {
  ae: ["UAE", "Emirates", "Dubai", "Abu Dhabi"], ag: ["Antigua"], ba: ["Bosnia"], by: ["Belarus"], cd: ["Congo", "Democratic Republic of the Congo"],
  cf: ["CAR"], cg: ["Congo", "Congo-Brazzaville"], ci: ["Ivory Coast"], cv: ["Cabo Verde"], cz: ["Czech Republic"], do: ["DR"],
  fm: ["Federated States of Micronesia"], gb: ["UK", "United Kingdom", "Britain", "England", "Scotland", "Wales", "Northern Ireland"], hk: ["Hong Kong"],
  ie: ["Republic of Ireland"], kp: ["DPRK"], kr: ["Korea"], lc: ["St Lucia"], mk: ["Macedonia"], mm: ["Burma"], nl: ["Holland"], nz: ["NZ", "Aotearoa"],
  pg: ["PNG"], ps: ["Palestinian"], ru: ["Russia"], sa: ["KSA"], st: ["Sao Tome"], sz: ["Swaziland"], tl: ["East Timor"], tr: ["Türkiye", "Turkiye"],
  tt: ["Trinidad"], tw: ["Taiwan"], us: ["USA", "US", "America"], vc: ["St Vincent"], vg: ["BVI"], vi: ["USVI", "Virgin Islands"], za: ["RSA"],
};
const NEUTRAL = new Set(["by", "ru"]);
const WITH_THE = new Set(["ae", "bs", "cf", "cg", "ck", "do", "gm", "km", "ky", "mh", "nl", "ph", "sb", "us", "vg", "vi"]);

type Of = { id: string; nation: string };
export const alsoKnownAs = (id: string) => ALSO[id] ?? [];

/** The two neutral players compete without a national flag, here too. */
export const flag = (id: string) => (NEUTRAL.has(id) ? "🏳️" : String.fromCodePoint(...[...id.toUpperCase()].map((c) => 0x1f1a5 + c.charCodeAt(0))));

/** "the Netherlands", "Peru" */
export const nationIn = (p: Of) => (WITH_THE.has(p.id) ? `the ${p.nation}` : p.nation);
/** "Kemel from Kyrgyzstan", "Artem, an independent neutral" */
export const nameFrom = (p: Of & { name: string }) => (NEUTRAL.has(p.id) ? `${p.name}, an independent neutral` : `${p.name} from ${nationIn(p)}`);

/** Without accents, dots and capitals. */
export const plain = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f'’.]/g, "").replace(/[-(),"]/g, " ").toLowerCase();

/** Whether a text can mean this player: it shares a word with the jersey name or the full name. */
export function sameName(text: string, p: { name: string; fullName?: string }): boolean {
  const own = new Set(plain(`${p.name} ${p.fullName ?? ""}`).split(/\s+/).filter(Boolean));
  return plain(text).split(/\s+/).some((w) => own.has(w));
}

/** Looks for the query at the start of words, so "usa" finds the United States and not Susana. */
export function finds(p: Of & { name: string; fullName?: string }, query: string): boolean {
  const q = plain(query).trim();
  return !q || plain(` ${p.name} ${p.fullName ?? ""} ${p.nation} ${alsoKnownAs(p.id).join(" ")}`).includes(` ${q}`);
}
