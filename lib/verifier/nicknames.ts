// Curated bidirectional variant clusters: true diminutives (Bob/Robert) and
// alternate spellings that sound identical but aren't phonetically derivable
// from the letters alone (Sean/Shawn). Deliberately excludes pairs like
// liam/william -- common in casual usage, but not a recognized equivalence.
const VARIANT_CLUSTERS: string[][] = [
  ["bob", "bobby", "robert"],
  ["liz", "lizzy", "beth", "elizabeth"],
  ["sean", "shawn", "shaun"],
];

const variantLookup = new Map<string, Set<string>>();
for (const cluster of VARIANT_CLUSTERS) {
  const set = new Set(cluster);
  for (const name of cluster) {
    variantLookup.set(name, set);
  }
}

export function areNameVariants(a: string, b: string): boolean {
  const set = variantLookup.get(a);
  return set !== undefined && set.has(b);
}
