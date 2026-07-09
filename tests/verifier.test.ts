import { describe, expect, it } from "vitest";
import { verifyName } from "../lib/verifier/verify";

interface Case {
  n: number;
  target: string;
  candidate: string;
  expected: boolean;
  rationale: string;
}

const MATCH_CASES: Case[] = [
  { n: 1, target: "Tyler Bliha", candidate: "Tlyer Bilha", expected: true, rationale: "transposition + misspelling" },
  { n: 2, target: "Al-Hilal", candidate: "alhilal", expected: true, rationale: "hyphen/casing" },
  { n: 3, target: "Dargulov", candidate: "Darguloff", expected: true, rationale: "phonetic suffix v/ff" },
  { n: 4, target: "Bob Ellensworth", candidate: "Robert Ellensworth", expected: true, rationale: "nickname" },
  { n: 5, target: "Mohammed Al Fayed", candidate: "Muhammad Alfayed", expected: true, rationale: "spacing/transliteration" },
  { n: 6, target: "Sarah O'Connor", candidate: "Sara Oconnor", expected: true, rationale: "apostrophe/vowel" },
  { n: 7, target: "Jonathon Smith", candidate: "Jonathan Smith", expected: true, rationale: "spelling variant" },
  { n: 8, target: "Abdul Rahman ibn Saleh", candidate: "Abdulrahman ibn Saleh", expected: true, rationale: "spacing" },
  { n: 9, target: "Al Hassan Al Saud", candidate: "Al-Hasan Al Saud", expected: true, rationale: "consonant + hyphen" },
  { n: 10, target: "Katherine McDonald", candidate: "Catherine Macdonald", expected: true, rationale: "phonetic + Mc/Mac" },
  { n: 11, target: "Yusuf Al Qasim", candidate: "Youssef Alkasim", expected: true, rationale: "transliteration" },
  { n: 12, target: "Steven Johnson", candidate: "Stephen Jonson", expected: true, rationale: "phonetic spelling" },
  { n: 13, target: "Alexander Petrov", candidate: "Aleksandr Petrof", expected: true, rationale: "Slavic transliteration" },
  { n: 14, target: "Jean-Luc Picard", candidate: "Jean Luc Picard", expected: true, rationale: "hyphen removal" },
  { n: 15, target: "Mikhail Gorbachov", candidate: "Mikhail Gorbachev", expected: true, rationale: "transliteration ending" },
  { n: 16, target: "Elizabeth Turner", candidate: "Liz Turner", expected: true, rationale: "nickname" },
  { n: 17, target: "Omar ibn Al Khattab", candidate: "Omar Ibn Alkhattab", expected: true, rationale: "case/spacing" },
  { n: 18, target: "Sean O'Brien", candidate: "Shawn Obrien", expected: true, rationale: "phonetic + punctuation" },
];

const NON_MATCH_CASES: Case[] = [
  { n: 19, target: "Emanuel Oscar", candidate: "Belinda Oscar", expected: false, rationale: "different first name" },
  { n: 20, target: "Michael Thompson", candidate: "Michelle Thompson", expected: false, rationale: "distinct first names" },
  { n: 21, target: "Ali Hassan", candidate: "Hassan Ali", expected: false, rationale: "token order swap" },
  { n: 22, target: "John Smith", candidate: "James Smith", expected: false, rationale: "different first name" },
  { n: 23, target: "Abdullah ibn Omar", candidate: "Omar ibn Abdullah", expected: false, rationale: "patronymic reversal" },
  { n: 24, target: "Maria Gonzalez", candidate: "Mario Gonzalez", expected: false, rationale: "gendered difference" },
  { n: 25, target: "Christopher Nolan", candidate: "Christian Nolan", expected: false, rationale: "similar prefix, distinct" },
  { n: 26, target: "Ahmed Al Rashid", candidate: "Ahmed Al Rashidi", expected: false, rationale: "different surname root" },
  { n: 27, target: "Samantha Lee", candidate: "Samuel Lee", expected: false, rationale: "different first name" },
  { n: 28, target: "Ivan Petrov", candidate: "Ilya Petrov", expected: false, rationale: "distinct given names" },
  { n: 29, target: "Fatima Zahra", candidate: "Zahra Fatima", expected: false, rationale: "order inversion" },
  { n: 30, target: "William Carter", candidate: "Liam Carter", expected: false, rationale: "nickname not universal" },
];

describe.each([...MATCH_CASES, ...NON_MATCH_CASES])(
  "#$n $target vs $candidate ($rationale)",
  ({ target, candidate, expected }) => {
    it(`should ${expected ? "MATCH" : "NOT MATCH"}`, () => {
      const result = verifyName(target, candidate);
      expect(result.match).toBe(expected);
    });
  }
);

describe("verifyName additional behavior", () => {
  it("returns confidence and reason fields", () => {
    const result = verifyName("Tyler Bliha", "Tlyer Bilha");
    expect(result).toHaveProperty("confidence");
    expect(result).toHaveProperty("reason");
    expect(result.confidence).toBeGreaterThanOrEqual(0);
    expect(result.confidence).toBeLessThanOrEqual(1);
  });

  it("is stable/deterministic across repeated calls", () => {
    const a = verifyName("Tyler Bliha", "Tlyer Bilha");
    const b = verifyName("Tyler Bliha", "Tlyer Bilha");
    expect(a).toEqual(b);
  });

  it("treats empty candidate as no match, not a crash", () => {
    const result = verifyName("Tyler Bliha", "");
    expect(result.match).toBe(false);
  });
});
