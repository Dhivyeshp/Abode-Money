import { scoreTokenPair, TokenPosition, TokenScore } from "./scoring";

export interface Alignment {
  targetTokens: string[];
  candidateTokens: string[];
  scores: TokenScore[];
}

// All ways to partition `tokens` into `groups` contiguous, non-empty runs.
function partitions(tokens: string[], groups: number): string[][][] {
  if (groups === 1) return [[tokens]];
  const results: string[][][] = [];
  for (let cut = 1; cut <= tokens.length - groups + 1; cut++) {
    const head = tokens.slice(0, cut);
    for (const rest of partitions(tokens.slice(cut), groups - 1)) {
      results.push([head, ...rest]);
    }
  }
  return results;
}

// Every way to collapse `tokens` down to `length` tokens by concatenating
// adjacent tokens together (no separator) -- e.g. ["al", "hilal"] at length 1
// becomes ["alhilal"]. Handles spacing/transliteration differences like
// "Abdul Rahman" vs "Abdulrahman". Returns [tokens] unchanged if already at
// the target length.
export function collapseTokens(tokens: string[], length: number): string[][] {
  if (tokens.length === length) return [tokens];
  if (length <= 0 || length > tokens.length) return [tokens];
  return partitions(tokens, length).map((groups) => groups.map((g) => g.join("")));
}

function tokenPosition(index: number, length: number): TokenPosition {
  if (length === 1 || index === 0) return "first";
  if (index === length - 1) return "last";
  return "middle";
}

// Finds the equal-length alignment between target and candidate tokens
// (collapsing whichever side has more tokens) that maximizes total
// per-token score.
export function alignTokens(targetTokens: string[], candidateTokens: string[]): Alignment {
  const commonLength = Math.min(targetTokens.length, candidateTokens.length);
  const targetOptions = collapseTokens(targetTokens, commonLength);
  const candidateOptions = collapseTokens(candidateTokens, commonLength);

  let best: Alignment | null = null;
  let bestTotal = -Infinity;

  for (const target of targetOptions) {
    for (const candidate of candidateOptions) {
      const scores = target.map((token, i) =>
        scoreTokenPair(token, candidate[i], tokenPosition(i, target.length))
      );
      const total = scores.reduce((sum, s) => sum + s.score, 0);
      if (total > bestTotal) {
        bestTotal = total;
        best = { targetTokens: target, candidateTokens: candidate, scores };
      }
    }
  }

  if (best === null) {
    throw new Error("alignTokens called with empty token lists");
  }

  return best;
}
