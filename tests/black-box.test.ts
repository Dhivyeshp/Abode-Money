import { readFileSync, readdirSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import { verifyName } from "../lib/verifier/verify";

const VERIFIER_DIR = join(__dirname, "..", "lib", "verifier");

describe("black-box isolation (structural)", () => {
  it("no file under lib/verifier imports from lib/generator", () => {
    const files = readdirSync(VERIFIER_DIR).filter((f) => f.endsWith(".ts"));
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const source = readFileSync(join(VERIFIER_DIR, file), "utf8");
      const importLines = source.match(/^import .*from .*/gm) ?? [];
      const generatorImports = importLines.filter((line) => /generator/i.test(line));
      expect(generatorImports, `${file} should not import from lib/generator`).toEqual([]);
    }
  });

  it("verifyName works on a target string that was never produced by the generator", () => {
    // Fully hardcoded, bypassing buildName()/parseConstraints() entirely --
    // proves the verifier has no dependency on generator-side state.
    const result = verifyName("Zzyzx Quorlpin", "Zzyzx Quorlpin");
    expect(result.match).toBe(true);
  });
});

describe("determinism", () => {
  it("returns an identical result across 10 repeated calls, for a match case", () => {
    const runs = Array.from({ length: 10 }, () => verifyName("Tyler Bliha", "Tlyer Bilha"));
    for (const run of runs) {
      expect(run).toEqual(runs[0]);
    }
  });

  it("returns an identical result across 10 repeated calls, for a non-match case", () => {
    const runs = Array.from({ length: 10 }, () => verifyName("Michael Thompson", "Michelle Thompson"));
    for (const run of runs) {
      expect(run).toEqual(runs[0]);
    }
  });
});

describe("edge cases", () => {
  it("empty candidate does not match and does not throw", () => {
    expect(() => verifyName("Tyler Bliha", "")).not.toThrow();
    expect(verifyName("Tyler Bliha", "").match).toBe(false);
  });

  it("empty target does not match and does not throw", () => {
    expect(verifyName("", "Tyler Bliha").match).toBe(false);
  });

  it("identical target and candidate match with high confidence", () => {
    const result = verifyName("Tyler Bliha", "Tyler Bliha");
    expect(result.match).toBe(true);
    expect(result.confidence).toBe(1);
  });

  it("handles a candidate far longer than the target without throwing", () => {
    const longCandidate = "Tyler Bliha Extra Middle Names That Nobody Asked For Here We Go";
    expect(() => verifyName("Tyler Bliha", longCandidate)).not.toThrow();
    expect(verifyName("Tyler Bliha", longCandidate).match).toBe(false);
  });

  it("strips diacritics so transliteration variants still match", () => {
    const result = verifyName("Muhammad", "Muḥammad");
    expect(result.match).toBe(true);
  });
});
