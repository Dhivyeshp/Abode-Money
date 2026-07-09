import { alignTokens } from "./align";
import { TOKEN_FLOOR } from "./scoring";
import { tokenize } from "./normalize";

export interface VerifyResult {
  match: boolean;
  confidence: number;
  reason: string;
}

const MATCH_THRESHOLD = 0.85;

// Identity depends on order: "Ali Hassan" and "Hassan Ali" use the exact
// same tokens but aren't the same name. Only fires when the token multisets
// are literally identical (not merely similar) and the order differs.
function isOrderSwap(targetTokens: string[], candidateTokens: string[]): boolean {
  if (targetTokens.length !== candidateTokens.length) return false;
  const sortedTarget = [...targetTokens].sort();
  const sortedCandidate = [...candidateTokens].sort();
  const sameMultiset = sortedTarget.every((token, i) => token === sortedCandidate[i]);
  if (!sameMultiset) return false;
  return targetTokens.some((token, i) => token !== candidateTokens[i]);
}

function describeSignals(scores: { reason: string }[]): string {
  return Array.from(new Set(scores.map((s) => s.reason))).join("; ");
}

function roundConfidence(value: number): number {
  return Math.round(value * 1000) / 1000;
}

// Pure function: target and candidate name strings in, match verdict out.
// Never touches the generator or any store -- callers own how the target
// name string was obtained.
export function verifyName(targetName: string, candidateName: string): VerifyResult {
  const targetTokens = tokenize(targetName);
  const candidateTokens = tokenize(candidateName);

  if (targetTokens.length === 0 || candidateTokens.length === 0) {
    return { match: false, confidence: 0, reason: "candidate or target name is empty" };
  }

  if (isOrderSwap(targetTokens, candidateTokens)) {
    return {
      match: false,
      confidence: 0,
      reason: "same name tokens in a different order are treated as a different identity",
    };
  }

  const alignment = alignTokens(targetTokens, candidateTokens);
  const confidence = alignment.scores.reduce((sum, s) => sum + s.score, 0) / alignment.scores.length;

  const firstScore = alignment.scores[0];
  const lastScore = alignment.scores[alignment.scores.length - 1];
  const clearsFloor = firstScore.score >= TOKEN_FLOOR && lastScore.score >= TOKEN_FLOOR;
  const match = clearsFloor && confidence >= MATCH_THRESHOLD;

  const reason = match
    ? `match: ${describeSignals(alignment.scores)}`
    : !clearsFloor
      ? `no match: ${firstScore.score < TOKEN_FLOOR ? firstScore.reason : lastScore.reason}`
      : "no match: overall similarity below threshold";

  return { match, confidence: roundConfidence(confidence), reason };
}
