// Minimal ambient types for the subset of `natural` this app uses.
// The published @types/natural package doesn't match natural@6's actual
// module shape (declarations aren't exported, DoubleMetaphone is a class
// requiring `new`), so we declare only what we verified at runtime.
declare module "natural" {
  export function JaroWinklerDistance(s1: string, s2: string): number;
  export function LevenshteinDistance(source: string, target: string): number;

  export class DoubleMetaphone {
    process(word: string): string[];
  }
}
