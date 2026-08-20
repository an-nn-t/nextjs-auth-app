import { NextRequest, NextResponse } from "next/server";
import { requireUser, unauthorized } from "@/lib/auth";
import { toPublicUser } from "@/lib/authResponse";

export async function GET(request: NextRequest) {
  const auth = await requireUser(request);
  if (!auth) return unauthorized();

  return NextResponse.json({ user: toPublicUser(auth.user) });
}
