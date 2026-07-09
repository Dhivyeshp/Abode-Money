import { NextResponse } from "next/server";
import { getLatest } from "@/lib/store/targetStore";
import { verifyName } from "@/lib/verifier/verify";

interface VerifyRequestBody {
  candidate?: unknown;
}

export async function POST(request: Request): Promise<Response> {
  const body = (await request.json()) as VerifyRequestBody;

  if (typeof body.candidate !== "string" || body.candidate.trim().length === 0) {
    return NextResponse.json({ error: "candidate is required" }, { status: 400 });
  }

  // The verifier only ever touches the latest target name string -- never
  // the generator's prompt, constraints, or any generation history.
  const target = getLatest();
  if (target === null) {
    return NextResponse.json({ error: "NO_TARGET" }, { status: 409 });
  }

  const result = verifyName(target, body.candidate);
  return NextResponse.json(result);
}
