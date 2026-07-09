import { describe, expect, it } from "vitest";
import { buildName, parseConstraints } from "../lib/generator/generate";

describe("parseConstraints", () => {
  it("detects arabic style and required particles from the example prompt", () => {
    const constraints = parseConstraints(
      "Please generate a random Arabic sounding name with an Al and ibn both involved. The name shouldn't be longer than 5 words."
    );
    expect(constraints.style).toBe("arabic");
    expect(constraints.requiredParticles).toEqual(expect.arrayContaining(["al", "ibn"]));
    expect(constraints.maxWords).toBe(5);
  });

  it("falls back to default style and word count when nothing is specified", () => {
    const constraints = parseConstraints("Generate a name");
    expect(constraints.style).toBe("default");
    expect(constraints.requiredParticles).toEqual([]);
    expect(constraints.maxWords).toBe(5);
  });

  it("detects slavic style", () => {
    expect(parseConstraints("A Russian sounding name please").style).toBe("slavic");
  });
});

describe("buildName", () => {
  it("never exceeds the requested max word count", () => {
    for (let i = 0; i < 50; i++) {
      const name = buildName({ style: "arabic", requiredParticles: ["al", "ibn"], maxWords: 3 });
      expect(name.split(" ").length).toBeLessThanOrEqual(3);
    }
  });

  it("includes every required particle when word budget allows", () => {
    const name = buildName({ style: "arabic", requiredParticles: ["al", "ibn"], maxWords: 6 });
    const words = name.toLowerCase().split(" ");
    expect(words).toContain("al");
    expect(words).toContain("ibn");
  });

  it("always returns a non-empty string", () => {
    for (let i = 0; i < 20; i++) {
      const name = buildName({ style: "default", requiredParticles: [], maxWords: 5 });
      expect(name.length).toBeGreaterThan(0);
    }
  });

  it("never reuses the same given name twice in one generated name", () => {
    for (let i = 0; i < 100; i++) {
      const name = buildName({ style: "arabic", requiredParticles: ["al", "ibn"], maxWords: 5 });
      const words = name.split(" ");
      const givenNameWords = words.filter((word) => !["Al", "Ibn", "Bin", "El", "Bint"].includes(word));
      expect(new Set(givenNameWords).size).toBe(givenNameWords.length);
    }
  });
});
