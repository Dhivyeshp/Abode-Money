import { DoubleMetaphone, JaroWinklerDistance } from "natural";
import { areNameVariants } from "./nicknames";

export type TokenPosition = "first" | "last" | "middle";

export interface TokenScore {
  score: number;
  reason: string;
}

// A phonetic-confirmed pair (same primary Double Metaphone code) is floored
// up to this value even if its raw Jaro-Winkler score is lower -- this is
// what lets transliteration variants like "Mohammed"/"Muhammad" (JW ~0.85)
// clear the match threshold. A pair with no phonetic confirmation must clear
// the same bar on raw JW alone (e.g. "Hassan"/"Hasan", a dropped double
// consonant). Tuned against the full 30-case fixture list.
const PHONETIC_CONFIRMED_SCORE = 0.93;

// Per-token floor: first and last tokens must each individually clear this,
// so a strong surname match can't mask a wrong first name (Michael/Michelle
// Thompson) or vice versa. Set equal to PHONETIC_CONFIRMED_SCORE so that
// "close but not phonetically confirmed" pairs like Michael/Michelle
// (JW ~0.92) fail while confirmed or near-exact pairs pass.
export const TOKEN_FLOOR = PHONETIC_CONFIRMED_SCORE;

const doubleMetaphone = new DoubleMetaphone();

function primaryMetaphoneCode(word: string): string {
  const [primary] = doubleMetaphone.process(word);
  return primary;
}

function isPhoneticMatch(a: string, b: string): boolean {
  return primaryMetaphoneCode(a) === primaryMetaphoneCode(b);
}

// Maria/Mario: identical stem, final vowel swap encodes gender -- a
// different name, not a spelling variant. Naive edit distance scores this
// pair very high, so the override must run before thresholding.
function isGenderedSuffixMismatch(a: string, b: string): boolean {
  if (a.length !== b.length || a.length < 3) return false;
  if (a.slice(0, -1) !== b.slice(0, -1)) return false;
  const [lastA, lastB] = [a[a.length - 1], b[b.length - 1]];
  return (lastA === "a" && lastB === "o") || (lastA === "o" && lastB === "a");
}

// Rashid/Rashidi: a trailing "i" appended to a surname denotes a different
// lineage/root in Arabic naming convention, not a spelling variant -- unlike
// a doubled/simplified consonant (Hassan/Hasan), which IS the same name.
function isSurnameSuffixMismatch(a: string, b: string): boolean {
  const [shorter, longer] = a.length <= b.length ? [a, b] : [b, a];
  return shorter.length >= 4 && longer === `${shorter}i`;
}

export function scoreTokenPair(a: string, b: string, position: TokenPosition): TokenScore {
  if (a === b) {
    return { score: 1, reason: "exact match" };
  }

  if (areNameVariants(a, b)) {
    return { score: 1, reason: "known name variant" };
  }

  if (position === "last" && isSurnameSuffixMismatch(a, b)) {
    return { score: 0, reason: "surname suffix changes lineage/root" };
  }

  if (isGenderedSuffixMismatch(a, b)) {
    return { score: 0, reason: "gendered suffix mismatch" };
  }

  const jw = JaroWinklerDistance(a, b);
  const phoneticMatch = isPhoneticMatch(a, b);
  const score = phoneticMatch ? Math.max(jw, PHONETIC_CONFIRMED_SCORE) : jw;
  const reason = phoneticMatch
    ? "phonetically equivalent"
    : jw >= PHONETIC_CONFIRMED_SCORE
      ? "close spelling match"
      : "low similarity";

  return { score, reason };
}
