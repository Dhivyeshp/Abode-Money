import { NextResponse } from "next/server";
import { getLatest } from "@/lib/store/targetStore";

export async function GET(): Promise<Response> {
  return NextResponse.json({ name: getLatest() });
}
