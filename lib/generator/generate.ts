import { CulturalStyle, KNOWN_PARTICLES, NAME_POOLS, STYLE_KEYWORDS } from "./nameData";

export interface NameConstraints {
  style: CulturalStyle;
  requiredParticles: string[];
  maxWords: number;
}

const DEFAULT_MAX_WORDS = 5;
const MAX_WORDS_PATTERN = /(?:no more than|shouldn't be longer than|should not be longer than|at most|maximum of|max)\s+(\d+)\s+words?/;

export function parseConstraints(prompt: string): NameConstraints {
  const lower = prompt.toLowerCase();

  const style =
    (Object.keys(STYLE_KEYWORDS) as (keyof typeof STYLE_KEYWORDS)[]).find((key) =>
      STYLE_KEYWORDS[key].some((keyword) => lower.includes(keyword))
    ) ?? "default";

  const requiredParticles = KNOWN_PARTICLES.filter((particle) =>
    new RegExp(`\\b${particle}\\b`, "i").test(prompt)
  );

  const maxWordsMatch = lower.match(MAX_WORDS_PATTERN);
  const maxWords = maxWordsMatch ? parseInt(maxWordsMatch[1], 10) : DEFAULT_MAX_WORDS;

  return { style, requiredParticles, maxWords };
}

function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

// Picks a random entry not already used in this name, falling back to the
// full pool only if every entry has been used (small pools, many particles).
function pickUnusedName(items: readonly string[], used: Set<string>): string {
  const available = items.filter((item) => !used.has(item));
  const choice = pickRandom(available.length > 0 ? available : items);
  used.add(choice);
  return choice;
}

function capitalize(word: string): string {
  return word.length === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1);
}

export function buildName(constraints: NameConstraints): string {
  const pool = NAME_POOLS[constraints.style];
  const usedFirstNames = new Set<string>();
  const words: string[] = [pickUnusedName(pool.first, usedFirstNames)];

  for (const particle of constraints.requiredParticles) {
    words.push(capitalize(particle));
    words.push(pickUnusedName(pool.first, usedFirstNames));
  }

  for (const word of pickRandom(pool.last).split(" ")) {
    words.push(word);
  }

  const trimmed = words.slice(0, Math.max(1, constraints.maxWords));
  return trimmed.join(" ");
}
