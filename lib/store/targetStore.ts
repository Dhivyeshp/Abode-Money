// Holds the single "latest generated target name" string. This is the ONLY
// surface the verifier is allowed to read from -- it never sees the prompt,
// the generator's internals, or any generation history.
//
// In-memory is sufficient for `next dev`/`next start` (single process) and
// for the reviewer running this locally. For a real multi-instance
// deployment, swap this module's implementation for a shared store (e.g.
// Upstash Redis) behind the same two functions -- nothing outside this file
// needs to change.
let latestTargetName: string | null = null;

export function setLatest(name: string): void {
  latestTargetName = name;
}

export function getLatest(): string | null {
  return latestTargetName;
}
