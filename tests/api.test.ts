import { describe, expect, it } from "vitest";
import { GET as getTarget } from "../app/api/target/route";
import { POST as generateName } from "../app/api/generate/route";
import { POST as verifyCandidate } from "../app/api/verify/route";
import { getLatest, setLatest } from "../lib/store/targetStore";

// Vitest gives each test file its own module registry by default, so the
// targetStore singleton starts null here exactly like a freshly booted
// server would see it -- as long as the "nothing generated yet" assertions
// below run before any generate call in this file (they do: describe blocks
// run top-to-bottom, and this is the first one).

function jsonRequest(body: unknown): Request {
  return new Request("http://localhost/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("before any name has been generated", () => {
  it("GET /api/target returns null", async () => {
    const res = await getTarget();
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ name: null });
  });

  it("POST /api/verify returns 409 NO_TARGET", async () => {
    const res = await verifyCandidate(jsonRequest({ candidate: "John Smith" }));
    expect(res.status).toBe(409);
    await expect(res.json()).resolves.toEqual({ error: "NO_TARGET" });
  });
});

describe("after generating", () => {
  it("sets the latest target, and a second generate call replaces it", async () => {
    const first = await generateName(jsonRequest({ prompt: "A western sounding name, no more than 2 words" }));
    const firstBody = (await first.json()) as { name: string };
    expect(typeof firstBody.name).toBe("string");

    const afterFirst = (await (await getTarget()).json()) as { name: string | null };
    expect(afterFirst.name).toBe(firstBody.name);

    const second = await generateName(jsonRequest({ prompt: "A slavic sounding name, no more than 2 words" }));
    const secondBody = (await second.json()) as { name: string };

    const afterSecond = (await (await getTarget()).json()) as { name: string | null };
    // "latest" now tracks the second call's result, not the first's --
    // western and slavic pools are disjoint, so this is not a flaky check.
    expect(afterSecond.name).toBe(secondBody.name);
    expect(afterSecond.name).not.toBe(firstBody.name);
  });

  it("verifies a candidate against whatever generate last set", async () => {
    const generateRes = await generateName(jsonRequest({ prompt: "A western sounding name, no more than 2 words" }));
    const targetName = ((await generateRes.json()) as { name: string }).name;

    const matchRes = await verifyCandidate(jsonRequest({ candidate: targetName }));
    const matchBody = await matchRes.json();
    expect(matchBody.match).toBe(true);

    const noMatchRes = await verifyCandidate(jsonRequest({ candidate: "Zzyzx Quorlpin Nonsense" }));
    const noMatchBody = await noMatchRes.json();
    expect(noMatchBody.match).toBe(false);
  });

  it("400s on a missing candidate field", async () => {
    const res = await verifyCandidate(jsonRequest({}));
    expect(res.status).toBe(400);
  });

  it("400s on a missing prompt field", async () => {
    const res = await generateName(jsonRequest({}));
    expect(res.status).toBe(400);
  });
});

describe("targetStore", () => {
  it("setLatest overwrites what getLatest returns", () => {
    setLatest("First Name");
    expect(getLatest()).toBe("First Name");
    setLatest("Second Name");
    expect(getLatest()).toBe("Second Name");
  });
});
