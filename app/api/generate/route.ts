import { NextResponse } from "next/server";
import { buildName, parseConstraints } from "@/lib/generator/generate";
import { setLatest } from "@/lib/store/targetStore";

interface GenerateRequestBody {
  prompt?: unknown;
}

export async function POST(request: Request): Promise<Response> {
  const body = (await request.json()) as GenerateRequestBody;

  if (typeof body.prompt !== "string" || body.prompt.trim().length === 0) {
    return NextResponse.json({ error: "prompt is required" }, { status: 400 });
  }

  const constraints = parseConstraints(body.prompt);
  const name = buildName(constraints);
  setLatest(name);

  return NextResponse.json({ name });
}
