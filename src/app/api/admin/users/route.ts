import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser, unauthorized, forbidden } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const auth = await requireUser(request);
  if (!auth) return unauthorized();
  if (auth.user.role !== "ADMIN") return forbidden();

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
      failedLoginAttempts: true,
      lockoutUntil: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ users });
}
