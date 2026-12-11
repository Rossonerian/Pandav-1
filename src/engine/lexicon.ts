const terms = [
  "modern", "simple", "clean", "quickly", "ASAP", "fast", "premium",
  "user-friendly", "sleek", "intuitive", "robust", "scalable", "better", "nice",
];

const canonical = new Map(terms.map((term) => [term.toLowerCase(), term]));
const alternatives = terms.map((term) => term.replace(/[.*+?^$()|[\]{}\\]/g, "\\$&"));
const word = "[\\p{L}\\p{M}\\p{N}_]";
const pattern = new RegExp(
  "(?<!" + word + ")(?:" + alternatives.join("|") + ")(?!" + word + ")",
  "giu"
);

/** Merge local and provider flags case-insensitively, preserving first occurrence. */
export function mergeVagueWords(words: string[]): string[] {
  const seen = new Map<string, string>();
  for (const term of words) {
    const key = term.trim().toLowerCase();
    if (key && !seen.has(key)) seen.set(key, canonical.get(key) ?? term.trim());
  }
  return [...seen.values()];
}

/** Find whole vague terms without matching inside English or multilingual words. */
export function findVagueWords(text: string): string[] {
  return mergeVagueWords(text.replace(/[\u2010-\u2015]/g, "-").match(pattern) ?? []);
}
