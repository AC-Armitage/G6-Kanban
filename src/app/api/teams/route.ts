import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { teams, teamMembers } from "@/db/schema";
import { getUserFromRequest } from "@/lib/auth";

const createSchema = z.object({ name: z.string().min(2).max(120) });

export async function GET(req: NextRequest) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const memberships = await db.query.teamMembers.findMany({
    where: eq(teamMembers.userId, me.userId),
    with: { team: true },
  });
  return NextResponse.json({ teams: memberships.map((m) => ({ ...m.team, role: m.role })) });
}

export async function POST(req: NextRequest) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const team = await db.transaction(async (tx) => {
    const [t] = await tx
      .insert(teams)
      .values({ name: parsed.data.name, ownerId: me.userId })
      .returning();
    await tx.insert(teamMembers).values({ teamId: t.id, userId: me.userId, role: "owner" });
    return t;
  });
  return NextResponse.json({ team }, { status: 201 });
}
