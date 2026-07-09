# Name Verification App

Generates a target name from a free-form prompt, then verifies candidate names
against the latest generated target. See [PLAN.md](./PLAN.md) for the full
design writeup (architecture, matching algorithm, black-box isolation).

## Run it

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No environment variables
or external services needed — target-name state lives in memory for the
lifetime of the server process.

## Test it

```bash
npm test
```

Runs all 30 provided target/candidate pairs as assertions against the
verifier, plus generator constraint-satisfaction checks.

## How it works

1. Type a prompt (e.g. *"Generate a random Arabic sounding name with an Al
   and ibn both involved. No longer than 5 words."*) and click **Generate**.
   This becomes the new "latest target name."
2. Type a candidate name and click **Verify** to check it against that
   target. You get back `match`, `confidence`, and a `reason`.

The verifier (`lib/verifier/`) never imports from or calls the generator
(`lib/generator/`) — it only ever reads the latest target name as a plain
string via `lib/store/targetStore.ts`. This is enforced by an ESLint rule,
not just convention.
