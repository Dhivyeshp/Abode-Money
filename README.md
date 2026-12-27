# Name Verification

**Is "Muhammad Alfayed" the same person as "Mohammed Al Fayed"?** This app decides, and tells you why.

[Live demo](https://abode-money.vercel.app) · [Design notes](PLAN.md)

<p align="center">
  <a href="docs/demo.mp4"><img src="docs/demo.webp" alt="Name Verification demo: spelling variants match, and look-alike names do not" width="100%"></a>
  <br><sub><a href="docs/demo.mp4">Watch with sound</a></sub>
</p>

It generates a target name from a prompt, then checks other names against it. Each check returns a match, a confidence, and a reason. There's no LLM and no API key, so the same two names always get the same answer.

## What it can tell apart

| Name | Compared with | Result | Why |
|---|---|:-:|---|
| Bob Ellensworth | Robert Ellensworth | ✅ | Nickname |
| Dargulov | Darguloff | ✅ | Sounds the same |
| Tyler Bliha | Tlyer Bilha | ✅ | Typos |
| Abdul Rahman ibn Saleh | Abdulrahman ibn Saleh | ✅ | Spacing |
| Maria Gonzalez | Mario Gonzalez | ❌ | A different name, one letter apart |
| Ali Hassan | Hassan Ali | ❌ | Order matters |
| Ahmed Al Rashid | Ahmed Al Rashidi | ❌ | A different family name |
| Michael Thompson | Michelle Thompson | ❌ | Close, but not the same |

## How it decides

1. **Clean up** accents, case, hyphens and apostrophes.
2. **Catch swaps.** The same words in a different order are a different person.
3. **Line up** the parts, so "Abdul Rahman" can match "Abdulrahman".
4. **Score** each part by exact match, known nickname, sound (Double Metaphone) and spelling (Jaro-Winkler).
5. **Decide.** The first and last parts must each score at least 0.93, and the average at least 0.85.

The verifier never sees the generator. It only reads the latest name as plain text, and a lint rule enforces that. [PLAN.md](PLAN.md) explains how the thresholds were chosen.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # the 30 name pairs, plus generator, API and edge-case tests
```

No environment variables needed. The latest name is kept in memory, so it resets when the server restarts.

## API

| Endpoint | Body | Returns |
|---|---|---|
| `POST /api/generate` | `{ "prompt": "..." }` | `{ "name": "..." }` |
| `GET /api/target` | | `{ "name": "..." }` |
| `POST /api/verify` | `{ "candidate": "..." }` | `{ "match", "confidence", "reason" }` |

Built with Next.js 16, TypeScript, `natural` and Vitest.
